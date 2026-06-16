# Regenerate PWA / favicon icons from the `initials` value in src/config/branding.ts
#
# Usage (from anywhere):
#   powershell -ExecutionPolicy Bypass -File scripts/generate-icons.ps1
#
# Produces:
#   public/favicon-16x16.png
#   public/favicon-32x32.png
#   public/apple-touch-icon.png
#   public/icon-192.png
#   public/icon-512.png
#   public/favicon.ico   (32x32 PNG wrapped in an ICO container)
#   icon-source.png      (512x512, at repo root)

Add-Type -AssemblyName System.Drawing

# Resolve repo root from the script location so this works from any cwd.
$root = Split-Path -Parent $PSScriptRoot

$brandingPath = Join-Path $root "src\config\branding.ts"
$initials = "BR"
if (Test-Path $brandingPath) {
    $brandingText = Get-Content -Path $brandingPath -Raw
    $match = [regex]::Match($brandingText, 'initials:\s*"([^"]+)"')
    if ($match.Success) {
        $initials = $match.Groups[1].Value
    } else {
        Write-Warning "Could not extract `initials` from $brandingPath. Falling back to 'BR'."
    }
} else {
    Write-Warning "Branding file not found at $brandingPath. Falling back to 'BR'."
}

$publicDir = Join-Path $root "public"
if (-not (Test-Path $publicDir)) {
    New-Item -ItemType Directory -Path $publicDir | Out-Null
}

# Draws the initials centered in white bold sans-serif on a #0a0a0c square.
function New-IconPng {
    param(
        [int]$Size,
        [string]$OutputPath,
        [string]$Text
    )

    $bitmap = New-Object System.Drawing.Bitmap($Size, $Size)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

    $bg = [System.Drawing.ColorTranslator]::FromHtml("#0a0a0c")
    $graphics.Clear($bg)

    $fontSize = [single]($Size * 0.42)
    $font = New-Object System.Drawing.Font("Arial", $fontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $brush = [System.Drawing.Brushes]::White

    $format = New-Object System.Drawing.StringFormat
    $format.Alignment = [System.Drawing.StringAlignment]::Center
    $format.LineAlignment = [System.Drawing.StringAlignment]::Center

    $rect = New-Object System.Drawing.RectangleF(0, 0, $Size, $Size)
    $graphics.DrawString($Text, $font, $brush, $rect, $format)

    $bitmap.Save($OutputPath, [System.Drawing.Imaging.ImageFormat]::Png)

    $font.Dispose()
    $format.Dispose()
    $graphics.Dispose()
    $bitmap.Dispose()
}

$pngTargets = @(
    @{ Size = 16;  Path = (Join-Path $publicDir "favicon-16x16.png") },
    @{ Size = 32;  Path = (Join-Path $publicDir "favicon-32x32.png") },
    @{ Size = 180; Path = (Join-Path $publicDir "apple-touch-icon.png") },
    @{ Size = 192; Path = (Join-Path $publicDir "icon-192.png") },
    @{ Size = 512; Path = (Join-Path $publicDir "icon-512.png") },
    @{ Size = 512; Path = (Join-Path $root "icon-source.png") }
)

foreach ($target in $pngTargets) {
    New-IconPng -Size $target.Size -OutputPath $target.Path -Text $initials
}

# Wrap the 32x32 PNG inside a single-image ICO container.
function New-IconIco {
    param(
        [string]$SourcePng32,
        [string]$OutputPath
    )

    $pngBytes = [System.IO.File]::ReadAllBytes($SourcePng32)
    $pngSize = $pngBytes.Length

    # ICONDIR (6 bytes): reserved (0), type (1 = icon), count (1)
    # ICONDIRENTRY (16 bytes): width, height (0 = 256 or actual), colorCount, reserved,
    #   planes, bitCount, bytesInRes (4), imageOffset (4)
    $stream = New-Object System.IO.MemoryStream
    $writer = New-Object System.IO.BinaryWriter($stream)

    # ICONDIR
    $writer.Write([UInt16]0)       # reserved
    $writer.Write([UInt16]1)       # type: icon
    $writer.Write([UInt16]1)       # count

    # ICONDIRENTRY
    $writer.Write([Byte]32)        # width
    $writer.Write([Byte]32)        # height
    $writer.Write([Byte]0)         # color palette
    $writer.Write([Byte]0)         # reserved
    $writer.Write([UInt16]1)       # color planes
    $writer.Write([UInt16]32)      # bits per pixel
    $writer.Write([UInt32]$pngSize)
    $writer.Write([UInt32]22)      # offset to image data (6 + 16)

    # Image data
    $writer.Write($pngBytes)
    $writer.Flush()

    [System.IO.File]::WriteAllBytes($OutputPath, $stream.ToArray())

    $writer.Dispose()
    $stream.Dispose()
}

$icoSource = Join-Path $publicDir "favicon-32x32.png"
$icoTarget = Join-Path $publicDir "favicon.ico"
New-IconIco -SourcePng32 $icoSource -OutputPath $icoTarget

Write-Host "Generated 7 icon files with initials: $initials"
