#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"
if [[ -z "${ANDROID_HOME:-}${ANDROID_SDK_ROOT:-}" ]]; then
  echo "Android SDK path is not set."
  echo "Set ANDROID_HOME or ANDROID_SDK_ROOT to an installed Android SDK."
  echo "The Android Gradle plugin needs platform 35 and matching build-tools."
  exit 2
fi
if [[ -x ./gradlew ]]; then
  GRADLE=./gradlew
elif command -v gradle >/dev/null 2>&1; then
  GRADLE=gradle
else
  echo "Gradle is missing. Install Gradle or add the project Gradle wrapper."
  exit 2
fi
"$GRADLE" --no-daemon :app:assembleDebug
APK="app/build/outputs/apk/debug/app-debug.apk"
test -s "$APK"
mkdir -p dist
cp "$APK" dist/Genesis38-Creature-Atelier-1.5.3-debug.apk
sha256sum dist/Genesis38-Creature-Atelier-1.5.3-debug.apk | tee dist/Genesis38-Creature-Atelier-1.5.3-debug.apk.sha256
echo "Local build complete: $ROOT/dist/Genesis38-Creature-Atelier-1.5.3-debug.apk"
