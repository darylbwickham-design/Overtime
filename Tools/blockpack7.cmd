@echo off
setlocal
call "C:\Program Files\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvars64.bat" >nul
if errorlevel 1 exit /b 1
set "b=D:\UECSS87\Engine\Source\ThirdParty\BLAKE3\1.3.1"
pushd "%~dp0..\..\..\tmp\HWLogs"
cl.exe /nologo /std:c++17 /O2 /MD /LD /EHsc /I"%b%\c" /Fe:blockpack7.dll "%~dp0blockpack7.cpp" /link "%b%\lib\Win64\Release\BLAKE3.lib"
set rc=%errorlevel%
popd
exit /b %rc%
