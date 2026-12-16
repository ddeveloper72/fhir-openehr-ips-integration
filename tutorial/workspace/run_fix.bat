@echo off
echo Running bundle fix script...
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "& { $ProgressPreference = 'SilentlyContinue'; C:\Users\Duncan\VS_Code_Projects\converge-and-collaborate-dublin-hackaton\tutorial\workspace\fix_original_bundles.ps1 }"
pause
