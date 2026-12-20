' 在桌面创建 "Youtube_AI" 快捷方式，指向 Edge 应用模式启动器
Option Explicit
Dim fso, shell, baseDir, launcher, icon, desktop, lnk
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

baseDir = fso.GetParentFolderName(WScript.ScriptFullName)
launcher = fso.BuildPath(baseDir, "launch.vbs")
icon = fso.BuildPath(baseDir, "app.ico")
desktop = shell.SpecialFolders("Desktop")
lnk = fso.BuildPath(desktop, "Youtube_AI.lnk")

If Not fso.FileExists(launcher) Then
    MsgBox "缺少启动器: " & launcher, 48, "失败"
    WScript.Quit 1
End If

Set lnk = shell.CreateShortcut(lnk)
lnk.TargetPath = launcher
lnk.WorkingDirectory = baseDir
lnk.Description = "Youtube_AI 桌面客户端（Edge 应用模式）"
If fso.FileExists(icon) Then lnk.IconLocation = icon & ",0"
lnk.Save

MsgBox "桌面快捷方式已创建：Youtube_AI" & vbCrLf & vbCrLf & "双击即可启动独立窗口客户端。", 64, "完成"
