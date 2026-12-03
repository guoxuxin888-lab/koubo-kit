# Windows built-in face detector (Windows.Media.FaceAnalysis). No model download, works offline.
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File winface.ps1 <list.txt>
#   list.txt: one image path per line (ASCII paths). Prints one JSON line per image:
#   {"file":"...","w":540,"h":960,"faces":[{"x":..,"y":..,"w":..,"h":..}]}
param([string]$ListFile)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.FaceAnalysis.FaceDetector, Windows.Media.FaceAnalysis, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.SoftwareBitmap, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.IRandomAccessStream, Windows.Storage.Streams, ContentType = WindowsRuntime]

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
  })[0]
function Await($op, $type) {
  $task = $asTaskGeneric.MakeGenericMethod($type).Invoke($null, @($op))
  $task.Wait(-1) | Out-Null
  $task.Result
}

if (-not [Windows.Media.FaceAnalysis.FaceDetector]::IsSupported) { Write-Output '{"error":"FaceDetector not supported"}'; exit 2 }
$detector = Await ([Windows.Media.FaceAnalysis.FaceDetector]::CreateAsync()) ([Windows.Media.FaceAnalysis.FaceDetector])
$listType = [System.Collections.Generic.IList[Windows.Media.FaceAnalysis.DetectedFace]]

foreach ($p in Get-Content -LiteralPath $ListFile -Encoding UTF8) {
  if (-not $p) { continue }
  $p = $p.Trim() -replace '/', '\'
  try {
    $file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($p)) ([Windows.Storage.StorageFile])
    $stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
    $decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
    $bmp = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
    $gray = [Windows.Graphics.Imaging.SoftwareBitmap]::Convert($bmp, [Windows.Graphics.Imaging.BitmapPixelFormat]::Gray8)
    $faces = Await ($detector.DetectFacesAsync($gray)) $listType
    $items = @()
    foreach ($f in $faces) { $b = $f.FaceBox; $items += ('{{"x":{0},"y":{1},"w":{2},"h":{3}}}' -f $b.X, $b.Y, $b.Width, $b.Height) }
    Write-Output ('{{"file":"{0}","w":{1},"h":{2},"faces":[{3}]}}' -f ($p -replace '\\', '/'), $bmp.PixelWidth, $bmp.PixelHeight, ($items -join ','))
    $stream.Dispose()
  } catch {
    Write-Output ('{{"file":"{0}","error":"{1}"}}' -f ($p -replace '\\', '/'), ($_.Exception.Message -replace '"', "'" -replace '\s+', ' '))
  }
}
