# Mobile architecture

Capacitor packages the existing React app from frontend/dist-mobile. Vite's mobile mode enables a visitor tab bar, native share, Android back handling, network status and native HTTPS reads. The Vercel build still uses frontend/dist and the original API gateway. The Express backend, MongoDB models and website routes are unchanged.

The existing backend expects same-origin cookies and validates Origin plus a CSRF token on writes. Contact and CMS therefore open the website in the system browser. Before native admin release, design and test a separate native session transport with Keychain/Keystore storage, rotation, revocation and role enforcement. Preserve the website's protections.
