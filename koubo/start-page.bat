@echo off
rem Double-click to open the koubo card page (http://localhost:4790). Close this window to stop it.
cd /d %~dp0
start "" http://localhost:4790
node page.mjs
