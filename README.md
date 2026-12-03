<div align="center">

<img src="icon.png" alt="Lofi Study Timer icon" width="128" height="128">

# Lofi Study Timer

**Study with a cozy lofi girl.** A free Pomodoro timer with lofi music, rain sounds, a time table and focus stats.<br>
On the web, Android, Windows, Mac and Linux. No account. No ads. Your data stays on your device.

[![Open the app](https://img.shields.io/badge/Open%20the%20app-pomodoro.wondermayank.in-4a6cf7?style=for-the-badge)](https://pomodoro.wondermayank.in)
[![Made by wondermayank.in](https://img.shields.io/badge/Made%20by-wondermayank.in-1c2036?style=for-the-badge)](https://wondermayank.in)
[![Contact](https://img.shields.io/badge/Contact-wondermayank.in%2Fcontact-7f90ff?style=for-the-badge)](https://wondermayank.in/contact)

<br>

<img src="og.png" alt="Lofi Study Timer preview" width="720">

</div>

---

## Made by

**[wondermayank.in](https://wondermayank.in)** builds free tools for students and creators.
Questions, feedback or bug reports: **[wondermayank.in/contact](https://wondermayank.in/contact)**

## What it can do

| | |
|---|---|
| **Pomodoro timer** | Study, break and long break, with presets (Classic 25/5, Deep 50/10, Boards 90/15, Quick 15/3) or your own times on a dial. Uses real clock time, so it stays right while minimised. |
| **Lofi scenes** | A looping lofi video for paper and pen, reading, laptop and books, laptop only, plus break, rest and nap scenes. Fullscreen clock included. |
| **Sounds** | Generated lofi, rain, brown noise, or your own mp3 files. Volume slider, chime and vibration switches. |
| **Plan** | Tasks that count their own Pomodoros and an exam countdown above the timer. |
| **Timetable** | A weekly timetable: add subjects with a start time, length and the days they repeat on. It shows how much of each plan you actually studied (Done, In progress, Missed) and a week summary of planned vs studied time. The play button starts a round with the right subject. |
| **Wheel** | A built-in Spin the Wheel (up to 50 options with colours, icons or images, themes, no-repeat and elimination modes, history). Handy for picking the next subject or a break reward. |
| **Stats** | Today's minutes, daily goal, streak badges (3, 7, 14, 30, 100 days), weekly bar chart, heat-map calendar and subject totals. |
| **Focus tools** | Strict mode, auto-continue, keep screen awake, keyboard shortcuts (Space, R, S, F). |
| **Looks** | Light and dark theme, accent colours and a soft neumorphic design. |
| **Offline** | A service worker saves the page and videos, so it opens without internet. |
| **Android app** | Background timer, live "minutes left" notification, alerts at the end of each phase, and a home screen widget. |
| **Desktop apps** | Tray or menu bar timer, always-on-top mini timer, global shortcuts, taskbar progress or dock badge, strict mode levels, idle detection, native notifications, launch at login and self-updating. |
| **Welcome screen** | The app opens only after you tick the box agreeing to the Terms and Privacy Policy. |
| **Private** | No account, no analytics, no ads. Everything is stored on your device. |

## Download

| Platform | Download |
|---|---|
| 🌐 **Website** | [pomodoro.wondermayank.in](https://pomodoro.wondermayank.in) |
| 🤖 **Android** | [LofiStudy.apk](https://pomodoro.wondermayank.in/apk/LofiStudy.apk) |
| 🪟 **Windows** | [LofiStudy-Windows.exe](https://github.com/wondermayank/pomodoro/releases/download/desktop/LofiStudy-Windows.exe) |
| 🍎 **Mac** | [LofiStudy-Mac.dmg](https://github.com/wondermayank/pomodoro/releases/download/desktop/LofiStudy-Mac.dmg) |
| 🐧 **Linux** | [LofiStudy-Linux.AppImage](https://github.com/wondermayank/pomodoro/releases/download/desktop/LofiStudy-Linux.AppImage) |
| 📱 **iPhone / iPad** | Open the website in Safari, tap Share, then **Add to Home Screen** |

### Install in one click or with a command

Open **Settings → Install app** in the website. It detects your device and shows a download button, a one-click install (Chrome and Edge) and a command to copy.

**Windows** (PowerShell)
```powershell
Invoke-WebRequest -Uri "https://github.com/wondermayank/pomodoro/releases/download/desktop/LofiStudy-Windows.exe" -OutFile "$env:TEMP\LofiStudy.exe"; Start-Process "$env:TEMP\LofiStudy.exe"
```

**Mac** (Terminal)
```bash
curl -L -o ~/Downloads/LofiStudy-Mac.dmg "https://github.com/wondermayank/pomodoro/releases/download/desktop/LofiStudy-Mac.dmg" && open ~/Downloads/LofiStudy-Mac.dmg
```

**Linux** (terminal)
```bash
curl -L -o LofiStudy.AppImage "https://github.com/wondermayank/pomodoro/releases/download/desktop/LofiStudy-Linux.AppImage" && chmod +x LofiStudy.AppImage && ./LofiStudy.AppImage
```

**Android** (optional, from a computer with adb, after downloading the APK)
```bash
adb install LofiStudy.apk
```

> The desktop builds are not code-signed yet, so your system may warn you. The Windows installer is the standard Windows setup wizard (installs for your user by default, no admin needed). Updates show the same Windows setup window.
> **Windows:** SmartScreen → More info → Run anyway. See [Fix the Windows warning](#fix-the-windows-warning).
> **Mac:** right-click the app → Open. If macOS says it is damaged, run `xattr -cr "/Applications/Lofi Study Timer.app"`.
> **Linux:** `chmod +x LofiStudy-Linux.AppImage`, then run it.

## Fix the Windows warning

Windows shows "Windows protected your PC" (SmartScreen) for any app that is not code-signed and has few downloads. The app is not harmful; Windows just does not know the publisher yet.

- **For users:** click **More info → Run anyway**. In Edge or Chrome, open the downloads list, then **Keep → Show more → Keep anyway**.
- **For the developer (real fix):** sign the `.exe` with a code-signing certificate. Add the certificate as the GitHub secrets `WIN_CSC_LINK` (base64 of the `.pfx` file or a download URL) and `WIN_CSC_KEY_PASSWORD`; the **Build Desktop** workflow then signs the Windows build automatically. An EV certificate, or a certificate from Microsoft Trusted Signing where available, gets rid of the warning fastest; a normal OV certificate removes the "unknown publisher" text but SmartScreen reputation still builds over time.
- **Free help:** send the installer to Microsoft at <https://www.microsoft.com/wdsi/filesubmission> as a developer false-positive report, and keep the same file name for every release so reputation carries over.

## Set up your own copy

You need a GitHub account and a free Cloudflare account.

1. **Fork** this repo (or download it and push it to your own repo) and keep the code on the `main` branch.
2. In GitHub go to **Settings → Secrets and variables → Actions** and add:
   - `CLOUDFLARE_API_TOKEN` (permission: *Cloudflare Pages: Edit*)
   - `CLOUDFLARE_ACCOUNT_ID`
3. Push to `main`. The **Deploy to Cloudflare Pages** workflow creates the `pomodoro` project and publishes the site.
4. In Cloudflare go to **Workers & Pages → pomodoro → Custom domains** and add your domain.
5. Replace `pomodoro.wondermayank.in` and `wondermayank/pomodoro` with your own in `index.html`, `manifest.json`, `capacitor.config.json`, `sitemap.xml`, `robots.txt`, `llms.txt`, `llms-full.txt`, `desktop/main.js` and `desktop/package.json`.
6. Run **Build APK** in the Actions tab for Android, and **Build Desktop** for Windows, Mac and Linux.
7. Optional: put your own mp3 files in `music/` and list them in `TRACKS` in `index.html`.

Please keep the "by wondermayank.in" credit in the footer if you share your copy.

## What is in this repo

| Path | Purpose |
|---|---|
| `index.html` | The whole app (HTML, CSS and JavaScript) for web, Android and desktop |
| `wheel.html` | The Spin the Wheel tool shown in the Wheel tab |
| `terms.html`, `privacy.html` | Terms & Conditions and Privacy Policy |
| `sw.js`, `manifest.json`, `offline.html` | Offline support and installable web app |
| `llms.txt`, `llms-full.txt`, `sitemap.xml`, `robots.txt` | Information for AI assistants and search engines |
| `desktop/` | Electron shell (tray, mini timer, shortcuts, updater) |
| `android-widget/` | Android home screen widget |
| `apk/` | Built Android APK |
| `videos/`, `music/` | Scene videos and your own tracks |
| `.github/workflows/` | Cloudflare deploy, APK build, desktop build |

<details>
<summary><b>Developer notes: apps, updates and background timer</b></summary>

### One file, three editions
One `index.html` serves the website, the Android app and the desktop apps. A tiny script in `<head>` sets `data-app` to `web`, `android` or `desktop` before the page paints. In CSS, give an element class `web-only` to show it only on the website, or `app-only` to show it only inside the apps.

### App updates without reinstalling
- **Screen, UI and code changes:** the apps open `https://pomodoro.wondermayank.in`, so every site deploy updates them automatically.
- **New APK versions:** Android only updates in place if the new APK is signed with the same key and has a higher version. Create the key once:
  ```
  keytool -genkeypair -v -keystore lofi.jks -alias lofi -keyalg RSA -keysize 2048 -validity 10000
  ```
  Convert it to text (PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("lofi.jks"))`, Mac/Linux: `base64 -w0 lofi.jks`) and add the GitHub secrets `ANDROID_KEYSTORE_BASE64` and `ANDROID_KEYSTORE_PASSWORD`. Keep `lofi.jks` safe and never commit it.
- Phones that installed an older debug-signed APK must uninstall once; after that, updates install over the top.

### Offline
- **Website:** the service worker saves the page and all videos on the first visit.
- **Apps:** each build contains a full copy. With internet they open the live site; without it they open the built-in copy, which changes only when you install a new build.

### Android background timer
While a session runs, the app keeps a notification showing the minutes left and schedules alerts for the end of each study round and break. It uses `@capawesome-team/capacitor-android-foreground-service`. If the APK build fails, open the failed step in the Actions tab. Android may ask for notification permission the first time you press Start.

### Android widget
Long-press the home screen → Widgets → Lofi Study Timer. It shows a live countdown, the phase, the round and today's minutes. `android-widget/` holds the Java and resource files; the **Build APK** workflow copies them into the generated project. It needs a new APK install.

### Desktop builds
The **Build Desktop** workflow builds all three with Electron and publishes them to the **Releases** page under the tag `desktop`. Each run bumps the version to `1.0.<run number>` and uploads `latest*.yml`, `.zip` and `.blockmap` files that the updater reads, so do not delete them. Windows and Linux update in the background. On Mac the build is unsigned, so the app opens the `.dmg` download instead of replacing itself; real in-place updates need an Apple Developer certificate.

### Desktop shortcuts
`Ctrl/Cmd+Shift+P` start or pause from any app, `Ctrl/Cmd+Shift+M` mini timer. If another app owns a shortcut, it is skipped.

</details>

## Legal

- [Terms & Conditions](terms.html)
- [Privacy Policy](privacy.html)

---

<div align="center">

Made with care by **[wondermayank.in](https://wondermayank.in)** · [Contact](https://wondermayank.in/contact)

</div>
