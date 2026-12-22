#requires -Version 5.1
<#
.SYNOPSIS
Start a read-only DSH web session for the learner workspace.

.DESCRIPTION
Runs the web profile from this repository with the read-only overlay:
  - file effects are restricted to read-only;
  - approval prompts are disabled, so a write attempt is denied rather than escalated;
  - only the read-only permission preset is offered.

The normal authoring profile is not changed. The default port is 3088 so this
session can run alongside an authoring DSH web session on 3080.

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

$env:DSH_PERMISSION_MODE = "read-only"
Set-Location -LiteralPath $repo

$arguments = @(
    "--profile", "web",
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
