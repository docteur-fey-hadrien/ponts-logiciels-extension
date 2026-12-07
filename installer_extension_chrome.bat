@echo off
chcp 65001 >nul
echo ============================================================================
echo   PONTS LOGICIELS v4.3.3 — INSTALLATION / MISE A JOUR EXTENSION CHROME
echo ============================================================================
echo.
set "LOCAL_EXT=C:\PontsLogiciels_Extension"
set "SELF_DIR=%~dp0"
if "%SELF_DIR:~-1%"=="\" set "SELF_DIR=%SELF_DIR:~0,-1%"
set "SOURCE_EXT=%SELF_DIR%\extension"

if exist "%SELF_DIR%\manifest.json" (
    set "SOURCE_EXT=%SELF_DIR%"
)
if exist "\\SERVEUR_LOCAL\ponts logiciels\extension\manifest.json" (
    set "SOURCE_EXT=\\SERVEUR_LOCAL\ponts logiciels\extension"
)

if not exist "%LOCAL_EXT%" mkdir "%LOCAL_EXT%"

if exist "%SOURCE_EXT%\manifest.json" (
    echo [1/2] Copie des fichiers depuis %SOURCE_EXT% vers %LOCAL_EXT% ...
    xcopy "%SOURCE_EXT%\*" "%LOCAL_EXT%\" /E /Y /I /Q >nul
    del /q "%LOCAL_EXT%\*.zip" "%LOCAL_EXT%\*.ps1" "%LOCAL_EXT%\*.py" "%LOCAL_EXT%\*.bat" 2>nul
) else (
    echo [1/2] Telechargement de l'extension depuis le serveur http://localhost:8000/extension/ ...
    powershell -NoProfile -Command "$ErrorActionPreference='Stop'; $z = Join-Path $env:TEMP 'PontsExt.zip'; try { Invoke-WebRequest -Uri 'http://localhost:8000/extension/PontsLogiciels_Extension.zip' -OutFile $z -TimeoutSec 8 } catch { Invoke-WebRequest -Uri 'http://127.0.0.1:8000/extension/PontsLogiciels_Extension.zip' -OutFile $z -TimeoutSec 8 }; Expand-Archive -Path $z -DestinationPath 'C:\PontsLogiciels_Extension' -Force"
)

echo|set /p="C:\PontsLogiciels_Extension"|clip
echo [2/2] Extension prete dans : %LOCAL_EXT%
echo       (Le chemin "C:\PontsLogiciels_Extension" a ete copie dans votre presse-papier !)
echo.
echo Pour activer dans Chrome :
echo   1. Dans la page chrome://extensions qui s'ouvre :
echo   2. Activez "Mode developpeur" (en haut a droite)
echo   3. Cliquez sur "Charger l'extension non empaquetee"
echo   4. Collez (Ctrl+V) le chemin C:\PontsLogiciels_Extension et validez !
echo   (Astuce : Desactivez l'icone Tampermonkey pour eviter que les scripts ne tournent en double)
echo.
start chrome "chrome://extensions"
pause
