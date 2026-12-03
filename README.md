# Lofi Study Timer 🍅
1. Repo: https://github.com/wondermayank/pomodoro , push this folder to `main`. Live at https://pomodoro.wondermayank.in (CNAME included; point the domain DNS to GitHub Pages).
2. Settings > Pages > Source = **GitHub Actions**. Site goes live automatically.
3. Actions tab > **Build APK** > download artifact `LofiStudy-APK` (app-debug.apk), install on phone.
Add your own music: put mp3 files in `music/` and list them in `TRACKS` at the top of the script in index.html.

Put the built APK in `apk/` named `LofiStudy.apk`; the site's Download button uses it.
