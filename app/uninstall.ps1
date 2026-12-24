# Removes Side Station: stops it, removes its shortcuts, firewall rule and folder (paired phones and settings go with it).
$dest = Join-Path $env:LOCALAPPDATA 'SideStation'
Get-Process SideStation -ErrorAction SilentlyContinue | Where-Object { $_.Path -like "$dest\*" } | Stop-Process -Force
Remove-Item (Join-Path ([Environment]::GetFolderPath('Startup')) 'SideStation.lnk'), (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Side Station Setup.url') -ErrorAction SilentlyContinue
try { Start-Process cmd.exe -ArgumentList '/c', 'netsh advfirewall firewall delete rule name="Side Station"' -Verb RunAs -Wait -WindowStyle Hidden } catch {}
Set-Location $env:TEMP; Start-Sleep -Milliseconds 600
Remove-Item -LiteralPath $dest -Recurse -Force
Write-Host 'Side Station was removed.'
