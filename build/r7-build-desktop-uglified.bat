rem // R7 [
CD /D %~dp0

pushd ..
call npm install
call npm run build:desktop:map
popd

xcopy /s/e/k/c/y/q/i "..\deploy\web-apps" "../../Editors/editors/web-apps/"

pause
rem // R7 ]
