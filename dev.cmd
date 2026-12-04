@echo off
rem Jeju Gotgan helper: dev setup / dev start / dev start -LocalDb / dev status / dev stop / dev app
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0dev.ps1" %*
