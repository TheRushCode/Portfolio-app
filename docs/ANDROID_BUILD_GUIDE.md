# Android build guide

Portfolio uses Java 21, the Gradle 9.8.2 wrapper, and the Android 37 SDK to compile. The app targets API 36 and requires Android API 26 or newer. On this Windows machine, use the SDK and Gradle cache already installed for DairySync.

```powershell
$env:ANDROID_HOME = 'A:\Android\Sdk'
$env:GRADLE_USER_HOME = 'A:\.gradle'
npm run mobile:sync:android
.\android\gradlew.bat -p android assembleDebug
```

The expected debug artifact is `android/app/build/outputs/apk/debug/app-debug.apk`. Android Studio is optional for these commands. To install on a connected device with USB debugging enabled, check `adb devices -l` before running `adb install` with the APK path. Verify that an existing app with the same package ID can be safely replaced before using `adb install -r`.

For command-line release signing, have your local secret manager or CI runner inject all four environment variables into the Gradle process.

| Variable                           | Value                                                         |
| ---------------------------------- | ------------------------------------------------------------- |
| `PORTFOLIO_SIGNING_STORE_FILE`     | Absolute path to your existing keystore, outside the checkout |
| `PORTFOLIO_SIGNING_STORE_PASSWORD` | Keystore password                                             |
| `PORTFOLIO_SIGNING_KEY_ALIAS`      | Alias of the authorized signing key                           |
| `PORTFOLIO_SIGNING_KEY_PASSWORD`   | Key password                                                  |

With no variables set, Gradle produces unsigned release artifacts. Providing only some variables fails the build. After injecting the full set, run `npm run mobile:sync:android` and `.\android\gradlew.bat -p android :app:assembleRelease :app:bundleRelease`. Look under `android/app/build/outputs/apk/release` and `android/app/build/outputs/bundle/release`. Verify the APK with `apksigner verify` and confirm the bundle uses the upload certificate registered for this app before distribution. Use the existing signing identity for an already-distributed package.
