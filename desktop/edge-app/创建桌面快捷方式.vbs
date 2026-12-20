' 在桌面创建 "Youtube_AI" 快捷方式（隐藏窗口启动，无黑框）
Option Explicit
Dim fso, shell, baseDir, script, icon, desktop, lnkPath, lnk
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

baseDir = fso.GetParentFolderName(WScript.ScriptFullName)
script = fso.BuildPath(baseDir, "Youtube_AI.vbs")
icon = fso.BuildPath(baseDir, "app.ico")
desktop = shell.SpecialFolders("Desktop")
lnkPath = fso.BuildPath(desktop, "Youtube_AI.lnk")

If Not fso.FileExists(script) Then
    MsgBox "缺少启动器: " & script, 48, "失败"
    WScript.Quit 1
End If

Set lnk = shell.CreateShortcut(lnkPath)
lnk.TargetPath = shell.ExpandEnvironmentStrings("%WinDir%") & "\System32\wscript.exe"
lnk.Arguments = """" & script & """"
lnk.WorkingDirectory = baseDir
lnk.Description = "Youtube_AI 桌面客户端（Edge 应用模式，静默启动）"
If fso.FileExists(icon) Then lnk.IconLocation = icon & ",0"
lnk.Save

MsgBox "桌面快捷方式已创建：Youtube_AI" & vbCrLf & vbCrLf & "双击即可静默启动独立窗口客户端。", 64, "完成"
