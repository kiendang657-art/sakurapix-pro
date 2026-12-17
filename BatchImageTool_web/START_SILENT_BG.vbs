Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")
dir = fso.GetParentFolderName(WScript.ScriptFullName)

' 1) Tu dong bat MySQL XAMPP ngam neu chua chay
mysqlCmd = ""
If fso.FileExists("D:\xampp\mysql\bin\mysqld.exe") Then
    mysqlCmd = """D:\xampp\mysql\bin\mysqld.exe"" --defaults-file=""D:\xampp\mysql\bin\my.ini"" --standalone"
ElseIf fso.FileExists("C:\xampp\mysql\bin\mysqld.exe") Then
    mysqlCmd = """C:\xampp\mysql\bin\mysqld.exe"" --defaults-file=""C:\xampp\mysql\bin\my.ini"" --standalone"
End If

If mysqlCmd <> "" Then
    sh.Run "cmd /c tasklist /FI ""IMAGENAME eq mysqld.exe"" | find /I ""mysqld.exe"" >nul || start """" /B " & mysqlCmd, 0, False
    WScript.Sleep 1800
End If

' 2) Bat Node.js server chay ngam (khong hien cua so den)
sh.CurrentDirectory = dir
sh.Run "cmd /c netstat -ano | findstr "":3000 "" | findstr ""LISTENING"" >nul || node server.js", 0, False
WScript.Sleep 1200

' 3) Mo thang trinh duyet vao web
sh.Run "http://localhost:3000", 1, False
