# iOS build guide

On macOS, install Xcode with Swift 6 support. Run `npm ci`, `npm run mobile:sync:ios`, and `npm run mobile:ios`. The project targets iOS 16 and uses the Capacitor Swift package generated during synchronization. Set your Apple team, verify `com.therushcode.portfolio`, select a device or simulator and build. For distribution, configure provisioning and archive from Xcode.

On Windows, use `npm run mobile:sync:android` for Android work. The Capacitor 9 iOS sync creates a relative directory symlink, which requires Windows symlink privileges. Run the iOS sync on the Mac that will compile and sign the app.
