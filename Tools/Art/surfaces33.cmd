@echo off
setlocal
call "C:\Program Files\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvars64.bat" >nul
if errorlevel 1 exit /b 1
if not defined HW_ART6 set "HW_ART6=%~dp0..\..\..\..\tmp\HWArt6"
pushd "%HW_ART6%\Raw"
if errorlevel 1 exit /b 1
cl.exe /nologo /EHsc /O2 /fp:fast /std:c++17 /openmp /Fe:Coatings.exe "%~dp0surfaces33.cpp" /link gdi32.lib
if errorlevel 1 exit /b 1
Coatings.exe %*
set rc=%errorlevel%
popd
exit /b %rc%
