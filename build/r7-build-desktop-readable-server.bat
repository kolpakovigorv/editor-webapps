rem // R7 [
CD /D %~dp0
call npm install -g grunt-cli
call npm install

pushd ..
call npm install
popd

call grunt --force --level=WHITESPACE_ONLY --formatting=PRETTY_PRINT --r7-readable
rem call grunt --level=ADVANCED --desktop=true

pause
rem // R7 ]
