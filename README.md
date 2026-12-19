# TheRushCode — Portfolio 2.0

Rushikesh Waghmare's portfolio and administrative CMS, built with React, Vite, TypeScript, Express and MongoDB. This checkout lives in the repository folder. The original static files remain at the root and are preserved in Git.

The public site includes an Aurora Glass interface, persistent themes, responsive navigation, searchable and filterable projects, case studies, Markdown articles, skills, education, experience, services, certificates, online resume and inquiry forms. DairySync is featured using verified public source information. Other unverified projects remain drafts.

The administrator can manage all content sections, publication status, ordering, featured items, draft previews, media, PDF resume versions, inquiries, internal notes, CSV exports, settings and account security. Overview statistics, aggregate analytics and administrative audit records use database data.

## Architecture

Browser → React frontend → same-origin /api gateway → Express API → MongoDB Atlas.

Brevo handles transactional email. Cloudinary holds authenticated media. GitHub public information is fetched and cached by the backend. The frontend never receives integration secrets.

The backend uses a modular monolith. Shared Zod contracts validate CMS and inquiry data. One indexed content collection stores each validated content type. Auth, inquiries, media, audit records and analytics use dedicated collections.

## Local setup

Use a current Node 24 security release and npm. From this directory run:

    npm ci

Copy backend/.env.example to backend/.env and frontend/.env.example to frontend/.env only when the destination does not exist. Set a dedicated development MongoDB connection string and generate independent random signing secrets. MongoDB must support replica-set transactions. Atlas clusters do.

    node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"

Run the command separately for JWT_ACCESS_SECRET and JWT_REFRESH_SECRET. Production also requires a GATEWAY_SECRET shared with the Vercel gateway.

    npm run check:env
    npm run seed
    npm run seed:admin
    npm run dev

For the administrator command, set ADMIN_EMAIL in backend/.env and supply ADMIN_INITIAL_PASSWORD temporarily through your shell environment. Use 12–128 characters with lowercase, uppercase and a number. Remove the temporary variable immediately after provisioning. Existing administrators retain their password when provisioning runs again. No default production account exists.

The frontend runs at http://localhost:5173, backend at http://localhost:5000, and admin login at http://localhost:5173/admin/login. API documentation is at http://localhost:5000/api-docs.

## Commands

| Command                  | Purpose                                                |
| ------------------------ | ------------------------------------------------------ |
| npm run dev              | Start frontend and backend                             |
| npm run dev:frontend     | Start Vite                                             |
| npm run dev:backend      | Start Express                                          |
| npm run check:env        | Validate backend configuration                         |
| npm run seed             | Insert initial content without overwriting records     |
| npm run seed:admin       | Provision the first administrator                      |
| npm run lint             | Run ESLint                                             |
| npm run typecheck        | Check applications, contracts, scripts and tests       |
| npm run format           | Format maintained source and documentation             |
| npm run format:check     | Check formatting                                       |
| npm test                 | Run unit, component and database integration tests     |
| npm run test:unit        | Run shared and frontend tests                          |
| npm run test:integration | Run isolated MongoDB integration tests                 |
| npm run test:e2e         | Run browser and accessibility tests                    |
| npm run images:optimize  | Recreate image derivatives from preserved originals    |
| npm run build            | Compile workspaces and generate public route snapshots |

Tests create isolated temporary MongoDB replica sets. They never use MONGODB_URI. The first run downloads a test binary. Browser tests start their own backend and frontend. Install the browser with npx playwright install chromium. On Windows, the installed Edge browser can be selected by setting PLAYWRIGHT_CHANNEL=msedge before running browser tests. Synthetic administrator credentials live exclusively in test support files.

## Environment

Backend required values are MONGODB_URI, JWT_ACCESS_SECRET and JWT_REFRESH_SECRET. FRONTEND_URL and PUBLIC_SITE_URL default to local development addresses. Production requires HTTPS URLs, NODE_ENV=production and GATEWAY_SECRET.

Optional integrations use BREVO_API_KEY, EMAIL_FROM, EMAIL_FROM_NAME, CONTACT_NOTIFICATION_EMAIL, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, GITHUB_USERNAME and GITHUB_TOKEN. ADMIN_EMAIL is needed for provisioning. PORT defaults to 5000. LOG_LEVEL defaults to info. JWT_ACCESS_EXPIRY defaults to 15m and JWT_REFRESH_EXPIRY defaults to 7d.

Frontend variables are VITE_APP_NAME, VITE_API_URL and VITE_SITE_URL. Keep VITE_API_URL=/api/v1 for the supplied same-origin deployment. Configure VITE_SITE_URL with the final public origin. Vercel server-only variables are BACKEND_URL and GATEWAY_SECRET. PRERENDER_API_URL optionally reads published API content during builds to produce individual project/article snapshots.

## Publishing and operations

Create or edit records in the relevant CMS section. Publication status controls public visibility independently of project development status. Save a draft before previewing it. Version checks reject stale edits. Slugs must be lowercase and hyphenated. Lists use one item per line.

Upload files through Media library and copy their paths into image or file fields. Files are limited to 4 MB to fit the gateway's request limit. PDF signatures and image signatures are checked on the backend. Media referenced by content cannot be deleted. Resume records require a PDF from the media library. Unpublish the current resume before publishing another version.

Contact inquiries are stored before email delivery. Failed or unavailable delivery remains visible in the CMS and can be retried. A delivery lease and provider idempotency keys reduce duplicate sends. Acknowledgements are optional. Marking an inquiry as replied requires explicit confirmation. CSV exports escape spreadsheet formulas.

## Deployment

Configure the backend through render.yaml and the frontend through the root vercel.json. In Vercel choose this repository's root as the project root so the gateway and workspaces are included. Set BACKEND_URL to the Render HTTPS origin and use the same random GATEWAY_SECRET on both hosts. Set the backend FRONTEND_URL to the exact Vercel/custom-domain origin. All browser API requests then share the frontend origin and cookie scope.

The supplied configuration prepares deployments. Live provider checks and production cookie verification require your accounts and configuration. See docs/DEPLOYMENT.md for Atlas, Brevo, Cloudinary, environment and backup instructions.

## Security and verification

Authentication uses Argon2id, short-lived JWT access cookies, hashed refresh sessions, rotation with reuse revocation, expiring single-use reset tokens, origin validation, CSRF tokens, restricted CORS, validation, rate limiting and server-side authorization. Private drafts and authenticated media stay behind API checks.

See docs/SECURITY.md, docs/TESTING.md and docs/FINAL_DELIVERY_REPORT.md for test results, configuration and remaining verification. Local timing measurements describe their actual conditions. Lighthouse and real production Core Web Vitals require a deployed environment.

## Repository layout

    api/                  Vercel same-origin gateway
    backend/              Express modules, models, integrations and tests
    frontend/             React pages, CMS, UI and public assets
    shared/               Zod contracts and original project catalog
    scripts/              Provisioning, image optimization and snapshots
    tests/                Browser tests and isolated server support
    docs/                 Audit, architecture, setup and verification
    .github/workflows/    CI quality checks

Original asset licensing and repository ownership remain applicable. Third-party notices are retained beside the selected React Bits component. No new repository license is assigned.

## Screenshots

![Desktop homepage](docs/screenshots/home-desktop.png)

![Mobile homepage](docs/screenshots/home-mobile.png)

## Mobile

The Capacitor projects package the same frontend from a separate mobile build.

```sh
npm ci
npm run mobile:sync:android
npm run mobile:android
# On macOS:
npm run mobile:sync:ios
npm run mobile:ios
```

On Windows, run setup commands one at a time and stop if installation fails.
If `npm ci` reports `EBUSY` under `node_modules`, stop any running development
server or test command for this checkout before retrying. To skip the optional
MongoDB binary download during installation, set
`$env:MONGOMS_DISABLE_POSTINSTALL = '1'` in PowerShell before running `npm ci`.
Integration and browser tests still need a MongoDB binary when they run.
If the locked path ends in `.gradle\buildOutputCleanup\buildOutputCleanup.lock`,
finish any Android Studio build or sync and stop the Gradle daemon that ran it
before reinstalling. Run `npm run dev` in a separate terminal because it stays
running until you stop it.

See [mobile architecture](docs/MOBILE_ARCHITECTURE.md), [Android](docs/ANDROID_BUILD_GUIDE.md),
[iOS](docs/IOS_BUILD_GUIDE.md), and the [release checklist](docs/RELEASE_CHECKLIST.md).
