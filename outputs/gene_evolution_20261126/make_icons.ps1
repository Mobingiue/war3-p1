Add-Type -AssemblyName System.Drawing
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$out = $PSScriptRoot
$icons = @(
    @{ Source = '49d4306a-0471-4334-9803-3680373904ff.png'; Name = 'GenePotion' },
    @{ Source = 'bc6d686b-83f7-47a0-ade9-9779cf0b3c74.png'; Name = 'GeneResearch' }
)
foreach ($icon in $icons) {
    $sourcePath = Get-ChildItem -Path $root -Directory | ForEach-Object { Join-Path $_.FullName $icon.Source } | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
    if (-not $sourcePath) { throw "Missing icon $($icon.Source)" }
    $source = [System.Drawing.Bitmap]::FromFile($sourcePath)
    try {
        $size = [Math]::Min($source.Width, $source.Height)
        $crop = New-Object System.Drawing.Rectangle([int](($source.Width - $size) / 2), [int](($source.Height - $size) / 2), $size, $size)
        $scaled = New-Object System.Drawing.Bitmap(64, 64)
        try {
            $graphics = [System.Drawing.Graphics]::FromImage($scaled)
            try {
                $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
                $graphics.DrawImage($source, (New-Object System.Drawing.Rectangle(0, 0, 64, 64)), $crop, [System.Drawing.GraphicsUnit]::Pixel)
            } finally { $graphics.Dispose() }
            foreach ($disabled in @($false, $true)) {
                $bytes = New-Object byte[] (18 + 64 * 64 * 4)
                $bytes[2] = 2
                $bytes[12] = 64
                $bytes[14] = 64
                $bytes[16] = 32
                $bytes[17] = 40
                for ($y = 0; $y -lt 64; $y++) {
                    for ($x = 0; $x -lt 64; $x++) {
                        $pixel = $scaled.GetPixel($x, $y)
                        $at = 18 + ($y * 64 + $x) * 4
                        $factor = if ($disabled) { 0.35 } else { 1.0 }
                        $bytes[$at] = [byte]([Math]::Floor($pixel.B * $factor))
                        $bytes[$at + 1] = [byte]([Math]::Floor($pixel.G * $factor))
                        $bytes[$at + 2] = [byte]([Math]::Floor($pixel.R * $factor))
                        $bytes[$at + 3] = [byte]255
                        if ($icon.Name -eq 'GenePotion') {
                            if ($x -eq 0 -or $x -eq 63 -or $y -eq 0 -or $y -eq 63) {
                                $edge = if ($disabled) { 90 } else { 245 }
                                $bytes[$at] = [byte]$edge
                                $bytes[$at + 1] = [byte]$edge
                                $bytes[$at + 2] = [byte]$edge
                            } elseif ($x -eq 1 -or $x -eq 62 -or $y -eq 1 -or $y -eq 62) {
                                $edge = if ($disabled) { 65 } else { 190 }
                                $bytes[$at] = [byte]$edge
                                $bytes[$at + 1] = [byte]$edge
                                $bytes[$at + 2] = [byte]$edge
                            }
                        }
                    }
                }
                $prefix = if ($disabled) { 'DISBTN' } else { 'BTN' }
                [System.IO.File]::WriteAllBytes((Join-Path $out "$prefix$($icon.Name).tga"), $bytes)
            }
        } finally { $scaled.Dispose() }
    } finally { $source.Dispose() }
}
