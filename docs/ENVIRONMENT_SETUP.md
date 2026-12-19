# Environment setup

Use Node 24 per the root package engines. For local web development, use `frontend/.env.example` and `backend/.env.example`, then run `npm run dev`.

The packaged mobile build uses the existing public HTTPS API at `https://therushcode-portfolio.vercel.app/api/v1`. Building, synchronizing, and running the packaged mobile app require no local Express server, MongoDB URI, JWT secrets, or Brevo credentials. The `dev:mobile` browser preview uses the local Vite API proxy.

This Windows host has Node 24.12.0, Temurin Java 21.0.4, and the DairySync SDK in `A:\Android\Sdk`. See the Android guide for the headless build. Existing integration tests can use the installed MongoDB executable through `MONGOMS_SYSTEM_BINARY`. The harness starts a separate replica set with temporary storage.
