' 在桌面创建 "Youtube_AI" 快捷方式（直接指向 Edge 应用模式 + 启动画面页）
Option Explicit
Dim fso, shell, baseDir, splash, icon, desktop, lnkPath, lnk, edge
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

baseDir = fso.GetParentFolderName(WScript.ScriptFullName)
splash = fso.BuildPath(baseDir, "splash.html")
icon = fso.BuildPath(baseDir, "app.ico")
desktop = shell.SpecialFolders("Desktop")
lnkPath = fso.BuildPath(desktop, "Youtube_AI.lnk")

edge = shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe")
If Not fso.FileExists(edge) Then edge = shell.ExpandEnvironmentStrings("%ProgramFiles%\Microsoft\Edge\Application\msedge.exe")
If Not fso.FileExists(edge) Then
    MsgBox "未找到 Microsoft Edge: " & edge, 48, "失败"
    WScript.Quit 1
End If
If Not fso.FileExists(splash) Then
    MsgBox "缺少启动画面页: " & splash, 48, "失败"
    WScript.Quit 1
End If

Set lnk = shell.CreateShortcut(lnkPath)
lnk.TargetPath = edge
lnk.Arguments = "--app=""file:///" & Replace(splash, "\", "/") & """" & _
  " --user-data-dir=""" & fso.BuildPath(baseDir, "_browserdata") & """" & _
  " --window-size=1440,900 --window-position=80,60" & _
  " --no-first-run --no-default-browser-check --disable-features=Translate"
lnk.WorkingDirectory = baseDir
lnk.IconLocation = icon & ",0"
lnk.Description = "Youtube_AI 桌面客户端（Edge 应用模式）"
lnk.Save

MsgBox "桌面快捷方式已创建：Youtube_AI" & vbCrLf & vbCrLf & "双击即可打开独立窗口客户端。", 64, "完成"
