' Youtube_AI 桌面客户端（Edge 应用模式启动器）
' 原理：用系统自带 Edge 的 --app 模式打开应用，呈现为无地址栏的独立窗口。
' 完全不使用未签名的 exe，绕过 SmartScreen / 360 对 exe 的拦截。
Option Explicit

Dim fso, shell, baseDir, batPath, edgePath, iconPath
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

baseDir = fso.GetParentFolderName(WScript.ScriptFullName)
batPath = fso.BuildPath(baseDir, "start-backend-and-app.bat")

' Edge 路径（依次尝试常见位置）
Dim candidates(2)
candidates(0) = shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe")
candidates(1) = shell.ExpandEnvironmentStrings("%ProgramFiles%\Microsoft\Edge\Application\msedge.exe")
candidates(2) = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"

edgePath = ""
Dim i
For i = 0 To UBound(candidates)
    If fso.FileExists(candidates(i)) Then
        edgePath = candidates(i)
        Exit For
    End If
Next

If edgePath = "" Then
    MsgBox "未找到 Microsoft Edge 浏览器。请先安装 Edge 或把 msedge.exe 路径发给开发者。", 48, "Youtube_AI 启动失败"
    WScript.Quit 1
End If

If Not fso.FileExists(batPath) Then
    MsgBox "缺少启动脚本：" & vbCrLf & batPath, 48, "Youtube_AI 启动失败"
    WScript.Quit 1
End If

' 清掉可能干扰的环境变量（从某些父进程继承时会有）
shell.Environment("PROCESS")("ELECTRON_RUN_AS_NODE") = ""

' 运行 bat（窗口最小化执行，后端就绪后它会自己拉起 Edge 窗口）
' 参数 0 = 隐藏窗口；这样不会出现黑色 cmd 框
shell.Run """" & batPath & """ """ & edgePath & """", 0, False
