# Secure Remote View

Consent-based Android camera and screen sharing with a browser viewer.

## Consent and privacy
- The Android owner must deliberately start each capture type from the companion app.
- Camera access requires Android's runtime camera permission.
- Screen capture requires the Android system MediaProjection approval prompt.
- The owner can stop sharing at any time. The viewer cannot start capture on the Android device.
- No stealth access, permission bypass, hidden persistence, or recording is implemented.
- Invitation credentials are bearer secrets. Share them only with the intended viewer.

## Current implementation
- `dashboard/`: browser-side WebRTC receiver. It accepts an invitation JSON object, connects to the Worker signaling route, answers an owner's WebRTC offer, and displays incoming streams.
- `worker/`: Cloudflare Worker + Durable Object signaling scaffold. The owner must send an explicit consent message before offer/answer/ICE messages are relayed.
- `android/`: Android permission-flow prototype only. It currently requests camera and MediaProjection consent but does **not** yet capture or transmit media.

The browser dashboard is not a complete end-to-end product yet: an Android WebRTC sender is still required to create the offer and publish camera/screen tracks. The first received stream is displayed in the Camera panel and the second in the Screen panel.

## Invitation flow
1. Deploy the Worker and set the `ADMIN_TOKEN` secret.
2. Set the `PUBLIC_WORKER_URL` Worker variable to the deployed HTTPS origin, e.g. `https://your-worker.example.workers.dev`.
3. An authorized session creator sends `POST /invite` with `Authorization: Bearer <ADMIN_TOKEN>`.
4. Paste the returned JSON (`workerUrl`, `sessionId`, and `token`) into the dashboard.
5. The Android owner must connect as role `owner`, explicitly approve sharing, and publish WebRTC media. Do not distribute the invitation publicly.

## Cloudflare setup
1. Configure a Durable Object binding named `SESSIONS` targeting `SessionRoom`.
2. Set `ADMIN_TOKEN` as a Worker secret and `PUBLIC_WORKER_URL` as a Worker variable.
3. Deploy the Worker and connect `dashboard/` to Cloudflare Pages.
4. Before public deployment, add strict Origin/CORS validation, invitation expiry and one-time use, rate limits, abuse monitoring, and a reviewed authorization lifecycle.
5. Use HTTPS/WSS only in production.

## Android setup
Open `android/` in Android Studio. The current Kotlin activity is a permission-flow prototype, not a working streaming APK. A production sender still needs a reviewed WebRTC implementation, authenticated owner signaling, lifecycle-safe capture, foreground-service handling for MediaProjection, and device/version testing.

## Validation status
The dashboard receiver and Worker signaling scaffold have been committed, but the Android sender has not been implemented or built. No APK has been produced and no Cloudflare service has been deployed. Do not use this repository as a production remote-access system until the missing sender, security controls, and end-to-end tests are complete.
