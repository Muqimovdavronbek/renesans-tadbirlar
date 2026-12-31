#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ANDROID_DIR="$ROOT_DIR/android"
BUILD_DIR="$ANDROID_DIR/build"
DIST_DIR="$ROOT_DIR/dist"

SDK_DIR="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-/home/admin3011/Android/Sdk}}"
BUILD_TOOLS="$SDK_DIR/build-tools/35.0.0"
PLATFORM_JAR="$SDK_DIR/platforms/android-35/android.jar"

KEYSTORE="$ANDROID_DIR/renesans-release.jks"
KEY_ALIAS="renesans"
KEY_PASS="${RENESANS_KEY_PASS:-Renesans2026Key}"

rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR/res_compiled" "$BUILD_DIR/gen" "$BUILD_DIR/classes" "$BUILD_DIR/dex" "$BUILD_DIR/assets/site" "$DIST_DIR"

# 1. Copy latest web app + AI face models into Android assets/site
cp -r "$ROOT_DIR/public/." "$BUILD_DIR/assets/site/"

# 2. Compile Android XML resources
"$BUILD_TOOLS/aapt2" compile --dir "$ANDROID_DIR/res" -o "$BUILD_DIR/res_compiled/res.zip"

# 3. Link resources + AndroidManifest + assets into base APK
"$BUILD_TOOLS/aapt2" link \
  -o "$BUILD_DIR/unaligned.apk" \
  -I "$PLATFORM_JAR" \
  --manifest "$ANDROID_DIR/AndroidManifest.xml" \
  --java "$BUILD_DIR/gen" \
  -A "$BUILD_DIR/assets" \
  -R "$BUILD_DIR/res_compiled/res.zip" \
  --auto-add-overlay

# 4. Compile Java sources
javac --release 11 \
  -classpath "$PLATFORM_JAR" \
  -d "$BUILD_DIR/classes" \
  "$BUILD_DIR/gen/uz/renesans/tadbirlar/R.java" \
  "$ANDROID_DIR/src/uz/renesans/tadbirlar/MainActivity.java"

# 5. Convert bytecode to DEX
"$BUILD_TOOLS/d8" \
  --min-api 24 \
  --lib "$PLATFORM_JAR" \
  --output "$BUILD_DIR/dex" \
  "$BUILD_DIR/classes/uz/renesans/tadbirlar/"*.class

# 6. Inject classes.dex into APK
(cd "$BUILD_DIR/dex" && zip -q -u "$BUILD_DIR/unaligned.apk" classes.dex)

# 7. Align APK
"$BUILD_TOOLS/zipalign" -f -p 4 "$BUILD_DIR/unaligned.apk" "$BUILD_DIR/aligned.apk"

# 8. Create keystore if needed and sign APK (v1 + v2 + v3)
if [[ ! -f "$KEYSTORE" ]]; then
  keytool -genkeypair -v \
    -keystore "$KEYSTORE" \
    -storetype PKCS12 \
    -alias "$KEY_ALIAS" \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$KEY_PASS" -keypass "$KEY_PASS" \
    -dname "CN=Renesans Tadbirlar, OU=IT, O=Renesans Talim Universiteti, L=Tashkent, C=UZ"
fi

OUT_APK="$DIST_DIR/Renesans_Tadbir_v2.apk"
"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-key-alias "$KEY_ALIAS" \
  --ks-pass "pass:$KEY_PASS" \
  --key-pass "pass:$KEY_PASS" \
  --out "$OUT_APK" \
  "$BUILD_DIR/aligned.apk"

# 9. Verify signature
"$BUILD_TOOLS/apksigner" verify --verbose "$OUT_APK"
ls -lh "$OUT_APK"
echo "APK tayyor: $OUT_APK"
