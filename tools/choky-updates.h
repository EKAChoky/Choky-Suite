#pragma once

// Native Windows updater. The renderer supplies only actions and a channel.
#include <array>
#include <chrono>
#include <fstream>
#include <functional>
#include <optional>
#include <thread>
#include <winhttp.h>
#include <bcrypt.h>
#include <wintrust.h>
#include <softpub.h>
#include <imagehlp.h>
#include <shobjidl.h>
#pragma comment(lib, "winhttp.lib")
#pragma comment(lib, "bcrypt.lib")
#pragma comment(lib, "wintrust.lib")
#pragma comment(lib, "version.lib")
#pragma comment(lib, "imagehlp.lib")

namespace choky_updates {
using choky_downloads::Json;
using choky_downloads::wide;
using Microsoft::WRL::Callback;
using Microsoft::WRL::ComPtr;
using namespace std::chrono_literals;
namespace fs = std::filesystem;

constexpr char repo[] = "https://github.com/EKAChoky/Choky-Suite/releases/download/";
constexpr wchar_t api[] = L"https://api.github.com/repos/EKAChoky/Choky-Suite/releases";
constexpr char installer[] = "Instalar-Choky-Studio-BETA.exe";
constexpr char manifest[] = "choky-update.json";
constexpr int64_t maxInstaller = 128 * 1024 * 1024;
using Dispatch = std::function<void(std::function<void()>)>;
using Version = std::array<int, 3>;

inline Version version(const std::string& text) {
    static const std::regex pattern("(0|[1-9][0-9]{0,3})\\.(0|[1-9][0-9]{0,3})\\.(0|[1-9][0-9]{0,3})");
    std::smatch matches;
    if (!std::regex_match(text, matches, pattern)) throw std::runtime_error("metadata");
    return {std::stoi(matches[1]), std::stoi(matches[2]), std::stoi(matches[3])};
}

struct Build {
    Version number;
    std::string release, revision;
    int64_t sequence;
};

struct Candidate {
    Build build;
    std::string url, digest, notes, channel;
    int64_t size;
};

struct Internet {
    HINTERNET handle;
    ~Internet() { if (handle) WinHttpCloseHandle(handle); }
    operator HINTERNET() const { return handle; }
};

inline std::wstring header(HINTERNET request, DWORD field) {
    DWORD size = 0;
    WinHttpQueryHeaders(request, field, WINHTTP_HEADER_NAME_BY_INDEX, nullptr, &size, WINHTTP_NO_HEADER_INDEX);
    if (!size || size > 16384) return {};
    std::wstring value(size / sizeof(wchar_t), L'\0');
    if (!WinHttpQueryHeaders(request, field, WINHTTP_HEADER_NAME_BY_INDEX, value.data(), &size, WINHTTP_NO_HEADER_INDEX)) return {};
    value.resize(size / sizeof(wchar_t));
    return value;
}

inline int64_t get(std::wstring url, bool asset, int64_t limit,
                   const std::function<void(const char*, DWORD, int64_t)>& consume) {
    Internet session{WinHttpOpen(L"Choky-Studio-Updater/1", WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY,
                                 WINHTTP_NO_PROXY_NAME, WINHTTP_NO_PROXY_BYPASS, 0)};
    if (!session || !WinHttpSetTimeouts(session, 5000, 5000, 5000, 10000)) throw std::runtime_error("network");
    const auto deadline = std::chrono::steady_clock::now() + (limit > 1024 * 1024 ? 5min : 25s);
    for (int redirect = 0; redirect < 4; ++redirect) {
        const auto path = url.find(L'/', 8);
        if (url.rfind(L"https://", 0) != 0 || path == std::wstring::npos ||
            url.find_first_of(L"\r\n\\#") != std::wstring::npos) throw std::runtime_error("metadata");
        const auto host = url.substr(8, path - 8);
        const bool allowed = asset ?
            (redirect == 0 ? host == L"github.com" : host == L"release-assets.githubusercontent.com" || host == L"objects.githubusercontent.com")
            : (redirect == 0 && host == L"api.github.com");
        if (!allowed) throw std::runtime_error("metadata");

        Internet connection{WinHttpConnect(session, host.c_str(), INTERNET_DEFAULT_HTTPS_PORT, 0)};
        Internet request{connection ? WinHttpOpenRequest(connection, L"GET", url.c_str() + path,
            nullptr, WINHTTP_NO_REFERER, WINHTTP_DEFAULT_ACCEPT_TYPES, WINHTTP_FLAG_SECURE) : nullptr};
        DWORD disabled = WINHTTP_DISABLE_REDIRECTS | WINHTTP_DISABLE_COOKIES;
        if (!request || !WinHttpSetOption(request, WINHTTP_OPTION_DISABLE_FEATURE, &disabled, sizeof(disabled)) ||
            !WinHttpSendRequest(request, asset ? WINHTTP_NO_ADDITIONAL_HEADERS : L"Accept: application/vnd.github+json\r\n",
                                asset ? 0 : DWORD(-1), WINHTTP_NO_REQUEST_DATA, 0, 0, 0) ||
            !WinHttpReceiveResponse(request, nullptr)) throw std::runtime_error("network");

        const auto status = header(request, WINHTTP_QUERY_STATUS_CODE);
        if (asset && (status == L"302" || status == L"303" || status == L"307")) {
            url = header(request, WINHTTP_QUERY_LOCATION);
            continue;
        }
        if (status == L"403" || status == L"429") throw std::runtime_error("rate");
        if (status != L"200") throw std::runtime_error("network");

        std::array<char, 65536> bytes{};
        int64_t total = 0;
        DWORD read = 0;
        do {
            if (std::chrono::steady_clock::now() > deadline ||
                !WinHttpReadData(request, bytes.data(), DWORD(bytes.size()), &read)) throw std::runtime_error("network");
            total += read;
            if (total > limit) throw std::runtime_error("integrity");
            if (read) consume(bytes.data(), read, total);
        } while (read);
        return total;
    }
    throw std::runtime_error("metadata");
}

inline Json getJson(const std::wstring& url, bool asset = false) {
    std::string text;
    get(url, asset, asset ? 4096 : 4 * 1024 * 1024,
        [&](const char* bytes, DWORD size, int64_t) { text.append(bytes, size); });
    return Json::parse(text);
}

inline const Json* findAsset(const Json& release, const char* name, const std::string& tag) {
    const Json* found = nullptr;
    const auto expected = repo + tag + "/" + name;
    for (const auto& asset : release.at("assets")) {
        if (asset.value("name", "") != name) continue;
        if (found || asset.value("state", "") != "uploaded" ||
            asset.value("browser_download_url", "") != expected) return nullptr;
        found = &asset;
    }
    return found;
}

inline bool newer(const Build& a, const Build& b) {
    if (a.revision == b.revision) return false;
    return a.number == b.number ? a.sequence > b.sequence : a.number > b.number;
}

inline Candidate parseCandidate(const Json& release, const Json& asset, const Json& info,
                                const std::string& tag, const std::string& channel) {
    const auto revision = info.at("revision").get<std::string>();
    const auto releaseVersion = info.at("version").get<std::string>();
    const auto sequence = info.at("sequence").get<int64_t>();
    const auto size = info.at("size").get<int64_t>();
    const auto digest = info.at("sha256").get<std::string>();
    const auto expectedTag = channel == "beta" ? "beta-" + revision : "stable-" + revision;
    static const std::regex hex64("[0-9a-f]{64}");
    if (info.at("schema") != 1 || info.at("product") != "com.chokystudio.beta" ||
        info.at("platform") != "windows-x64" || info.at("channel") != channel ||
        info.at("installer") != installer || tag != expectedTag || !info.at("sequence").is_number_integer() ||
        sequence <= 0 || !info.at("size").is_number_integer() || size < 4096 || size > maxInstaller ||
        asset.at("size") != size || !std::regex_match(digest, hex64)) throw std::runtime_error("metadata");
    if (asset.contains("digest") && !asset["digest"].is_null() && asset["digest"] != "sha256:" + digest)
        throw std::runtime_error("metadata");

    auto notes = release.value("body", Json()).is_string() ? release.at("body").get<std::string>() : "";
    if (notes.size() > 10000) notes = notes.substr(0, 10000);
    return {{version(releaseVersion), releaseVersion, revision, sequence},
            asset.at("browser_download_url").get<std::string>(), digest, notes, channel, size};
}

inline std::optional<Candidate> check(const Build& installed, const std::string& channel) {
    auto releases = getJson(std::wstring(api) + L"?per_page=50");
    if (!releases.is_array()) throw std::runtime_error("metadata");
    static const std::regex tagPattern("(beta|stable)-[0-9a-f]{12}");
    std::optional<Candidate> best;
    bool conflict = false;
    for (const auto& release : releases) {
        if (release.value("draft", true) || (channel == "stable" && release.value("prerelease", true))) continue;
        const auto tag = release.value("tag_name", "");
        const auto candidateChannel = release.value("prerelease", true) ? "beta" : "stable";
        if (!std::regex_match(tag, tagPattern) || tag.rfind(std::string(candidateChannel) + "-", 0) != 0 ||
            tag.substr(tag.size() - 12) == installed.revision) continue;
        const auto* setup = findAsset(release, installer, tag);
        const auto* descriptor = findAsset(release, manifest, tag);
        if (!setup || !descriptor || descriptor->value("size", 0) <= 0 || descriptor->value("size", 0) > 4096) continue;
        try {
            const auto info = getJson(wide(repo + tag + "/" + manifest), true);
            auto candidate = parseCandidate(release, *setup, info, tag, candidateChannel);
            if (!newer(candidate.build, installed)) continue;
            if (!best || newer(candidate.build, best->build)) {
                best = std::move(candidate);
                conflict = false;
            } else if (candidate.build.number == best->build.number && candidate.build.sequence == best->build.sequence &&
                       candidate.build.revision != best->build.revision) conflict = true;
        } catch (const nlohmann::json::exception&) {
            // Skip manifests that do not implement this installer contract.
        } catch (const std::runtime_error& error) {
            if (std::string(error.what()) != "metadata") throw;
        }
    }
    if (conflict) throw std::runtime_error("metadata");
    return best;
}

struct File {
    HANDLE handle;
    ~File() { if (handle != INVALID_HANDLE_VALUE) CloseHandle(handle); }
    operator HANDLE() const { return handle; }
};

struct Sha256 {
    BCRYPT_ALG_HANDLE alg = nullptr;
    BCRYPT_HASH_HANDLE hash = nullptr;
    ~Sha256() {
        if (hash) BCryptDestroyHash(hash);
        if (alg) BCryptCloseAlgorithmProvider(alg, 0);
    }
};

inline void verifyBytes(HANDLE file, const Candidate& choice) {
    LARGE_INTEGER size{}, start{};
    if (!GetFileSizeEx(file, &size) || size.QuadPart != choice.size ||
        !SetFilePointerEx(file, start, nullptr, FILE_BEGIN)) throw std::runtime_error("integrity");
    Sha256 sha;
    if (BCryptOpenAlgorithmProvider(&sha.alg, BCRYPT_SHA256_ALGORITHM, nullptr, 0) != 0 ||
        BCryptCreateHash(sha.alg, &sha.hash, nullptr, 0, nullptr, 0, 0) != 0) throw std::runtime_error("integrity");
    std::array<BYTE, 65536> bytes{};
    DWORD read;
    do {
        if (!ReadFile(file, bytes.data(), DWORD(bytes.size()), &read, nullptr) ||
            (read && BCryptHashData(sha.hash, bytes.data(), read, 0) != 0)) throw std::runtime_error("integrity");
    } while (read);
    std::array<BYTE, 32> digest{};
    if (BCryptFinishHash(sha.hash, digest.data(), DWORD(digest.size()), 0) != 0) throw std::runtime_error("integrity");
    std::string hex;
    constexpr char digits[] = "0123456789abcdef";
    for (const auto byte : digest) {
        hex += digits[byte >> 4];
        hex += digits[byte & 15];
    }
    if (hex != choice.digest) throw std::runtime_error("integrity");
}

inline bool verifyIdentity(const fs::path& path, HANDLE handle, const Candidate& choice) {
    IMAGE_DOS_HEADER dos{};
    struct { DWORD signature; IMAGE_FILE_HEADER file; } pe{};
    LARGE_INTEGER position{};
    DWORD read;
    if (!SetFilePointerEx(handle, position, nullptr, FILE_BEGIN) ||
        !ReadFile(handle, &dos, sizeof(dos), &read, nullptr) || read != sizeof(dos) ||
        dos.e_magic != IMAGE_DOS_SIGNATURE || dos.e_lfanew < static_cast<LONG>(sizeof(dos)))
        throw std::runtime_error("identity");
    position.QuadPart = dos.e_lfanew;
    if (!SetFilePointerEx(handle, position, nullptr, FILE_BEGIN) ||
        !ReadFile(handle, &pe, sizeof(pe), &read, nullptr) || read != sizeof(pe) ||
        pe.signature != IMAGE_NT_SIGNATURE || pe.file.Machine != IMAGE_FILE_MACHINE_AMD64 ||
        !(pe.file.Characteristics & IMAGE_FILE_EXECUTABLE_IMAGE) || (pe.file.Characteristics & IMAGE_FILE_DLL))
        throw std::runtime_error("identity");

    DWORD ignored;
    const auto size = GetFileVersionInfoSizeW(path.c_str(), &ignored);
    if (!size || size > 65536) throw std::runtime_error("identity");
    std::vector<BYTE> metadata(size);
    if (!GetFileVersionInfoW(path.c_str(), 0, size, metadata.data())) throw std::runtime_error("identity");

    struct Translation { WORD language, codePage; };
    Translation* translations = nullptr;
    UINT length = 0;
    if (!VerQueryValueW(metadata.data(), L"\\VarFileInfo\\Translation", reinterpret_cast<void**>(&translations), &length) ||
        length < sizeof(Translation)) throw std::runtime_error("identity");
    wchar_t prefix[32];
    swprintf_s(prefix, L"\\StringFileInfo\\%04x%04x\\", translations[0].language, translations[0].codePage);
    const auto property = [&](const wchar_t* name) {
        LPWSTR result = nullptr;
        UINT units = 0;
        const auto key = std::wstring(prefix) + name;
        if (!VerQueryValueW(metadata.data(), key.c_str(), reinterpret_cast<void**>(&result), &units) || !units)
            return std::wstring();
        return std::wstring(result, units - 1);
    };
    if (property(L"ProductName") != L"Choky Studio Windows Installer" ||
        property(L"ProductVersion") != wide(choice.build.release + "+" + choice.build.revision))
        throw std::runtime_error("identity");

    WINTRUST_FILE_INFO file{};
    file.cbStruct = sizeof(file);
    file.pcwszFilePath = path.c_str();
    file.hFile = handle;
    WINTRUST_DATA trust{};
    trust.cbStruct = sizeof(trust);
    trust.dwUIChoice = WTD_UI_NONE;
    trust.fdwRevocationChecks = WTD_REVOKE_WHOLECHAIN;
    trust.dwUnionChoice = WTD_CHOICE_FILE;
    trust.pFile = &file;
    trust.dwStateAction = WTD_STATEACTION_VERIFY;
    GUID policy = WINTRUST_ACTION_GENERIC_VERIFY_V2;
    const auto result = WinVerifyTrust(reinterpret_cast<HWND>(INVALID_HANDLE_VALUE), &policy, &trust);
    trust.dwStateAction = WTD_STATEACTION_CLOSE;
    WinVerifyTrust(reinterpret_cast<HWND>(INVALID_HANDLE_VALUE), &policy, &trust);
    if (result == ERROR_SUCCESS) return true;
    DWORD certificates = 0;
    if (result != TRUST_E_NOSIGNATURE ||
        !ImageEnumerateCertificates(handle, CERT_SECTION_TYPE_ANY, &certificates, nullptr, 0) ||
        certificates != 0) throw std::runtime_error("signature");
    return false;
}

struct Staged {
    fs::path dir;
    std::unique_ptr<File> lock;
    bool signedInstaller = false;
    bool launched = false;
    fs::path path() const { return dir / installer; }
    ~Staged() {
        lock.reset();
        if (!launched && !dir.empty()) {
            std::error_code error;
            fs::remove(path(), error);
            fs::remove(dir, error);
        }
    }
};

inline std::shared_ptr<Staged> download(const Candidate& choice, const std::function<void(int)>& progress) {
    GUID guid;
    wchar_t name[40];
    if (FAILED(CoCreateGuid(&guid)) || !StringFromGUID2(guid, name, 40)) throw std::runtime_error("disk");
    auto staged = std::make_shared<Staged>();
    auto directory = fs::temp_directory_path() / (L"Choky-Update-" + std::wstring(name));
    if (!fs::create_directory(directory)) throw std::runtime_error("disk");
    staged->dir = directory;
    {
        std::ofstream output(staged->path(), std::ios::binary | std::ios::out);
        output.exceptions(std::ios::badbit | std::ios::failbit);
        int last = -1;
        const auto size = get(wide(choice.url), true, choice.size, [&](const char* bytes, DWORD count, int64_t total) {
            output.write(bytes, count);
            const auto percent = int(total * 100 / choice.size);
            if (percent != last) progress(last = percent);
        });
        output.close();
        if (size != choice.size) throw std::runtime_error("integrity");
    }
    const auto lock = [&] {
        const auto handle = CreateFileW(staged->path().c_str(), GENERIC_READ, FILE_SHARE_READ, nullptr,
                                        OPEN_EXISTING, FILE_FLAG_OPEN_REPARSE_POINT, nullptr);
        staged->lock.reset(new File{handle});
        if (handle == INVALID_HANDLE_VALUE) throw std::runtime_error("disk");
        verifyBytes(handle, choice);
    };
    lock();
    staged->signedInstaller = verifyIdentity(staged->path(), *staged->lock, choice);
    staged->lock.reset();

    // Preserve Windows attachment policies and source information for the official download.
    const auto co = CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);
    if (FAILED(co)) throw std::runtime_error("windows");
    HRESULT attachment;
    {
        ComPtr<IAttachmentExecute> checked;
        attachment = CoCreateInstance(CLSID_AttachmentServices, nullptr, CLSCTX_INPROC_SERVER, IID_PPV_ARGS(&checked));
        if (SUCCEEDED(attachment)) attachment = checked->SetLocalPath(staged->path().c_str());
        if (SUCCEEDED(attachment)) attachment = checked->SetSource(wide(choice.url).c_str());
        if (SUCCEEDED(attachment)) attachment = checked->Save();
    }
    CoUninitialize();
    if (FAILED(attachment)) throw std::runtime_error("windows");
    lock();
    return staged;
}

struct State {
    std::optional<Candidate> selected;
    std::shared_ptr<Staged> staged;
    bool busy = false;
    std::chrono::steady_clock::time_point rateLimit{};
};

inline void attach(ICoreWebView2* view, const std::string& page, const Build& installed, Dispatch dispatch) {
    if (!view || (page.rfind("http://localhost:", 0) != 0 && page.rfind("http://127.0.0.1:", 0) != 0)) return;
    const auto sourcePage = wide(page);
    const auto state = std::make_shared<State>();
    const auto post = [view](const char* status, Json details = Json::object()) {
        details["chokyUpdate"] = status;
        // Notes go to textContent, including strings from third-party release metadata.
        view->PostWebMessageAsJson(wide(details.dump(-1, ' ', false, Json::error_handler_t::replace)).c_str());
    };
    EventRegistrationToken token{};
    view->add_WebMessageReceived(Callback<ICoreWebView2WebMessageReceivedEventHandler>(
        [sourcePage, state, installed, dispatch, post](ICoreWebView2*, ICoreWebView2WebMessageReceivedEventArgs* args) -> HRESULT {
            LPWSTR raw = nullptr;
            if (FAILED(args->get_Source(&raw))) return S_OK;
            const bool local = raw && sourcePage == raw;
            CoTaskMemFree(raw);
            if (!local || FAILED(args->TryGetWebMessageAsString(&raw)) || !raw) return S_OK;
            const std::wstring message(raw);
            CoTaskMemFree(raw);
            if (message == L"choky-update:hello") {
                post("hello");
                return S_OK;
            }
            if (state->busy) return S_OK;
            if (message == L"choky-update:install" && state->staged && !state->staged->launched) {
                const auto path = state->staged->path();
                const auto params = L"/update " + std::to_wstring(GetCurrentProcessId());
                SHELLEXECUTEINFOW setup{};
                setup.cbSize = sizeof(setup);
                setup.fMask = SEE_MASK_NOASYNC | SEE_MASK_NOCLOSEPROCESS;
                setup.lpVerb = L"open";
                setup.lpFile = path.c_str();
                setup.lpParameters = params.c_str();
                setup.nShow = SW_SHOWNORMAL;
                if (ShellExecuteExW(&setup) && setup.hProcess) {
                    CloseHandle(setup.hProcess);
                    state->staged->launched = true;
                    post("launched");
                } else post("error", {{"code", "launch"}});
                return S_OK;
            }
            const bool checking = message == L"choky-update:beta" || message == L"choky-update:stable";
            const bool downloading = message == L"choky-update:download" && state->selected && !state->staged;
            if (!checking && !downloading) return S_OK;
            if (std::chrono::steady_clock::now() < state->rateLimit) {
                post("error", {{"code", "rate"}});
                return S_OK;
            }
            if (checking) {
                state->selected.reset();
                state->staged.reset();
            }
            state->busy = true;
            const auto channel = message == L"choky-update:stable" ? "stable" : "beta";
            const auto selected = state->selected;
            const auto fail = [dispatch, post, state](std::string code) {
                dispatch([post, state, code] {
                    state->busy = false;
                    if (code == "rate") state->rateLimit = std::chrono::steady_clock::now() + 60min;
                    post("error", {{"code", code}});
                });
            };
            try {
                std::thread([state, installed, dispatch, post, fail, checking, channel, selected] {
                    try {
                        if (checking) {
                            const auto found = check(installed, channel);
                            dispatch([state, found, post] {
                                state->busy = false;
                                state->selected = found;
                                if (found) post("available", {{"version", found->build.release}, {"revision", found->build.revision},
                                                             {"notes", found->notes}, {"channel", found->channel}});
                                else post("current");
                            });
                        } else {
                            const auto staged = download(*selected, [&](int percent) {
                                dispatch([post, percent] { post("progress", {{"percent", percent}}); });
                            });
                            dispatch([state, staged, post] {
                                state->busy = false;
                                state->staged = staged;
                                post("downloaded", {{"signed", staged->signedInstaller}});
                            });
                        }
                    } catch (const std::filesystem::filesystem_error&) { fail("disk"); }
                    catch (const std::ios_base::failure&) { fail("disk"); }
                    catch (const nlohmann::json::exception&) { fail("metadata"); }
                    catch (const std::runtime_error& error) { fail(error.what()); }
                    catch (...) { fail("unknown"); }
                }).detach();
            } catch (...) {
                state->busy = false;
                post("error", {{"code", "unknown"}});
            }
            return S_OK;
        }).Get(), &token);
}
}
