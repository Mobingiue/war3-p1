Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$sources = @(
    @{ Name = 'SaitamaTraining'; File = '37511f8c-5e85-469f-9434-bb0eee16e195.png' },
    @{ Name = 'Brand'; File = '60de1af2-014f-4b12-ad65-40ea4a62b1be.png' },
    @{ Name = 'GiantSlayer'; File = '132d0e39-e0b1-45ef-a0c6-555c47750874.png' }
)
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
foreach ($entry in $sources) {
    $sourceFile = Get-ChildItem -LiteralPath $projectRoot -Directory | ForEach-Object { Get-ChildItem -LiteralPath $_.FullName -File -Filter $entry.File } | Select-Object -First 1
    if ($null -eq $sourceFile) { throw ('Missing supplied icon: ' + $entry.File) }
    $source = [System.Drawing.Bitmap]::new($sourceFile.FullName)
    $canvas = [System.Drawing.Bitmap]::new(64, 64, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $graphics = [System.Drawing.Graphics]::FromImage($canvas)
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.Clear([System.Drawing.Color]::Black)
    $side = [Math]::Min($source.Width, $source.Height)
    $srcX = [int](($source.Width - $side) / 2)
    $srcY = [int](($source.Height - $side) / 2)
    $src = [System.Drawing.Rectangle]::new($srcX, $srcY, $side, $side)
    $dst = [System.Drawing.Rectangle]::new(4, 4, 56, 56)
    $graphics.DrawImage($source, $dst, $src, [System.Drawing.GraphicsUnit]::Pixel)
    $graphics.DrawRectangle([System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(190, 160, 80), 2), 2, 2, 59, 59)
    $graphics.Dispose()
    $source.Dispose()
    $canvas.Save((Join-Path $PSScriptRoot ('preview_' + $entry.Name + '.png')), [System.Drawing.Imaging.ImageFormat]::Png)
    Save-Tga $canvas (Join-Path $PSScriptRoot ('BTN' + $entry.Name + '.tga')) $false
    Save-Tga $canvas (Join-Path $PSScriptRoot ('DISBTN' + $entry.Name + '.tga')) $true
    $canvas.Dispose()
}
