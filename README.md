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
