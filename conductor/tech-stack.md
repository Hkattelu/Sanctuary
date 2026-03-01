# Technology Stack

## Core Technologies
- **JavaScript (ESM):** Main scripting language.
- **Modules:** ES Modules used across all extension surfaces.
- **Manifest V3:** Extension configuration.

## APIs & Permissions
- **declarativeNetRequest:** Intercepting and redirecting URLs.
- **storage:** Persisting user settings and daily stats.
- **alarms:** Heartbeat and bypass timer.
- **tabs:** Monitoring current tabs for blocking.

## Styling & Design
- **Vanilla CSS:** Modular stylesheets for popup, options, and blocked pages.
- **OKLCH:** Modern color space for high-precision, perceptually uniform colors.

## Data Management
- **Local Storage:** Used for performance-critical data like daily stats.
- **Sync Storage:** Used for user preferences and block lists across devices.

## Testing
- **Vitest:** Next-generation testing framework for fast, ESM-native testing.
- **jest-chrome:** Mock the `chrome` API for unit tests.

