$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class ShotApi2 {
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT r);
    [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; }
}
"@
$p = Get-Process | Where-Object { $_.ProcessName -like '*worldedit*' } | Select-Object -First 1
$h = $p.MainWindowHandle
[void][ShotApi2]::ShowWindow($h, 9)
[void][ShotApi2]::SetForegroundWindow($h)
Start-Sleep -Milliseconds 900
$ws = New-Object -ComObject WScript.Shell
[void]$ws.AppActivate($p.Id)
Start-Sleep -Milliseconds 800
[void]$ws.SendKeys('^s')
Start-Sleep -Milliseconds 1200

$r = New-Object ShotApi2+RECT
[void][ShotApi2]::GetWindowRect($h, [ref]$r)
$bmp = New-Object System.Drawing.Bitmap ($r.Right - $r.Left), ($r.Bottom - $r.Top)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.CopyFromScreen($r.Left, $r.Top, 0, 0, $bmp.Size)
$g.Dispose()
$out = "$env:TEMP\w3t\save_prompt.png"
$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
$p.Refresh()
"title=$($p.MainWindowTitle)"
"shot=$out"
