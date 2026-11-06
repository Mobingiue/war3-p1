$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

Add-Type @"
using System;
using System.Runtime.InteropServices;
public class ShotApi {
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT r);
    [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; }
}
"@

$p = Get-Process | Where-Object { $_.ProcessName -like '*worldedit*' } | Select-Object -First 1
$h = $p.MainWindowHandle
[void][ShotApi]::ShowWindow($h, 9)
[void][ShotApi]::SetForegroundWindow($h)
Start-Sleep -Milliseconds 800

$ws = New-Object -ComObject WScript.Shell
[void]$ws.AppActivate($p.Id)
Start-Sleep -Milliseconds 600
[void]$ws.SendKeys('%s')
Start-Sleep -Milliseconds 700
[void]$ws.SendKeys('p')
Start-Sleep -Seconds 2

$r = New-Object ShotApi+RECT
[void][ShotApi]::GetWindowRect($h, [ref]$r)
$w = $r.Right - $r.Left
$hh = $r.Bottom - $r.Top
"rect=$($r.Left),$($r.Top) size=$w x $hh"
$bmp = New-Object System.Drawing.Bitmap $w, $hh
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.CopyFromScreen($r.Left, $r.Top, 0, 0, $bmp.Size)
$g.Dispose()
$out = "$env:TEMP\w3t\player_dialog.png"
$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
"shot=$out"
