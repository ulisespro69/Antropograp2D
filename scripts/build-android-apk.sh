#!/usr/bin/env bash
set -euo pipefail

echo "============================================"
echo "  Generador de APK Android - Antropograp2D"
echo "============================================"

if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] No se encontró Node.js. Instálalo desde https://nodejs.org/"
  exit 1
fi

if ! command -v java >/dev/null 2>&1; then
  echo "[ERROR] No se encontró Java JDK 21. Instala Android Studio o JDK 21."
  exit 1
fi

echo "[1/4] Instalando dependencias..."
ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm install

echo "[2/4] Compilando aplicación web y sincronizando Android..."
npm run android:sync

echo "[3/4] Compilando archivo .APK con Gradle..."
cd android
chmod +x gradlew
./gradlew assembleDebug --no-daemon
cd ..

echo "[4/4] Copiando APK final a release/Antropograp2D-v1.0.0.apk..."
mkdir -p release
cp android/app/build/outputs/apk/debug/app-debug.apk release/Antropograp2D-v1.0.0.apk

echo ""
echo "============================================"
echo "  APK listo en: release/Antropograp2D-v1.0.0.apk"
echo "============================================"
