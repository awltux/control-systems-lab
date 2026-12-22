#requires -Version 5.1
<#
.SYNOPSIS
Start a read-only DSH web session for the learner workspace.

.DESCRIPTION
Runs a dedicated DSH Web profile named "mentor" from this repository with the
read-only overlay:
  - file effects are restricted to read-only;
  - approval prompts are disabled, so a write attempt is denied rather than escalated;
  - only the read-only permission preset is offered.

The profile is created from DSH's clean web template on first use. It does not
load the author's local Blender or other authoring plugins, and the normal
authoring profile is not changed. The default port is 3088 so this session can
run alongside an authoring DSH web session on 3080.

.PARAMETER Port
Port for the learner-facing web UI. Default: 3088.

.PARAMETER DryRun
Print the command without starting DSH.

.EXAMPLE
.\start-mentor.ps1

.EXAMPLE
.\start-mentor.ps1 -Port 3090

.EXAMPLE
.\start-mentor.ps1 -DryRun
#>
[CmdletBinding()]
param(
    [ValidateRange(1, 65535)]
    [int]$Port = 3088,

    [switch]$DryRun
)

$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $MyInvocation.MyCommand.Path
$patch = Join-Path $repo "mentor-readonly.patch.yml"

if (-not (Test-Path -LiteralPath $patch)) {
    throw "Read-only overlay not found: $patch"
}

if (-not (Get-Command dsh -ErrorAction SilentlyContinue)) {
    throw "The dsh command was not found on PATH. Install and authenticate DeepSeek Harness first."
}

$dshHome = if ([string]::IsNullOrWhiteSpace($env:DSH_HOME)) {
    Join-Path $HOME ".dsh"
} else {
    $env:DSH_HOME
}
$mentorProfile = Join-Path $dshHome "profiles\mentor"

if (-not (Test-Path -LiteralPath $mentorProfile)) {
    if ($DryRun) {
        Write-Host "The mentor profile does not exist yet; a real run will create it from the shipped web template."
    } else {
        Write-Host "Creating the clean reader profile 'mentor' from the shipped web template..."
        & dsh --profile mentor --from-default-profile web --dump-config | Out-Null
        if ($LASTEXITCODE -ne 0) {
            throw "Could not create the mentor profile. Run 'dsh --profile mentor --from-default-profile web --dump-config' manually and check the error."
        }
    }
}

$env:DSH_PERMISSION_MODE = "read-only"
Set-Location -LiteralPath $repo

$arguments = @(
    "--profile", "mentor",
    "--patch", $patch,
    "--host", "127.0.0.1",
    "--port", "$Port"
)

if ($DryRun) {
    Write-Output ("dsh " + ($arguments -join " "))
    exit 0
}

Write-Host "Starting a read-only DSH mentor session from:"
Write-Host "  $repo"
Write-Host "Open the app in your browser and use the workspace README and AGENTS.md."
& dsh @arguments
