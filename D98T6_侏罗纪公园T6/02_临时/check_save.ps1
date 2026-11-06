$ErrorActionPreference = 'Stop'
$outFile = "$env:TEMP\w3t\save_check.txt"
$lines = New-Object System.Collections.ArrayList

Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class WinApi {
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
    [DllImport("user32.dll")] public static extern bool EnumChildWindows(IntPtr hWnd, EnumWindowsProc lpEnumFunc, IntPtr lParam);
    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowTextW(IntPtr hWnd, StringBuilder s, int n);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassNameW(IntPtr hWnd, StringBuilder s, int n);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
}
"@

$target = Get-Process | Where-Object { $_.ProcessName -like '*worldedit*' } | Select-Object -First 1
if (-not $target) {
    [void]$lines.Add('NO_EDITOR')
} else {
    [void]$lines.Add("EDITOR pid=$($target.Id) title=$($target.MainWindowTitle)")
    $h = $target.MainWindowHandle
    [void][WinApi]::ShowWindow($h, 9)
    [void][WinApi]::SetForegroundWindow($h)
    Start-Sleep -Milliseconds 800
    $ws = New-Object -ComObject WScript.Shell
    [void]$ws.AppActivate($target.Id)
    Start-Sleep -Milliseconds 500
    [void]$ws.SendKeys('^s')
    Start-Sleep -Seconds 4

    $procId = [uint32]$target.Id
    $script:dialogs = New-Object System.Collections.ArrayList
    $cb = [WinApi+EnumWindowsProc]{
        param($hw, $lp)
        $p = [uint32]0
        [void][WinApi]::GetWindowThreadProcessId($hw, [ref]$p)
        if ($p -eq $procId -and [WinApi]::IsWindowVisible($hw)) {
            $sb = New-Object System.Text.StringBuilder 512
            [void][WinApi]::GetWindowTextW($hw, $sb, 512)
            $cls = New-Object System.Text.StringBuilder 256
            [void][WinApi]::GetClassNameW($hw, $cls, 256)
            [void]$script:dialogs.Add("$($hw)|$($cls.ToString())|$($sb.ToString())")
        }
        return $true
    }
    [void][WinApi]::EnumWindows($cb, [IntPtr]::Zero)
    foreach ($d in $script:dialogs) { [void]$lines.Add("WIN $d") }

    $cb2 = [WinApi+EnumWindowsProc]{
        param($hw, $lp)
        $sb = New-Object System.Text.StringBuilder 1024
        [void][WinApi]::GetWindowTextW($hw, $sb, 1024)
        $t = $sb.ToString()
        if ($t.Trim().Length -gt 0) {
            $cls = New-Object System.Text.StringBuilder 256
            [void][WinApi]::GetClassNameW($hw, $cls, 256)
            [void]$script:dialogs.Add("  CHILD [$($cls.ToString())] $t")
        }
        return $true
    }
    foreach ($d in @($script:dialogs | Where-Object { $_ -match '\|#32770\|' })) {
        $parts = $d.Split('|')
        $hDlg = [IntPtr][int64]$parts[0]
        [void][WinApi]::EnumChildWindows($hDlg, $cb2, [IntPtr]::Zero)
    }
}
Set-Content -Path $outFile -Value $lines -Encoding UTF8
