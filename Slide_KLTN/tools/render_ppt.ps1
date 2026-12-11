# Render every slide of a .pptx to JPEG through PowerPoint's own Save As JPEG
# (same method as building-powerpoint-decks/scripts/render_slides.py, without pywin32).
# Usage: powershell -File render_ppt.ps1 -File deck.pptx -Out renders\
param(
    [Parameter(Mandatory = $true)][string]$File,
    [Parameter(Mandatory = $true)][string]$Out
)
$ErrorActionPreference = 'Stop'
$File = (Resolve-Path $File).Path
New-Item -ItemType Directory -Force $Out | Out-Null
$Out = (Resolve-Path $Out).Path
Get-ChildItem $Out -Filter 's*.jpg' -ErrorAction SilentlyContinue | Remove-Item -Force
$temp = Join-Path $env:TEMP ("pptrender-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force $temp | Out-Null

$ppt = New-Object -ComObject PowerPoint.Application
$opened = $false
try {
    # ReadOnly = -1, Untitled = 0, WithWindow = 0
    $pres = $ppt.Presentations.Open($File, -1, 0, 0)
    $opened = $true
    $count = $pres.Slides.Count
    $pres.SaveCopyAs((Join-Path $temp 'saveas'), 17)   # ppSaveAsJPG -> folder of SlideN.JPG
    $pres.Close()
    $opened = $false
    for ($i = 1; $i -le $count; $i++) {
        $src = Get-ChildItem (Join-Path $temp 'saveas') | Where-Object { $_.Name -ieq "slide$i.jpg" } | Select-Object -First 1
        if (-not $src) { throw "slide $i missing from Save As JPEG output" }
        $dst = Join-Path $Out ('s{0:D3}.jpg' -f $i)
        Move-Item $src.FullName $dst -Force
        Write-Output $dst
    }
}
finally {
    if ($opened) { try { $pres.Close() } catch {} }
    if ($ppt.Presentations.Count -eq 0) { try { $ppt.Quit() } catch {} }
    [System.Runtime.InteropServices.Marshal]::ReleaseComObject($ppt) | Out-Null
    Remove-Item $temp -Recurse -Force -ErrorAction SilentlyContinue
}
