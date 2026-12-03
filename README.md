# Lofi Study Timer 🍅
Repo: https://github.com/wondermayank/pomodoro  ·  Site: https://pomodoro.wondermayank.in (Cloudflare Pages)

## Setup
1. Push this folder to `main`.
2. Repo Settings > Secrets > Actions: add `CLOUDFLARE_API_TOKEN` (permission: Cloudflare Pages: Edit) and `CLOUDFLARE_ACCOUNT_ID`.
3. Push. **Deploy to Cloudflare Pages** creates the `pomodoro` project and deploys.
4. Cloudflare dashboard > Workers & Pages > pomodoro > Custom domains > add `pomodoro.wondermayank.in`.
5. **Build APK** builds the app, commits it to `apk/LofiStudy.apk`, then the site redeploys so the Download button works. (You can also add the APK to `apk/` by hand.)

## Background
The timer uses real clock time, so it stays correct while the app is minimised. In the APK, a notification is scheduled for the end of each study and break phase. Music may pause when Android suspends the app.

Own music: put mp3 files in `music/` and list them in `TRACKS` in index.html.

## App updates without reinstalling
- **Screen/UI/code changes:** the app opens https://pomodoro.wondermayank.in inside the app, so every site deploy updates the app automatically.
- **New APK versions:** Android only updates in place if the new APK is signed with the SAME key and has a higher version. Create the key once:
  ```
  keytool -genkeypair -v -keystore lofi.jks -alias lofi -keyalg RSA -keysize 2048 -validity 10000
  ```
  Convert it to text (PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("lofi.jks"))`, Mac/Linux: `base64 -w0 lofi.jks`) and add GitHub secrets `ANDROID_KEYSTORE_BASE64` (that text) and `ANDROID_KEYSTORE_PASSWORD` (your password). Keep lofi.jks safe and never commit it.
- Phones that installed an older debug-signed APK must uninstall once; after that, updates install over the top.

## Offline version
- **Website:** the service worker saves the page and all videos on the first visit, so it opens offline. A blue notice says you're offline and using the saved version.
- **App:** the APK contains a full copy of the app. With internet it opens the live site (always updated). With no internet it opens the built-in copy and shows "You're using the offline version. It won't update...". That copy only changes when you install a new APK.
