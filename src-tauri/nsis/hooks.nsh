!macro NSIS_HOOK_PREINSTALL
  ExecWait '"$SYSDIR\taskkill.exe" /F /IM "Pixel Weather Clock.exe"'
  ExecWait '"$SYSDIR\taskkill.exe" /F /IM "pixel-weather-clock.exe"'
  Sleep 350
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  ExecWait '"$SYSDIR\taskkill.exe" /F /IM "Pixel Weather Clock.exe"'
  ExecWait '"$SYSDIR\taskkill.exe" /F /IM "pixel-weather-clock.exe"'
  Sleep 350
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Pixel Weather Clock"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "pixel-weather-clock"
  RMDir /r "$APPDATA\dev.minimalclock.pixelweather"
  RMDir /r "$LOCALAPPDATA\dev.minimalclock.pixelweather"
!macroend
