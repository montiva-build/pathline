Unicode true
!include "MUI2.nsh"
!define APPNAME "Pathline"
!define APPVER "1.0.0"
!define PUBLISHER "Pathline"

Name "${APPNAME}"
OutFile "../dist/Pathline-Setup-1.0.0.exe"
InstallDir "$LOCALAPPDATA/Programs/Pathline"
InstallDirRegKey HKCU "Software/Pathline" "InstallDir"
RequestExecutionLevel user
SetCompressor zlib
ShowInstDetails show
ShowUninstDetails show

!define MUI_ICON "../build/icon.ico"
!define MUI_UNICON "../build/icon.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR/Pathline.exe"
!define MUI_FINISHPAGE_RUN_TEXT "تشغيل Pathline"
!define MUI_FINISHPAGE_LINK "تخطيط المحتوى"
!define MUI_FINISHPAGE_LINK_LOCATION "$INSTDIR"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "Arabic"
!insertmacro MUI_LANGUAGE "English"

Section "Pathline" SecMain
  SetOutPath "$INSTDIR"
  File /r "../dist/win-unpacked/*.*"
  CreateShortcut "$DESKTOP/Pathline.lnk" "$INSTDIR/Pathline.exe" "" "$INSTDIR/Pathline.exe" 0
  CreateDirectory "$SMPROGRAMS/Pathline"
  CreateShortcut "$SMPROGRAMS/Pathline/Pathline.lnk" "$INSTDIR/Pathline.exe" "" "$INSTDIR/Pathline.exe" 0
  CreateShortcut "$SMPROGRAMS/Pathline/إلغاء التثبيت.lnk" "$INSTDIR/Uninstall.exe"
  WriteUninstaller "$INSTDIR/Uninstall.exe"
  WriteRegStr HKCU "Software/Pathline" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "Software/Microsoft/Windows/CurrentVersion/Uninstall/Pathline" "DisplayName" "${APPNAME}"
  WriteRegStr HKCU "Software/Microsoft/Windows/CurrentVersion/Uninstall/Pathline" "DisplayVersion" "${APPVER}"
  WriteRegStr HKCU "Software/Microsoft/Windows/CurrentVersion/Uninstall/Pathline" "Publisher" "${PUBLISHER}"
  WriteRegStr HKCU "Software/Microsoft/Windows/CurrentVersion/Uninstall/Pathline" "DisplayIcon" "$INSTDIR/Pathline.exe"
  WriteRegStr HKCU "Software/Microsoft/Windows/CurrentVersion/Uninstall/Pathline" "UninstallString" "$INSTDIR/Uninstall.exe"
  WriteRegDWORD HKCU "Software/Microsoft/Windows/CurrentVersion/Uninstall/Pathline" "NoModify" 1
  WriteRegDWORD HKCU "Software/Microsoft/Windows/CurrentVersion/Uninstall/Pathline" "NoRepair" 1
  WriteRegDWORD HKCU "Software/Microsoft/Windows/CurrentVersion/Uninstall/Pathline" "EstimatedSize" 360000
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP/Pathline.lnk"
  RMDir /r "$SMPROGRAMS/Pathline"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "Software/Microsoft/Windows/CurrentVersion/Uninstall/Pathline"
  DeleteRegKey HKCU "Software/Pathline"
SectionEnd
