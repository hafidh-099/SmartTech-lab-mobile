# SmartTech Lab Mobile

React Native + Expo Go client for SmartTech Lab. It uses the existing NestJS
API and does not modify the backend or web frontend.

## Setup

1. Install Node.js (LTS) and npm.
2. From this folder, install dependencies:

   ```sh
   npm install
   ```

3. Configure `EXPO_PUBLIC_API_URL` in `.env`:

   ```dotenv
   EXPO_PUBLIC_API_URL=http://192.168.1.100:3000/api/v1
   ```

   Replace `192.168.1.100` with your computer's LAN IPv4 address for a physical
   phone. For an Android emulator or iOS simulator, use
   `http://localhost:3000/api/v1` (for Android emulators outside Expo Go, the
   host may instead be `10.0.2.2`).

4. Start the app:

   ```sh
   npx expo start
   ```

5. Install Expo Go on the phone and scan the terminal/browser QR code. The
   phone and development computer must be on the same Wi-Fi network.

## Backend LAN access

- The backend must be reachable on port `3000` from the phone and bind to
  `0.0.0.0`, not only `127.0.0.1`. The current `smartTech/src/main.ts` calls
  `app.listen(process.env.PORT ?? 3000)` without an explicit host; verify the
  resulting bind address in your runtime/environment. No backend changes are
  included in this mobile-app task.
- Permit inbound connections to port `3000` through the computer's firewall.
- Native Expo Go requests are not browser CORS requests. If using the web
  target, configure backend CORS to allow the development origin/host as
  appropriate; do not broaden production CORS settings just for local testing.
- Expo Go development uses HTTP on the local network. Use HTTPS for production
  deployments and avoid sending credentials over untrusted Wi-Fi.

## Included Phase 1 features

- Secure token persistence, login, refresh-on-401, and role-based tabs for
  technician, teacher, and dean.
- Authenticated chemicals inventory list for technician/dean and the
  teacher-specific read-only chemicals endpoint.
- Technician solution calculator, scientific Lab Math, unit conversion,
  constants, and a 20-entry persisted solution history.
- Equipment, bookings, breakages, staff, and dashboard placeholders.

Super Admin sign-in routes to a mobile-coming-soon placeholder.

## Troubleshooting

- **API request times out:** Confirm the phone and computer use the same Wi-Fi,
  replace the LAN IP in `.env`, and check the firewall on port `3000`.
- **API URL works on the computer but not the phone:** `localhost` on a phone
  points to the phone itself. Use the computer's LAN IP and ensure the backend
  is reachable on `0.0.0.0`.
- **Expo Go cannot load the project:** Confirm both devices are on the same
  network; if the network blocks device discovery, try Expo's tunnel connection
  from the CLI.
- **Login succeeds but an API request is rejected:** Check the backend CORS and
  allowed-origin configuration where relevant, and verify that the API path
  includes `/api/v1`.

## Validation

```sh
npm run typecheck
npx expo install --check
```
