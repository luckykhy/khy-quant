#!/usr/bin/env bash
# Build Android APK for KHY-Quant
#
# Prerequisites:
#   - Android SDK installed (ANDROID_HOME set)
#   - Java 17+ (for Gradle)
#   - Node.js 18+
#
# For release signing, set these environment variables:
#   KEYSTORE_PATH     - Path to your .keystore file
#   KEYSTORE_PASSWORD - Keystore password
#   KEY_ALIAS         - Key alias name (default: khy-quant)
#   KEY_PASSWORD      - Key password
#
# To generate a keystore:
#   keytool -genkeypair -v -keystore khy-quant.keystore \
#     -alias khy-quant -keyalg RSA -keysize 2048 -validity 10000
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
FRONTEND_DIR="$PROJECT_ROOT/frontend"

echo "=========================================="
echo " KHY-Quant Android APK Build"
echo "=========================================="
echo ""

# Step 1: Check prerequisites
echo "[1/4] Checking prerequisites..."
if [ -z "$ANDROID_HOME" ] && [ -z "$ANDROID_SDK_ROOT" ]; then
    echo "ERROR: ANDROID_HOME or ANDROID_SDK_ROOT is not set."
    echo "Please install Android Studio and set the environment variable."
    echo "  export ANDROID_HOME=\$HOME/Android/Sdk"
    exit 1
fi
java -version 2>/dev/null || { echo "ERROR: Java not found. Install JDK 17+."; exit 1; }
echo "Prerequisites OK."
echo ""

# Step 2: Build frontend
echo "[2/4] Building Vue frontend..."
cd "$FRONTEND_DIR"
if [ ! -d "node_modules" ]; then
    npm install --registry https://registry.npmmirror.com
fi
npm run build
echo ""

# Step 3: Sync with Capacitor
echo "[3/4] Syncing with Capacitor..."
npx cap sync android
echo ""

# Step 4: Build APK
echo "[4/4] Building Android APK..."
cd "$FRONTEND_DIR/android"

if [ -n "$KEYSTORE_PATH" ] && [ -f "$KEYSTORE_PATH" ]; then
    echo "Building signed release APK..."
    ./gradlew assembleRelease \
        -Pandroid.injected.signing.store.file="$KEYSTORE_PATH" \
        -Pandroid.injected.signing.store.password="$KEYSTORE_PASSWORD" \
        -Pandroid.injected.signing.key.alias="${KEY_ALIAS:-khy-quant}" \
        -Pandroid.injected.signing.key.password="$KEY_PASSWORD"
    APK_PATH="app/build/outputs/apk/release/app-release.apk"
else
    echo "Building debug APK (no signing config)..."
    ./gradlew assembleDebug
    APK_PATH="app/build/outputs/apk/debug/app-debug.apk"
fi
echo ""

echo "=========================================="
echo " Build complete!"
echo " APK: $FRONTEND_DIR/android/$APK_PATH"
echo "=========================================="
