Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = 'Stop'
function Save-Tga([System.Drawing.Bitmap]$bitmap, [string]$filePath, [bool]$disabled) {
    $data = New-Object byte[] (18 + 64 * 64 * 4)
    $data[2] = 2
    $data[12] = 64
    $data[14] = 64
    $data[16] = 32
    $data[17] = 40
    for ($y = 0; $y -lt 64; $y++) {
        for ($x = 0; $x -lt 64; $x++) {
            $color = $bitmap.GetPixel($x, $y)
            $r = [int]$color.R
            $g = [int]$color.G
            $b = [int]$color.B
            if ($disabled) {
                $gray = [int](($r * 0.30 + $g * 0.59 + $b * 0.11) * 0.35)
                $r = $gray; $g = $gray; $b = $gray
            }
            $offset = 18 + ($y * 64 + $x) * 4
            $data[$offset] = [byte]$b
            $data[$offset + 1] = [byte]$g
            $data[$offset + 2] = [byte]$r
            $data[$offset + 3] = 255
        }
    }
    [System.IO.File]::WriteAllBytes($filePath, $data)
}
foreach ($entry in @(@{Name='Grapple';File='GrappleSource.png'}, @{Name='Pillar';File='PillarSource.png'})) {
    $source = [System.Drawing.Bitmap]::new((Join-Path $PSScriptRoot $entry.File))
    $canvas = [System.Drawing.Bitmap]::new(64,64,[System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $graphics = [System.Drawing.Graphics]::FromImage($canvas)
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.Clear([System.Drawing.Color]::Black)
    $side = [Math]::Min($source.Width,$source.Height)
    $src = [System.Drawing.Rectangle]::new([int](($source.Width-$side)/2),[int](($source.Height-$side)/2),$side,$side)
    $dst = [System.Drawing.Rectangle]::new(0,0,64,64)
    $graphics.DrawImage($source,$dst,$src,[System.Drawing.GraphicsUnit]::Pixel)
    $graphics.Dispose()
    $source.Dispose()
    $canvas.Save((Join-Path $PSScriptRoot ('preview_'+$entry.Name+'.png')),[System.Drawing.Imaging.ImageFormat]::Png)
    Save-Tga $canvas (Join-Path $PSScriptRoot ('BTN'+$entry.Name+'.tga')) $false
    Save-Tga $canvas (Join-Path $PSScriptRoot ('DISBTN'+$entry.Name+'.tga')) $true
    $canvas.Dispose()
}
