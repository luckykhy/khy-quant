# KHY-Quant Build Guide

Build instructions for all three platforms: Android APK, Windows EXE, and Ubuntu AppImage/DEB.

---

## Prerequisites (All Platforms)

- **Node.js** 18+ (20.x recommended)
- **npm** 9+
- **Git**

---

## 1. Android APK (Capacitor)

The Android APK wraps the Vue 3 frontend in a native WebView and connects to a hosted backend (e.g., `https://khyquant.top`). The Express backend does not run on the device.

### Additional Prerequisites

- **Android Studio** (includes Android SDK)
- **JDK 17+** (included with Android Studio)
- Set `ANDROID_HOME` environment variable:
  ```bash
  export ANDROID_HOME=$HOME/Android/Sdk
  export PATH=$PATH:$ANDROID_HOME/platform-tools
  ```

### Build Commands

```bash
# Quick build (uses build script)
bash scripts/build-android.sh

# Or step by step:
cd frontend
npm install
npm run build
npx cap sync android
cd android
./gradlew assembleDebug      # Debug APK (no signing)
./gradlew assembleRelease    # Release APK (requires signing)
```

### Output

- **Debug APK:** `frontend/android/app/build/outputs/apk/debug/app-debug.apk`
- **Release APK:** `frontend/android/app/build/outputs/apk/release/app-release.apk`

### Release Signing

1. Generate a keystore (one-time):
   ```bash
   keytool -genkeypair -v -keystore khy-quant.keystore \
     -alias khy-quant -keyalg RSA -keysize 2048 -validity 10000
   ```

2. Build with signing credentials:
   ```bash
   export KEYSTORE_PATH=/path/to/khy-quant.keystore
   export KEYSTORE_PASSWORD=your_password
   export KEY_ALIAS=khy-quant
   export KEY_PASSWORD=your_key_password
   bash scripts/build-android.sh
   ```

### Configure Backend URL

By default, the APK connects to `https://khyquant.top`. To change:

- Edit `frontend/capacitor.config.ts` → `server.url`
- Or at runtime: `localStorage.setItem('khy_backend_url', 'https://your-server.com')`

---

## 2. Windows EXE (Electron + NSIS)

The Windows installer bundles the Vue frontend, Express backend, and a portable Node.js binary. It runs standalone with SQLite (no external database needed).

### Additional Prerequisites

- **Windows 10/11** (build machine)
- Portable Node.js in `tools/node-portable/node.exe` (already included)

### Build Commands

```bash
# Using build script
cd app
build.bat

# Or step by step:
cd frontend && npm install && npm run build && cd ..
cd app/resources/app && npm install
npx electron-builder --win
```

### Output

- **Installer:** `dist/KHY-Quant量化交易系统-Setup.exe`

The NSIS installer creates desktop and Start Menu shortcuts. Users can choose the installation directory.

---

## 3. Ubuntu AppImage + DEB (Electron)

The Linux build bundles the same frontend + backend as the Windows version, but as AppImage and .deb packages.

### Additional Prerequisites

- **Ubuntu 20.04+** (build machine)
- Build tools: `sudo apt install build-essential`
- For .deb packaging: `sudo apt install dpkg fakeroot`

### Prepare Linux Node.js Binary

The Electron app needs a portable Node.js binary to run the backend process:

```bash
bash tools/download-node-linux.sh
```

This downloads Node.js 20.x and places it at `tools/node-portable/node`.

### Build Commands

```bash
# Using build script
cd app
bash build.sh

# Or step by step:
cd frontend && npm install && npm run build && cd ..
cd app/resources/app && npm install
npx electron-builder --linux
```

### Output

- **AppImage:** `dist/KHY-Quant*.AppImage` (portable, runs on any Linux distro)
- **DEB:** `dist/khy-quant*.deb` (install via `sudo dpkg -i`)

### Install DEB Package

```bash
sudo dpkg -i dist/khy-quant*.deb
sudo apt-get install -f   # Fix any missing dependencies
```

### Run AppImage

```bash
chmod +x dist/KHY-Quant*.AppImage
./dist/KHY-Quant*.AppImage
```

---

## Architecture Notes

### Desktop (Windows/Linux)

```
Electron Main Process
  ├── Spawns: Node.js backend (port 3000)
  │     └── Database: PostgreSQL (if available) or SQLite (auto-fallback)
  ├── Serves: Static frontend (port 8080)
  └── BrowserWindow → http://localhost:8080
```

- The backend runs as a child process with `--max-old-space-size=512`
- SQLite database is stored in the user data directory
- No internet connection required for local mode

### Android (Capacitor)

```
Native Android WebView
  └── Loads: https://khyquant.top (or configured backend URL)
```

- The backend runs on a remote server, not on the device
- Requires network connectivity
- Users can configure a custom backend URL via app settings

---

## Environment Variables

| Variable | Purpose | Default |
|----------|---------|---------|
| `KEYSTORE_PATH` | Android signing keystore | *(none)* |
| `KEYSTORE_PASSWORD` | Keystore password | *(none)* |
| `KEY_ALIAS` | Key alias | `khy-quant` |
| `KEY_PASSWORD` | Key password | *(none)* |
| `ANDROID_HOME` | Android SDK path | *(none)* |
