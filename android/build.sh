#!/usr/bin/env bash
# Build signed APK manually (no Gradle). © المهندس محمد البخيتي
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
APP="$(cd "$ROOT/.." && pwd)"
export JAVA_HOME="${JAVA_HOME:-$ROOT/tools/jdk-17.0.21.1+2}"
export PATH="$JAVA_HOME/bin:$PATH"
BT="${ANDROID_BUILD_TOOLS:-$ROOT/sdk/build-tools/34.0.0}"
ANDROID_JAR="${ANDROID_JAR:-$ROOT/sdk/platforms/android-34/android.jar}"
PROJ="$ROOT/project"
OUT="$ROOT/build"
rm -rf "$OUT"; mkdir -p "$OUT/classes" "$OUT/dex"

# refresh web asset from source of truth
cp "$APP/app/index.html" "$PROJ/assets/www/index.html"

# 1. compile resources
"$BT/aapt2" compile --dir "$PROJ/res" -o "$OUT/res.zip"
# 2. link -> unsigned apk + R.java
"$BT/aapt2" link -o "$OUT/unsigned.apk" -I "$ANDROID_JAR" \
  --manifest "$PROJ/AndroidManifest.xml" -A "$PROJ/assets" \
  --java "$OUT" "$OUT/res.zip"
# 3. compile java
find "$PROJ/src" "$OUT" -name '*.java' > "$OUT/sources.txt"
"$JAVA_HOME/bin/javac" -source 17 -target 17 -encoding UTF-8 \
  -classpath "$ANDROID_JAR" -d "$OUT/classes" @"$OUT/sources.txt"
# 4. dex
"$BT/d8" --lib "$ANDROID_JAR" --min-api 24 --output "$OUT/dex" \
  $(find "$OUT/classes" -name '*.class')
# 5. add dex, align, sign
cp "$OUT/unsigned.apk" "$OUT/with-dex.apk"
(cd "$OUT/dex" && zip -q "$OUT/with-dex.apk" classes.dex)
"$BT/zipalign" -f 4 "$OUT/with-dex.apk" "$OUT/aligned.apk"
export SMART_TEACHER_PW="$(grep '^password=' "${DEVELOPER_ONLY:-$APP/developer-only}/android-signing.txt" | cut -d= -f2)"
"$BT/apksigner" sign --ks "${DEVELOPER_ONLY:-$APP/developer-only}/exam-editor-release.keystore" \
  --ks-key-alias exam-editor --ks-pass env:SMART_TEACHER_PW --key-pass env:SMART_TEACHER_PW \
  --out "$OUT/smart-teacher.apk" "$OUT/aligned.apk"
"$BT/apksigner" verify --verbose --print-certs "$OUT/smart-teacher.apk"
python3 -c "import shutil;shutil.copy('$OUT/exam-editor.apk','$APP/المعلم-الذكي.apk')"
ls -lh "$OUT/smart-teacher.apk"
