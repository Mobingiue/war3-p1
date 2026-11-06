$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class ShotApi3 {
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT r);
    [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; }
}
"@
$p = Get-Process | Where-Object { $_.ProcessName -like '*worldedit*' } | Select-Object -First 1
$h = $p.MainWindowHandle
[void][ShotApi3]::SetForegroundWindow($h)
Start-Sleep -Milliseconds 700
$ws = New-Object -ComObject WScript.Shell
[void]$ws.AppActivate($p.Id)
Start-Sleep -Milliseconds 500

# 点击“是(Y)”确认自动放置开始点
[void]$ws.SendKeys('y')
Start-Sleep -Seconds 4
$p.Refresh()
"after_yes_title=$($p.MainWindowTitle)"

# 再保存一次，检查是否还提示
[void]$ws.SendKeys('^s')
Start-Sleep -Milliseconds 1500

$r = New-Object ShotApi3+RECT
[void][ShotApi3]::GetWindowRect($h, [ref]$r)
$bmp = New-Object System.Drawing.Bitmap ($r.Right - $r.Left), ($r.Bottom - $r.Top)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.CopyFromScreen($r.Left, $r.Top, 0, 0, $bmp.Size)
$g.Dispose()
$out = "$env:TEMP\w3t\save_second.png"
$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
Start-Sleep -Seconds 2
$p.Refresh()
"final_title=$($p.MainWindowTitle)"
"shot=$out"
