' Youtube_AI desktop client - hidden launcher (Edge app mode)
' No console window is shown at any point.
' Steps: check backend -> start backend hidden if needed -> open Edge --app window.
Option Explicit

Dim fso, sh, baseDir, rootDir, edge, url, userData, logFile, jar, runBat, redisScript
Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")

baseDir = fso.GetParentFolderName(WScript.ScriptFullName)
rootDir = fso.GetAbsolutePathName(fso.BuildPath(baseDir, "..\.."))
url = "http://127.0.0.1:8080/index.html"
userData = fso.BuildPath(baseDir, "_browserdata")
logFile = fso.BuildPath(baseDir, "launch.log")
jar = fso.BuildPath(rootDir, "backend\target\Youtube-0.0.1-SNAPSHOT.jar")
runBat = fso.BuildPath(baseDir, "run-backend.bat")
redisScript = fso.BuildPath(baseDir, "start-redis.ps1")

' --- 0. 先确保 E 盘本地 Redis 已运行（幂等、无黑框） ---
If fso.FileExists(redisScript) Then
    LogLine "Ensuring Redis is running"
    sh.Run """powershell.exe"" -NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File """ & redisScript & """", 0, True
End If

' --- 1. locate Microsoft Edge ---
edge = ""
Dim cands, i
cands = Array( _
    sh.ExpandEnvironmentStrings("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"), _
    sh.ExpandEnvironmentStrings("%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"))
For i = 0 To UBound(cands)
    If fso.FileExists(cands(i)) Then
        edge = cands(i)
        Exit For
    End If
Next
If edge = "" Then
    LogLine "ERROR: Microsoft Edge not found"
    QuitWithError "Microsoft Edge not found."
End If

' --- 2. make sure backend is up ---
If Not IsBackendUp(url) Then
    If Not fso.FileExists(jar) Then
        LogLine "ERROR: backend jar not found: " & jar
        QuitWithError "Backend jar not found."
    End If
    If Not fso.FileExists(runBat) Then
        LogLine "ERROR: run-backend.bat not found: " & runBat
        QuitWithError "run-backend.bat not found."
    End If
    LogLine "Backend not running, starting hidden"
    sh.CurrentDirectory = rootDir
    sh.Run """" & runBat & """", 0, False
    Dim tries
    tries = 0
    Do While tries < 45
        WScript.Sleep 1000
        tries = tries + 1
        If IsBackendUp(url) Then Exit Do
    Loop
    If Not IsBackendUp(url) Then
        LogLine "ERROR: backend not ready after 45s (see backend.log)"
        QuitWithError "Backend did not start in time. See backend.log."
    End If
End If
LogLine "Backend ready"

' --- 3. open Edge as an app window ---
sh.Run """" & edge & """ --app=""" & url & """" & _
       " --user-data-dir=""" & userData & """" & _
       " --window-size=1440,900 --window-position=80,60" & _
       " --no-first-run --no-default-browser-check" & _
       " --disable-features=Translate", 1, False
LogLine "Edge app launched"

' ---------------- helpers ----------------
Function IsBackendUp(u)
    Dim x, ok
    ok = False
    On Error Resume Next
    Set x = CreateObject("MSXML2.ServerXMLHTTP.6.0")
    x.setProxy 1
    x.setTimeouts 500, 500, 800, 800
    x.open "GET", u, False
    Err.Clear
    x.send
    If Err.Number = 0 Then
        If x.status = 200 Then ok = True
    End If
    On Error GoTo 0
    IsBackendUp = ok
End Function

Sub LogLine(msg)
    Dim f
    On Error Resume Next
    Set f = fso.OpenTextFile(logFile, 8, True)
    f.WriteLine Now & "  " & msg
    f.Close
    On Error GoTo 0
End Sub

Sub QuitWithError(msg)
    On Error Resume Next
    sh.Popup msg & vbCrLf & vbCrLf & "Log: " & logFile, 8, "Youtube_AI", 0
    WScript.Quit 1
End Sub
