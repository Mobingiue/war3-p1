param([Parameter(Mandatory=$true)][string]$Directory)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
foreach ($jpeg in Get-ChildItem -LiteralPath $Directory -Filter '*.icon.jpg') {
    $bitmap = [Drawing.Bitmap]::new($jpeg.FullName)
    try {
        if ($bitmap.Width -ne 64 -or $bitmap.Height -ne 64) {
            throw "Unexpected icon size for $($jpeg.Name)"
        }
        $pixels = [byte[]]::new(64 * 64)
        for ($y = 0; $y -lt 64; $y++) {
            for ($x = 0; $x -lt 64; $x++) {
                $pixel = $bitmap.GetPixel($x, $y)
                $pixels[$y * 64 + $x] = (($pixel.R -band 0xE0) -bor
                    (($pixel.G -band 0xE0) -shr 3) -bor ($pixel.B -shr 6))
            }
        }
        [IO.File]::WriteAllBytes([IO.Path]::ChangeExtension($jpeg.FullName, '.pixels'), $pixels)
    } finally {
        $bitmap.Dispose()
    }
}
