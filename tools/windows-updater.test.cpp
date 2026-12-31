#include <windows.h>
#include <wrl.h>
#include <WebView2.h>
#include <json/json.hpp>
#include <filesystem>
#include <iostream>
#include <regex>
#include "choky-downloads.h"
#include "choky-updates.h"

using namespace choky_updates;
static void require(bool passed, const char* message) {
    if (!passed) throw std::runtime_error(message);
}
template<typename Test>
static void rejects(const char* code, Test test) {
    try { test(); }
    catch (const std::runtime_error& error) {
        require(std::string(error.what()) == code, error.what());
        return;
    }
    throw std::runtime_error("expected rejection");
}

int main(int argc, char** argv) {
    try {
        if (argc == 2 && std::string(argv[1]) == "--offline") {
            rejects("network", [] { getJson(api); });
            std::cout << "Official API request failed cleanly without network.\n";
            return 0;
        }
        require(argc == 3, "installer-path manifest-path");
        std::ifstream manifest(argv[2]);
        require(bool(manifest), "open release manifest");
        Json info = Json::parse(manifest);
        const std::string rev = info.at("revision").get<std::string>();
        const std::string tag = "beta-" + rev;
        const fs::path path(argv[1]);
        const auto size = fs::file_size(path);
        const std::string url = repo + tag + "/" + installer;
        const Json asset = {{"name", installer}, {"size", size}, {"state", "uploaded"}, {"browser_download_url", url}};
        const Json release = {{"body", "Notas"}, {"assets", Json::array({asset})}};
        auto candidate = parseCandidate(release, asset, info, tag, "beta");
        const auto current = info.at("version").get<std::string>();
        const auto sequence = info.at("sequence").get<int64_t>();
        require(newer(candidate.build, {version("0.0.1"), "0.0.1", "111111111111", sequence - 1}), "old version");
        require(newer(candidate.build, {version(current), current, "111111111111", sequence - 1}), "same version, newer revision");
        require(!newer(candidate.build, {version(current), current, "111111111111", sequence}), "ambiguous same sequence");
        require(!newer(candidate.build, {version(current), current, rev, sequence - 1}), "same revision");
        require(newer({version("4.13.10"), "4.13.10", "222222222222", 101},
                      {version("4.13.9"), "4.13.9", "111111111111", 100}), "numeric ordering");
        rejects("metadata", [&] { parseCandidate(release, asset, info, tag, "stable"); });
        info["channel"] = "stable";
        auto stable = parseCandidate(release, asset, info, "stable-" + rev, "stable");
        require(stable.channel == "stable", "stable contract");
        require(findAsset(release, installer, tag) != nullptr, "official asset");
        auto badRelease = release;
        badRelease["assets"][0]["browser_download_url"] = "https://github.com/example/installer.exe";
        require(findAsset(badRelease, installer, tag) == nullptr, "unexpected asset URL");
        rejects("metadata", [&] { get(L"https://example.org/app.exe", true, 42, [](auto,auto,auto){}); });
        {
            File file{CreateFileW(path.c_str(), GENERIC_READ, FILE_SHARE_READ, nullptr, OPEN_EXISTING, 0, nullptr)};
            verifyBytes(file, candidate);
            require(!verifyIdentity(path, file, candidate), "unsigned candidate identity");
            auto wrong = candidate;
            wrong.build.revision = "111111111111";
            rejects("identity", [&] { verifyIdentity(path, file, wrong); });
        }
        const auto corrupt = path.parent_path() / "choky-corrupt-fixture.exe";
        fs::copy_file(path, corrupt, fs::copy_options::overwrite_existing);
        {
            std::fstream file(corrupt, std::ios::in | std::ios::out | std::ios::binary);
            file.seekg(1024);
            char byte;
            file.read(&byte, 1);
            require(bool(file), "read corruption fixture");
            file.seekp(1024);
            file.put(byte ^ 1);
        }
        {
            File file{CreateFileW(corrupt.c_str(), GENERIC_READ, FILE_SHARE_READ, nullptr, OPEN_EXISTING, 0, nullptr)};
            rejects("integrity", [&] { verifyBytes(file, candidate); });
        }
        fs::remove(corrupt);
        std::cout << "Version ordering, channel contract, official asset, SHA-256, unsigned identity, corrupt file and wrong revision passed.\n";
    } catch (const std::exception& error) {
        std::cerr << error.what() << "\n";
        return 1;
    }
}
