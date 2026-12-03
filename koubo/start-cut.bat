@echo off
rem Drag a raw talking-head clip (MOV / MP4) onto this file.
rem It creates the film, slices + transcribes the clip, guesses a cut list, then opens the card page (http://localhost:4790).
rem The first card is the rough-cut card. Close this window to stop the page.
cd /d %~dp0
if "%~1"=="" (
  echo Drag a raw clip ^(MOV / MP4^) onto start-cut.bat.
  pause
  exit /b 1
)
node koubo.mjs start "%~1"
if errorlevel 1 (
  pause
  exit /b 1
)
start "" http://localhost:4790
node page.mjs
