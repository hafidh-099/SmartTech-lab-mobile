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

- Secure token persistence, login, refresh-on-401, and role-specific bottom
  tabs, Home screens, and drawers for technician, teacher, and dean.
- Shared authenticated chemical and equipment inventory lists/details for
  technician, teacher, and dean. Teachers and deans are read-only in the app;
  technicians can manage supported stock and service actions.
- Offline calculator hub with separate Solution Calculator, Unit Conversion,
  and Math Calculator screens. Saved solution, unit-conversion, and math
  histories are local AsyncStorage data capped at 20 entries each.
- Account screen with profile editing, password change, school details,
  notifications/theme UI controls, and logout.
- Original frontend PNG logo/favicon are copied without cropping to
  `assets/main-logo.png` and `assets/frontend-favicon.png`; these are configured
  for app/adaptive icons, splash, and web favicon.

Super Admin sign-in routes to a mobile-coming-soon placeholder.

## Role navigation

| Role       | Bottom tabs                                     | Drawer-only destinations                                      |
| ---------- | ----------------------------------------------- | ------------------------------------------------------------- |
| Technician | Home, Inventory, Calculator, Breakages, Profile | Bookings, Chemicals, Equipment, Logout, Settings              |
| Teacher    | Home, Inventory, Bookings, Profile              | Chemicals, Equipment, Breakages, Logout, Settings             |
| Dean       | Home, Inventory, Staff, Breakages, Profile      | Chemicals, Equipment, Bookings, Invitations, Logout, Settings |

Inventory opens a chooser before the chemicals or equipment list. The Home
screen contains compact role-specific shortcuts and an all-good status card.
Profile provides the school and account information actions.

Teacher Bookings uses `GET /lab-bookings`, `GET /lab-bookings/:id`,
`POST /lab-bookings`, and `PATCH /lab-bookings/:id/cancel`; the backend scopes
teacher list/detail/cancel operations to the signed-in teacher. The native
booking modal follows the web form's stock validation and duplicate-item merge
behavior. Dean Bookings uses the same list/detail endpoints and can cancel
pending or approved bookings. Approve, reject, and complete are technician-only
backend actions, so the Dean screen does not expose them.

Dean Invitations uses `GET /invitations`, `POST /invitations`,
`PATCH /invitations/:id/revoke`, and `DELETE /invitations/:id`. Invitation
creation accepts `role`, `expiresInDays`, and `maxUses`; custom expiry dates,
notes, and delivery are not part of this mobile form.

Inventory uses the shared `GET /chemicals` and `GET /equipment` API routes.
Technician chemical actions include create, edit, restock, and deactivate;
equipment actions include create, edit/status updates, quantity adjustments,
and recording service. The backend has no equipment-delete endpoint, so the
mobile app does not expose equipment deletion. Chemical deletion is a backend
deactivation operation that preserves its inventory history.

The technician Calculator tab opens a hub with three separate destinations:
Solution Calculator, Unit Conversion, and Math Calculator. Those tools use local
formulas/mathjs only and do not request calculator data from the backend.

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
