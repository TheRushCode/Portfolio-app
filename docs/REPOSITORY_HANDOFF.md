# Portfolio-app repository handoff

The destination for the mobile source is `TheRushCode/Portfolio-app`. The existing checkout's `origin` points to the original Portfolio repository. Use a separate checkout for the mobile repository and verify the destination before any push.

The source archive in `.handoff/` contains the working source tree and native Android and iOS projects. It excludes Git history, dependency installations, build outputs, private environment files, signing material and machine-specific SDK configuration. The two `.env.example` templates document configuration for local web development. The packaged app uses the existing public HTTPS API.

After the owner approves the destination, extract the archive into a fresh checkout, review the files and commit the source to the separate repository. Keep signed release artifacts and upload keys outside Git. Android build and signing instructions are in [ANDROID_BUILD_GUIDE.md](ANDROID_BUILD_GUIDE.md).
