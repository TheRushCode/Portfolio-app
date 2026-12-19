# Mobile API integration

See API.md for the existing backend contract. The mobile transport reads public content, facets and GitHub data over Capacitor HTTP, with connection and read timeouts. Eligible public content has a seven-day fallback in local storage when transport fails. The website continues to use its existing cookie, CSRF and refresh flow. The packaged client does not store admin tokens or cache protected data. Check native connectivity and media rendering against the real HTTPS API before distribution.
