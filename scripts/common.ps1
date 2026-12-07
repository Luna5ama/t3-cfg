#Requires -Version 7.5
# Shared definitions for export.ps1 and apply.ps1.
$ErrorActionPreference = 'Stop'

$RepoRoot = Split-Path $PSScriptRoot -Parent
$RepoUserData = Join-Path $RepoRoot 'userdata'

function Get-T3UserData([string]$T3Home) {
    if (-not $T3Home) { $T3Home = if ($env:T3CODE_HOME) { $env:T3CODE_HOME } else { Join-Path $HOME '.t3' } }
    Join-Path $T3Home 'userdata'
}

# Top-level keys that stay on each machine: local paths, secrets, device IDs, one-off flags.
$LocalOnlyKeys = @{
    'settings.json'        = @(
        'providerInstances', 'mcpServers', 'projectSettingsOverrides', 'cloudSpeechCredentials',
        'defaultThemeSetAt', 'providerDisplayNamesMigrated', 'deviceOnboardingCompleted', 'githubStarPromptDismissed'
    )
    'client-settings.json' = @(
        'voiceMicrophone', 'voiceMicrophones', 'onboardingCompletedAt', 'githubStarPromptDismissed',
        'browserProfiles', 'browserDefaultProfileId'
    )
}
$MergedJsonFiles = @($LocalOnlyKeys.Keys)
$CopiedFiles = @('keybindings.json')

# Anything matching these must never land in the public repo.
$LeakPatterns = [ordered]@{
    'Windows path'       = '[A-Za-z]:\\\\'
    'POSIX home path'    = '/(home|Users)/[^/"]+/'
    'masked secret'      = '•'
    'API key'            = '\b(sk|ghp|gho|github_pat|xox[abp])[-_][A-Za-z0-9]{8,}'
    'email address'      = '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}'
    'sensitive env flag' = '"sensitive"\s*:\s*true'
}

function Read-JsonFile([string]$Path) {
    if (-not (Test-Path -LiteralPath $Path)) { return [ordered]@{} }
    Get-Content -LiteralPath $Path -Raw | ConvertFrom-Json -AsHashtable -DateKind String
}

function Write-JsonFile([string]$Path, $Value) {
    $json = ($Value | ConvertTo-Json -Depth 100) -replace "`r`n", "`n"
    New-Item -ItemType Directory -Force (Split-Path $Path -Parent) | Out-Null
    [IO.File]::WriteAllText($Path, $json + "`n", [Text.UTF8Encoding]::new($false))
}

function Find-Leaks([string]$Dir) {
    Get-ChildItem -LiteralPath $Dir -Recurse -File -Include *.json, *.css, *.js, *.md | ForEach-Object {
        $text = Get-Content -LiteralPath $_.FullName -Raw
        foreach ($name in $LeakPatterns.Keys) {
            foreach ($m in [regex]::Matches($text, $LeakPatterns[$name])) {
                [pscustomobject]@{ File = $_.FullName.Substring($Dir.Length + 1); Kind = $name; Match = $m.Value }
            }
        }
    }
}
