// Windows-only adapter for the documented WebView2 download APIs.
#include <codecvt>
#include <locale>
#include <memory>
#include <shlwapi.h>
#pragma comment(lib, "shlwapi.lib")

namespace choky_downloads {
using Microsoft::WRL::Callback;
using Microsoft::WRL::ComPtr;
using Json = nlohmann::json;

inline std::wstring wide(const std::string& text) {
    return std::wstring_convert<std::codecvt_utf8_utf16<wchar_t>>{}.from_bytes(text);
}

inline void notify(ICoreWebView2* view, const std::string& id, const char* state) {
    auto message = wide(Json{{"chokyDownload", id}, {"state", state}}.dump());
    view->PostWebMessageAsJson(message.c_str());
}

struct Request {
    std::string id;
    std::wstring uri, destination, converted;
};

inline bool freeDestination(const std::filesystem::path& path) {
    std::error_code error;
    const auto text = path.wstring();
    return path.is_absolute() && text.rfind(L"\\\\?\\", 0) != 0 && text.rfind(L"\\\\.\\", 0) != 0 &&
        text.find(L':', 2) == std::wstring::npos && !std::filesystem::exists(path, error) && !error &&
        std::filesystem::is_directory(path.parent_path(), error) && !error;
}

inline void attach(ICoreWebView2* view, const std::string& page) {
    const auto hostStart = page.find("://");
    if (!view || hostStart == std::string::npos) return;
    const auto origin = wide(page.substr(0, page.find('/', hostStart + 3)));
    if (origin.rfind(L"http://localhost:", 0) != 0 && origin.rfind(L"http://127.0.0.1:", 0) != 0) return;
    const auto endpoint = origin + L"/__choky_export/";
    ComPtr<ICoreWebView2_2> view2;
    ComPtr<ICoreWebView2_4> view4;
    ComPtr<ICoreWebView2_9> view9;
    ComPtr<ICoreWebView2Environment> environment;
    if (FAILED(view->QueryInterface(IID_PPV_ARGS(&view2))) ||
        FAILED(view->QueryInterface(IID_PPV_ARGS(&view4))) ||
        FAILED(view->QueryInterface(IID_PPV_ARGS(&view9))) ||
        FAILED(view2->get_Environment(&environment))) return;
    view9->put_DefaultDownloadDialogCornerAlignment(COREWEBVIEW2_DEFAULT_DOWNLOAD_DIALOG_CORNER_ALIGNMENT_TOP_RIGHT);
    view9->put_DefaultDownloadDialogMargin(POINT{12, 64});

    auto request = std::make_shared<Request>();
    EventRegistrationToken token{};
    // Existing FFmpeg output is streamed by WebView2 without loading it into JavaScript.
    if (FAILED(view->AddWebResourceRequestedFilter((endpoint + L"*").c_str(), COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL)) ||
        FAILED(view->add_WebResourceRequested(Callback<ICoreWebView2WebResourceRequestedEventHandler>(
        [request, environment](ICoreWebView2*, ICoreWebView2WebResourceRequestedEventArgs* args) -> HRESULT {
            ComPtr<ICoreWebView2WebResourceRequest> resource;
            LPWSTR uri = nullptr;
            if (FAILED(args->get_Request(&resource)) || FAILED(resource->get_Uri(&uri))) return S_OK;
            const bool matches = uri && request->uri == uri && !request->converted.empty();
            CoTaskMemFree(uri);
            ComPtr<IStream> input;
            if (matches) SHCreateStreamOnFileEx(request->converted.c_str(), STGM_READ | STGM_SHARE_DENY_WRITE, 0, FALSE, nullptr, &input);
            ComPtr<ICoreWebView2WebResourceResponse> response;
            if (input) {
                STATSTG stat{};
                if (FAILED(input->Stat(&stat, STATFLAG_NONAME))) return S_OK;
                const auto headers = L"Content-Type: application/octet-stream\r\nContent-Disposition: attachment\r\nContent-Length: " +
                    std::to_wstring(stat.cbSize.QuadPart) + L"\r\nCache-Control: no-store";
                environment->CreateWebResourceResponse(input.Get(), 200, L"OK", headers.c_str(), &response);
            } else {
                environment->CreateWebResourceResponse(nullptr, 404, L"Not Found", L"Cache-Control: no-store", &response);
            }
            if (response) args->put_Response(response.Get());
            return S_OK;
        }).Get(), &token))) return;

    if (FAILED(view4->add_DownloadStarting(Callback<ICoreWebView2DownloadStartingEventHandler>(
        [request](ICoreWebView2* sender, ICoreWebView2DownloadStartingEventArgs* args) -> HRESULT {
            ComPtr<ICoreWebView2DownloadOperation> op;
            LPWSTR uri = nullptr;
            if (FAILED(args->get_DownloadOperation(&op)) || FAILED(op->get_Uri(&uri))) return S_OK;
            const bool matches = uri && !request->id.empty() && request->uri == uri;
            CoTaskMemFree(uri);
            if (!matches) return S_OK;
            const auto id = request->id;
            const auto destination = request->destination;
            *request = {};
            if (!freeDestination(destination) || FAILED(args->put_ResultFilePath(destination.c_str()))) {
                args->put_Cancel(TRUE);
                notify(sender, id, "error");
                return S_OK;
            }
            const auto event = std::make_shared<EventRegistrationToken>();
            if (FAILED(op->add_StateChanged(Callback<ICoreWebView2StateChangedEventHandler>(
                [view = ComPtr<ICoreWebView2>(sender), id, event, destination](ICoreWebView2DownloadOperation* operation, IUnknown*) -> HRESULT {
                    COREWEBVIEW2_DOWNLOAD_STATE state;
                    if (FAILED(operation->get_State(&state)) || state == COREWEBVIEW2_DOWNLOAD_STATE_IN_PROGRESS) return S_OK;
                    LPWSTR actual = nullptr;
                    const bool completed = state == COREWEBVIEW2_DOWNLOAD_STATE_COMPLETED &&
                        SUCCEEDED(operation->get_ResultFilePath(&actual)) && actual && destination == actual;
                    CoTaskMemFree(actual);
                    notify(view.Get(), id, completed ? "complete" : "error");
                    operation->remove_StateChanged(*event);
                    return S_OK;
                }).Get(), event.get()))) {
                args->put_Cancel(TRUE);
                notify(sender, id, "error");
                return S_OK;
            }
            notify(sender, id, "started");
            return S_OK;
        }).Get(), &token))) return;

    view->add_WebMessageReceived(Callback<ICoreWebView2WebMessageReceivedEventHandler>(
        [origin, endpoint, request](ICoreWebView2* sender, ICoreWebView2WebMessageReceivedEventArgs* args) -> HRESULT {
            LPWSTR source = nullptr, message = nullptr;
            if (FAILED(args->get_Source(&source))) return S_OK;
            const bool local = source && std::wstring(source).rfind(origin + L"/", 0) == 0;
            CoTaskMemFree(source);
            if (!local || FAILED(args->TryGetWebMessageAsString(&message)) || !message) return S_OK;
            std::wstring text(message);
            CoTaskMemFree(message);
            if (text.rfind(L"choky-download:", 0) != 0 || text.size() > 20000) return S_OK;
            std::string id;
            try {
                auto msg = Json::parse(std::wstring_convert<std::codecvt_utf8_utf16<wchar_t>>{}.to_bytes(text.substr(15)));
                id = msg.value("id", "");
                if (!std::regex_match(id, std::regex("[a-f0-9]{32}"))) return S_OK;
                const auto action = msg.value("action", "");
                if (action == "open") {
                    ComPtr<ICoreWebView2_9> dialog;
                    if (SUCCEEDED(sender->QueryInterface(IID_PPV_ARGS(&dialog)))) dialog->OpenDefaultDownloadDialog();
                    return S_OK;
                }
                if (action != "prepare") return S_OK;
                const auto destination = wide(msg.value("path", ""));
                const auto converted = wide(msg.value("converted", ""));
                const auto uri = wide(msg.value("url", ""));
                if (!freeDestination(destination)) throw std::runtime_error("destination");
                if (converted.empty()) {
                    if (uri.rfind(L"blob:" + origin + L"/", 0) != 0) throw std::runtime_error("blob");
                } else {
                    const std::filesystem::path file(converted);
                    if (!file.is_absolute() || uri != endpoint + wide(id) ||
                        file.parent_path().filename().wstring().rfind(L"choky-ffmpeg-", 0) != 0 ||
                        (file.filename() != L"output.mov" && file.filename() != L"output.webm") ||
                        !std::filesystem::is_regular_file(file)) throw std::runtime_error("conversion");
                }
                *request = {id, uri, destination, converted};
                if (FAILED(sender->Navigate(uri.c_str()))) {
                    *request = {};
                    notify(sender, id, "error");
                }
            } catch (...) {
                if (!id.empty()) notify(sender, id, "error");
            }
            return S_OK;
        }).Get(), &token);
}
}
