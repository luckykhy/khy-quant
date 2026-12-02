#!/usr/bin/env bash
# Download Node.js 20.x Linux x64 binary for portable use in Electron packaging.
# This binary is bundled into the AppImage/DEB via electron-builder extraResources.
#
# Usage: bash tools/download-node-linux.sh
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
TARGET_DIR="$SCRIPT_DIR/node-portable"
TARGET_BIN="$TARGET_DIR/node"
NODE_VERSION="v20.18.3"
MIRROR="https://npmmirror.com/mirrors/node"
ARCHIVE_URL="${MIRROR}/${NODE_VERSION}/node-${NODE_VERSION}-linux-x64.tar.xz"

if [ -f "$TARGET_BIN" ]; then
    echo "Node.js binary already exists at $TARGET_BIN"
    "$TARGET_BIN" --version
    exit 0
fi

echo "Downloading Node.js ${NODE_VERSION} Linux x64..."
TMP_DIR=$(mktemp -d)
TMP_ARCHIVE="$TMP_DIR/node.tar.xz"

curl -fSL --progress-bar -o "$TMP_ARCHIVE" "$ARCHIVE_URL"
echo "Extracting..."
tar -xf "$TMP_ARCHIVE" -C "$TMP_DIR"

mkdir -p "$TARGET_DIR"
cp "$TMP_DIR/node-${NODE_VERSION}-linux-x64/bin/node" "$TARGET_BIN"
chmod +x "$TARGET_BIN"

# Clean up
rm -rf "$TMP_DIR"

echo "Done! Node.js binary installed at $TARGET_BIN"
"$TARGET_BIN" --version
