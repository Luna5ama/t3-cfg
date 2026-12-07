#Requires -Version 7.5
<#
.SYNOPSIS
  Copy this machine's T3 Code settings into the repo, without local-only or private fields.
.DESCRIPTION
  Builds the export in a temp folder, scans it for paths, secrets and emails, and only then
  replaces ./userdata. Nothing is committed.
#>
param([string]$T3Home)
. (Join-Path $PSScriptRoot 'scripts/common.ps1')

$src = Get-T3UserData $T3Home
if (-not (Test-Path -LiteralPath $src)) { throw "T3 userdata not found: $src" }

$stage = Join-Path ([IO.Path]::GetTempPath()) ("t3cfg-export-" + [guid]::NewGuid())
try {
    foreach ($file in $MergedJsonFiles) {
        $data = Read-JsonFile (Join-Path $src $file)
        foreach ($key in $LocalOnlyKeys[$file]) { $data.Remove($key) }
        Write-JsonFile (Join-Path $stage $file) $data
    }
    foreach ($file in $CopiedFiles) {
        $p = Join-Path $src $file
        if (Test-Path -LiteralPath $p) { Copy-Item -LiteralPath $p (Join-Path $stage $file) }
    }
    $themes = Join-Path $src 'themes'
    if (Test-Path -LiteralPath $themes) { Copy-Item -LiteralPath $themes (Join-Path $stage 'themes') -Recurse }

    $leaks = @(Find-Leaks $stage)
    if ($leaks) {
        $leaks | Format-Table -AutoSize | Out-String | Write-Host
        throw "Export aborted: possible private data above. Add the key to `$LocalOnlyKeys in scripts/common.ps1."
    }

    if (Test-Path -LiteralPath $RepoUserData) { Remove-Item -LiteralPath $RepoUserData -Recurse -Force }
    Move-Item -LiteralPath $stage $RepoUserData
    Write-Host "Exported to $RepoUserData. Review with: git -C `"$RepoRoot`" diff"
}
finally {
    if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Recurse -Force }
}
