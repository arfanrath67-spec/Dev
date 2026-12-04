# Secure Remote View

Consent-based Android camera and screen sharing with a browser dashboard.

## Safety model
- The device owner starts camera capture from the Android app and grants Android camera permission.
- The device owner separately starts screen sharing and approves the Android MediaProjection system dialog.
- The owner can stop either stream at any time. No stealth access, permission bypass, persistence, or recording is included.
- Invitation links are bearer credentials. Keep them private and configure expiry and rate limits before public deployment.

## Layout
- dashboard/: browser viewer UI
- android/: Android companion app permission-flow scaffold
- worker/: Cloudflare Worker + Durable Object signaling scaffold

## Cloudflare
1. Configure a Worker with a Durable Object binding named SESSIONS targeting SessionRoom.
2. Set ADMIN_TOKEN as a Worker secret.
3. Deploy the Worker and connect this repository's dashboard/ directory to Cloudflare Pages.
4. Configure HTTPS/WSS origins and strict origin checks before public use.

## Android
Open android/ in Android Studio after adding Gradle wrapper/build files and integrating a reviewed WebRTC library. The included Kotlin activity only demonstrates owner-triggered permission prompts; it is not a functioning streaming APK yet.

## Status
Starter scaffold only. Signaling and native media transport require integration, tests, and security review before production.
