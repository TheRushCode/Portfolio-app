# TheRushCode Mobile Application (Capacitor)

TheRushCode mobile app packages the existing React, Vite, and TypeScript portfolio and Admin CMS into native Android and iOS applications using **Capacitor 9** (`com.therushcode.portfolio`), connecting directly to the existing MERN backend and MongoDB Atlas database.

## Mobile Architecture

- **Web bundle**: `frontend/dist` built with Vite (`--mode mobile`) using `frontend/.env.mobile` (`VITE_API_URL=https://therushcode-portfolio.vercel.app/api/v1`).
- **Vercel compatibility**: Standard `npm run build` continues building the same-origin web deployment with `VITE_API_URL=/api/v1` and pre-rendered public route snapshots.
- **Mobile authentication & session security**:
  - Web browsers continue using `HttpOnly`, `SameSite=Lax` cookies plus origin/CSRF validation.
  - Native mobile requests send `X-Client-Platform: capacitor` from Capacitor origins (`https://localhost`, `capacitor://localhost`) and authenticate admin routes via `Authorization: Bearer <accessToken>` with transactional refresh token rotation (`POST /api/v1/auth/refresh`).
  - Access and refresh tokens are stored in platform hardware-backed secure storage (Android Keystore + EncryptedSharedPreferences / iOS Keychain) via `@capgo/capacitor-native-biometric` (`secureStorage`), never in `localStorage`.
- **No server secrets in the bundle**: `MONGODB_URI`, `JWT_*_SECRET`, `BREVO_API_KEY`, `CLOUDINARY_*`, `GATEWAY_SECRET`, and `FCM_SERVICE_ACCOUNT_JSON` remain strictly on the backend.

## Native Mobile Features Implemented

- **Branded Splash Screen & Adaptive App Icons**: Generated from `frontend/assets/*` into Android adaptive `mipmap-*` + splash drawables and iOS `AppIcon` + `Splash.imageset`.
- **Status Bar & Safe-Area Management**: Syncs light/dark theme with `@capacitor/status-bar` and uses `viewport-fit=cover` + `env(safe-area-inset-*)` CSS spacing.
- **Mobile Navigation & Touch UX**: Frosted Aurora Glass bottom navigation (`Home`, `Projects`, `Blog`, `Resume`, `Contact`), mobile menu drawer with Admin CMS shortcut, horizontally scrollable mobile Admin CMS navigation, minimum 44px touch targets, and zero horizontal overflow.
- **Android Hardware Back Button**: Closes active dialogs/drawers first, navigates back through app routes, and requires double-press at `/` before exiting.
- **Native Resume Download & Sharing**: Downloads the PDF from `/api/v1/resume/:slug/download` into native cache storage (`@capacitor/filesystem`) and opens the OS share/save sheet (`@capacitor/share`). Project, blog, and resume pages also expose native share actions.
- **External Link Handling**: Opens external `https://` links (GitHub, LinkedIn, live demos, credential verification) in Chrome Custom Tabs / SFSafariViewController (`@capacitor/browser`).
- **Network Detection & Offline Fallback**: Uses `@capacitor/network` + browser online state to display an offline banner, preserve cached TanStack Query data, and provide one-tap retry.
- **Pull-to-Refresh**: Touch gesture at scroll top refreshes active queries with haptic feedback.
- **Haptic Feedback**: Tactile feedback on tab switches, pull-to-refresh, theme toggles, sharing, login, and contact form submission (`@capacitor/haptics`).
- **Optional Biometric Admin Unlock**: Protects saved admin credentials in Keystore/Keychain (`AccessControl.BIOMETRY_ANY`) for Face ID / Fingerprint sign-in on `/admin/login`.
- **Deep Linking**: Configured for Universal/App Links (`https://therushcode-portfolio.vercel.app/...`) and custom scheme (`therushcode://...`).
- **Push Notifications for New Inquiries**: Backend stores admin device tokens (`DeviceToken` collection) via `/api/v1/admin/notifications/register` and delivers FCM HTTP v1 notifications when new inquiries arrive (`FCM_SERVICE_ACCOUNT_JSON`).

## NPM Scripts

Run from the repository root:

- `npm run mobile:assets` — Generate branded 1024x1024 icons & 2732x2732 splash screens and sync native asset catalogs.
- `npm run mobile:build` — Build `shared` and run `vite build --mode mobile`.
- `npm run mobile:sync` — Build mobile bundle and sync Android assets/plugins + iOS web assets.
- `npm run mobile:android` — Open `frontend/android` in Android Studio.
- `npm run mobile:ios` — Open `frontend/ios/App` in Xcode (macOS only).
- `npm run mobile:apk` — Build mobile bundle, sync Capacitor Android, compile debug APK, and copy to `mobile-builds/TheRushCode-debug.apk`.
- `npm run mobile:aab` — Build mobile bundle, sync Capacitor Android, compile release AAB (requires release signing config), and copy to `mobile-builds/TheRushCode-release.aab`.

## Installing on a Physical Android Device

1. Enable **Developer options** and **USB debugging** on your Android phone (or transfer `mobile-builds/TheRushCode-debug.apk` directly to the phone).
2. Via USB + ADB:
   ```powershell
   adb devices
   adb install -r mobile-builds/TheRushCode-debug.apk
   ```
3. Or copy `TheRushCode-debug.apk` to your phone and tap it in Files to install (allow **Install unknown apps** if prompted).

## Signed Release APK & AAB Instructions (Do Not Commit Keystore Credentials)

1. Generate an upload keystore **outside** the repository (e.g., `A:\keystores\therushcode-upload.jks`):
   ```powershell
   keytool -genkey -v -keystore A:\keystores\therushcode-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias therushcode
   ```
2. Create an untracked `frontend/android/keystore.properties` (already ignored via `*.keystore` / local config — add `keystore.properties` to `.gitignore` before creating it, or pass Gradle `-P` flags):
   ```properties
   storeFile=A:/keystores/therushcode-upload.jks
   storePassword=YOUR_STORE_PASSWORD
   keyAlias=therushcode
   keyPassword=YOUR_KEY_PASSWORD
   ```
3. Configure `signingConfigs.release` in `frontend/android/app/build.gradle` reading `keystore.properties` (only if present) or build via Android Studio **Build > Generate Signed Bundle / APK**.
4. Run `npm run mobile:aab` to generate `mobile-builds/TheRushCode-release.aab` for Google Play Console, or `./gradlew assembleRelease` in `frontend/android` for a signed release APK.

## iOS Build Requirements (macOS)

1. **macOS** with **Xcode 16+** and Xcode Command Line Tools (`xcode-select --install`).
2. **Apple Developer Account** (free Apple ID works for local device testing; paid Apple Developer Program required for TestFlight / App Store & Push Notifications).
3. On macOS in the repository:
   ```bash
   npm ci --include=dev
   npm run mobile:build
   cd frontend && npx cap sync ios
   npx cap open ios
   ```
4. In Xcode:
   - Select the `App` target -> **Signing & Capabilities** -> select your Team (`com.therushcode.portfolio`).
   - Add **Push Notifications** and **Associated Domains** (`applinks:therushcode-portfolio.vercel.app`), linking `App.entitlements`.
   - Select a connected iPhone or Simulator and press **Run** (`Cmd + R`), or **Product > Archive** for TestFlight / App Store Connect.

## Push Notifications Setup (Firebase / APNs)

1. Create a Firebase project and register Android app `com.therushcode.portfolio` (and iOS app if targeting iOS).
2. Download `google-services.json` and place it at `frontend/android/app/google-services.json` (gitignored; `build.gradle` detects it automatically).
3. For iOS, upload your APNs `.p8` key in Firebase Console and add `GoogleService-Info.plist` to `frontend/ios/App/App/`.
4. In Firebase Console -> **Project Settings > Service accounts > Generate new private key**, copy the minified JSON into Render's `FCM_SERVICE_ACCOUNT_JSON` environment variable.

## Required Production Backend Deployment Steps

To enable full mobile admin login, CMS writes, media rendering, and push token registration against `https://therushcode-portfolio.vercel.app/api/v1`:

1. Deploy the updated `backend/` and `shared/` changes to Render (`therushcode-api`):
   - Allows Capacitor origins (`https://localhost`, `capacitor://localhost`, `http://localhost`) in CORS (`ALLOW_CAPACITOR_ORIGINS=true` by default).
   - Sets `Cross-Origin-Resource-Policy: cross-origin` in Helmet so `/api/v1/media/:id` images load inside the native WebView.
   - Enables Bearer token authentication (`Authorization: Bearer ...`) and mobile refresh/logout token support.
   - Exposes `/api/v1/admin/notifications/status` and `/api/v1/admin/notifications/register`.
2. Optional on Render: set `FCM_SERVICE_ACCOUNT_JSON` to enable remote push notifications when visitors submit inquiries.
3. Verify Vercel (`api/gateway.ts`) forwards `Authorization` and `X-Client-Platform` headers (already forwarded automatically by `new Headers(request.headers)` in `api/gateway.ts`).
