param([string]$Address)
$ErrorActionPreference = "Stop"
Push-Location $PSScriptRoot
try {
    if (!$Address) {
        $Address = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.HardwareInterface } |
            ForEach-Object { $_.IPv4Address.IPAddress } | Select-Object -First 1
    }
    if (!$Address) { throw "Specify the PC Wi-Fi IPv4 address with -Address" }
    dotnet publish Game -c Release -o dist
    if ($LASTEXITCODE) { throw "Game build failed" }
    dotnet build Preview
    if ($LASTEXITCODE) { throw "Preview build failed" }
    dotnet Preview/bin/Debug/net10.0/Preview.dll $Address
} finally { Pop-Location }
