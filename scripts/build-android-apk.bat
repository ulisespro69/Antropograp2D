@echo off
setlocal
echo ============================================
echo   Generador de APK Android - Antropograp2D
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] No se encontro Node.js. Descargalo desde https://nodejs.org/
  pause
  exit /b 1
)

where java >nul 2>nul
if errorlevel 1 (
  echo [ERROR] No se encontro Java JDK 21. Instala Android Studio o JDK 21.
  pause
  exit /b 1
)

echo [1/4] Instalando dependencias...
set ELECTRON_SKIP_BINARY_DOWNLOAD=1
call npm install
if errorlevel 1 exit /b 1

echo [2/4] Compilando aplicacion web y sincronizando Android...
call npm run android:sync
if errorlevel 1 exit /b 1

echo [3/4] Compilando archivo .APK con Gradle...
pushd android
call gradlew.bat assembleDebug --no-daemon
if errorlevel 1 (
  popd
  exit /b 1
)
popd

echo [4/4] Copiando APK final a release\Antropograp2D-v1.0.0.apk...
if not exist release mkdir release
copy /Y android\app\build\outputs\apk\debug\app-debug.apk release\Antropograp2D-v1.0.0.apk >nul

echo.
echo ============================================
echo   APK listo en: release\Antropograp2D-v1.0.0.apk
echo ============================================
pause
