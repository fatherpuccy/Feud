Add-Type -AssemblyName System.Drawing

function New-RoundedPath {
  param(
    [float]$X,
    [float]$Y,
    [float]$W,
    [float]$H,
    [float]$R
  )
  $r = [Math]::Min($R, [Math]::Min($W, $H) / 2)
  $d = $r * 2
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $path.AddArc($X, $Y, $d, $d, 180, 90)
  $path.AddArc($X + $W - $d, $Y, $d, $d, 270, 90)
  $path.AddArc($X + $W - $d, $Y + $H - $d, $d, $d, 0, 90)
  $path.AddArc($X, $Y + $H - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

function Get-CoverSourceRect {
  param(
    [System.Drawing.Image]$Image,
    [float]$DestW,
    [float]$DestH,
    [float]$Zoom
  )
  $destRatio = $DestW / $DestH
  $srcRatio = $Image.Width / $Image.Height

  if ($srcRatio -gt $destRatio) {
    $srcH = $Image.Height
    $srcW = [Math]::Floor($srcH * $destRatio)
    $srcX = [Math]::Floor(($Image.Width - $srcW) / 2)
    $srcY = 0
  } else {
    $srcW = $Image.Width
    $srcH = [Math]::Floor($srcW / $destRatio)
    $srcX = 0
    $srcY = [Math]::Floor(($Image.Height - $srcH) / 2)
  }

  if ($Zoom -gt 1.0) {
    $zoomW = [Math]::Floor($srcW / $Zoom)
    $zoomH = [Math]::Floor($srcH / $Zoom)
    $srcX = [Math]::Floor($srcX + (($srcW - $zoomW) / 2))
    $srcY = [Math]::Floor($srcY + (($srcH - $zoomH) / 2))
    $srcW = $zoomW
    $srcH = $zoomH
  }

  return New-Object System.Drawing.Rectangle($srcX, $srcY, [int]$srcW, [int]$srcH)
}

function Draw-RoundedImageCard {
  param(
    [System.Drawing.Graphics]$Graphics,
    [string]$ImagePath,
    [float]$X,
    [float]$Y,
    [float]$CardWidth,
    [float]$CardHeight,
    [float]$Radius,
    [float]$Angle,
    [float]$Zoom,
    [bool]$Shadow = $true
  )

  $img = [System.Drawing.Image]::FromFile($ImagePath)
  try {
    $w = [single]$CardWidth
    $h = [single]$CardHeight
    $halfW = [single]($w / 2)
    $halfH = [single]($h / 2)
    $srcRect = Get-CoverSourceRect -Image $img -DestW $w -DestH $h -Zoom $Zoom

    $state = $Graphics.Save()
    $Graphics.TranslateTransform([single]($X + $halfW), [single]($Y + $halfH))
    if ([Math]::Abs($Angle) -gt 0.01) {
      $Graphics.RotateTransform($Angle)
    }

    if ($Shadow) {
      $shadowPath = New-RoundedPath -X ((-$halfW) + 4) -Y ((-$halfH) + 8) -W $w -H $h -R $Radius
      $shadowBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(55, 0, 0, 0))
      $Graphics.FillPath($shadowBrush, $shadowPath)
      $shadowBrush.Dispose()
      $shadowPath.Dispose()
    }

    $cardPath = New-RoundedPath -X (-$halfW) -Y (-$halfH) -W $w -H $h -R $Radius
    $Graphics.SetClip($cardPath)
    $destRect = [System.Drawing.RectangleF]::new(-$halfW, -$halfH, $w, $h)
    $Graphics.DrawImage(
      $img,
      $destRect,
      $srcRect,
      [System.Drawing.GraphicsUnit]::Pixel
    )
    $Graphics.ResetClip()
    $cardPath.Dispose()
    $Graphics.Restore($state)
  }
  finally {
    $img.Dispose()
  }
}

$root = Join-Path $PSScriptRoot "..\\public\\images"
$src = Join-Path $root "hero-ad-src"
$out = Join-Path $root "hero-marketplace-ad-unified-v4.png"

$w = 1600
$h = 960
$bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g.Clear([System.Drawing.Color]::Transparent)

# Product cloud base
$cloudBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(236, 255, 255, 255))
$g.FillEllipse($cloudBrush, 360, 0, 840, 220)
$g.FillEllipse($cloudBrush, 540, 0, 470, 170)
$cloudBrush.Dispose()

# Item cards - moved higher with more separation from people
Draw-RoundedImageCard -Graphics $g -ImagePath (Join-Path $src "item-smartphone.jpg") -X 420 -Y 130 -CardWidth 230 -CardHeight 140 -Radius 20 -Angle -8 -Zoom 1.02
Draw-RoundedImageCard -Graphics $g -ImagePath (Join-Path $src "item-laptop.jpg") -X 680 -Y 70 -CardWidth 315 -CardHeight 170 -Radius 22 -Angle 1 -Zoom 1.0
Draw-RoundedImageCard -Graphics $g -ImagePath (Join-Path $src "item-bike.jpg") -X 1020 -Y 85 -CardWidth 300 -CardHeight 165 -Radius 22 -Angle -3 -Zoom 1.0
Draw-RoundedImageCard -Graphics $g -ImagePath (Join-Path $src "item-sneakers.jpg") -X 850 -Y 165 -CardWidth 285 -CardHeight 155 -Radius 22 -Angle 6 -Zoom 1.0
Draw-RoundedImageCard -Graphics $g -ImagePath (Join-Path $src "item-headphones.jpg") -X 1220 -Y 145 -CardWidth 230 -CardHeight 130 -Radius 20 -Angle 4 -Zoom 1.0

# People cards
Draw-RoundedImageCard -Graphics $g -ImagePath (Join-Path $src "person1.jpg") -X 150 -Y 455 -CardWidth 360 -CardHeight 470 -Radius 34 -Angle -1 -Zoom 1.02
Draw-RoundedImageCard -Graphics $g -ImagePath (Join-Path $src "person2.jpg") -X 545 -Y 325 -CardWidth 430 -CardHeight 600 -Radius 34 -Angle 0 -Zoom 1.0
Draw-RoundedImageCard -Graphics $g -ImagePath (Join-Path $src "person3.jpg") -X 985 -Y 415 -CardWidth 390 -CardHeight 500 -Radius 34 -Angle 1.5 -Zoom 1.02

$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose()
$bmp.Dispose()
Write-Output "Generated: $out"
