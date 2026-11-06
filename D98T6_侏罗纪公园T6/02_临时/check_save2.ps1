$ErrorActionPreference = 'Stop'
$outFile = "$env:TEMP\w3t\save_check2.txt"
$lines = New-Object System.Collections.ArrayList

Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class WinApi2 {
    [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
    [DllImport("user32.dll")] public static extern bool EnumChildWindows(IntPtr hWnd, EnumWindowsProc lpEnumFunc, IntPtr lParam);
    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowTextW(IntPtr hWnd, StringBuilder s, int n);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassNameW(IntPtr hWnd, StringBuilder s, int n);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
    [DllImport("user32.dll")] public static extern bool PostMessageW(IntPtr hWnd, uint msg, IntPtr wParam, IntPtr lParam);
    [DllImport("user32.dll")] public static extern IntPtr SendMessageW(IntPtr hWnd, uint msg, IntPtr wParam, IntPtr lParam);
}
"@

$target = Get-Process | Where-Object { $_.ProcessName -like '*worldedit*' } | Select-Object -First 1
if (-not $target) {
    [void]$lines.Add('NO_EDITOR')
} else {
    [void]$lines.Add("EDITOR pid=$($target.Id)")
    $procId = [uint32]$target.Id
    $script:wins = New-Object System.Collections.ArrayList
    $cb = [WinApi2+EnumWindowsProc]{
        param($hw, $lp)
        $p = [uint32]0
        [void][WinApi2]::GetWindowThreadProcessId($hw, [ref]$p)
        if ($p -eq $procId) {
            $sb = New-Object System.Text.StringBuilder 512
            [void][WinApi2]::GetWindowTextW($hw, $sb, 512)
            $cls = New-Object System.Text.StringBuilder 256
            [void][WinApi2]::GetClassNameW($hw, $cls, 256)
            [void]$script:wins.Add("$($hw)|$($cls.ToString())|$($sb.ToString())")
        }
        return $true
    }
    [void][WinApi2]::EnumWindows($cb, [IntPtr]::Zero)
    foreach ($w in $script:wins) { [void]$lines.Add("TOP $w") }

    $main = $script:wins | Where-Object { $_ -match '\|Warcraft III\|' } | Select-Object -First 1
    if (-not $main) {
        [void]$lines.Add('NO_MAIN')
    } else {
        $h = [IntPtr][int64]($main.Split('|')[0])
        [void]$lines.Add("posting WM_COMMAND ID_FILE_SAVE to $h")
        [void][WinApi2]::PostMessageW($h, 0x111, [IntPtr]0xE100, [IntPtr]::Zero)
        Start-Sleep -Seconds 4

        $script:wins2 = New-Object System.Collections.ArrayList
        [void][WinApi2]::EnumWindows($cb, [IntPtr]::Zero)
        foreach ($w in $script:wins2) { [void]$lines.Add("AFTER $w") }

        $script:childTexts = New-Object System.Collections.ArrayList
        $cb2 = [WinApi2+EnumWindowsProc]{
            param($hw, $lp)
            $sb = New-Object System.Text.StringBuilder 2048
            [void][WinApi2]::GetWindowTextW($hw, $sb, 2048)
            $t = $sb.ToString().Trim()
            if ($t.Length -gt 0) {
                $cls = New-Object System.Text.StringBuilder 256
                [void][WinApi2]::GetClassNameW($hw, $cls, 256)
                [void]$script:childTexts.Add("[$($cls.ToString())] $t")
            }
            return $true
        }
        foreach ($w in $script:wins2) {
            if ($w -match '\|#32770\|') {
                $parts = $w.Split('|')
                $hDlg = [IntPtr][int64]$parts[0]
                [void][WinApi2]::EnumChildWindows($hDlg, $cb2, [IntPtr]::Zero)
            }
        }
        foreach ($c in $script:childTexts) { [void]$lines.Add("CHILD $c") }
    }
}
Set-Content -Path $outFile -Value $lines -Encoding UTF8
