#Requires -Version 7.5
<#
.SYNOPSIS
  Apply the repo's T3 Code settings to this machine.
.DESCRIPTION
  settings.json and client-settings.json: repo keys overwrite top-level keys, local-only keys
  (providers, MCP servers, microphones...) are kept. keybindings.json and themes/ are copied.
  The files it touches are backed up to <T3 home>/backup-t3cfg-<timestamp> first.
  Quit T3 Code (app and background service) before running, or it may write its own copy back.
#>
param([string]$T3Home, [switch]$Force)
. (Join-Path $PSScriptRoot 'scripts/common.ps1')

$dst = Get-T3UserData $T3Home
if (-not (Test-Path -LiteralPath $dst)) { throw "T3 userdata not found: $dst (open T3 Code once first)" }

if (-not $Force -and (Get-Process -Name 'T3 Code*' -ErrorAction SilentlyContinue)) {
    throw 'T3 Code is running. Quit it (and stop the service with `t3 service stop` if installed), or pass -Force.'
}

$backup = Join-Path (Split-Path $dst -Parent) ("backup-t3cfg-" + (Get-Date -Format 'yyyyMMdd-HHmmss'))
New-Item -ItemType Directory -Force $backup | Out-Null
foreach ($file in $MergedJsonFiles + $CopiedFiles) {
    $p = Join-Path $dst $file
    if (Test-Path -LiteralPath $p) { Copy-Item -LiteralPath $p $backup }
}
if (Test-Path -LiteralPath (Join-Path $dst 'themes')) { Copy-Item -LiteralPath (Join-Path $dst 'themes') $backup -Recurse }

foreach ($file in $MergedJsonFiles) {
    $repoFile = Join-Path $RepoUserData $file
    if (-not (Test-Path -LiteralPath $repoFile)) { continue }
    $local = Read-JsonFile (Join-Path $dst $file)
    $repo = Read-JsonFile $repoFile
    foreach ($key in $repo.Keys) {
        if ($LocalOnlyKeys[$file] -contains $key) { continue }
        $local[$key] = $repo[$key]
    }
    Write-JsonFile (Join-Path $dst $file) $local
}
foreach ($file in $CopiedFiles) {
    $p = Join-Path $RepoUserData $file
    if (Test-Path -LiteralPath $p) { Copy-Item -LiteralPath $p (Join-Path $dst $file) -Force }
}
$repoThemes = Join-Path $RepoUserData 'themes'
if (Test-Path -LiteralPath $repoThemes) {
    New-Item -ItemType Directory -Force (Join-Path $dst 'themes') | Out-Null
    Copy-Item -Path (Join-Path $repoThemes '*') -Destination (Join-Path $dst 'themes') -Recurse -Force
}

Write-Host "Applied to $dst (backup: $backup)"
