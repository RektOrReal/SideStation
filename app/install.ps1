# Installs Side Station for this Windows user: copies it, lets phones on the home network reach it, starts it now and at sign-in.
$ErrorActionPreference = 'Stop'
$src = $PSScriptRoot; $dest = Join-Path $env:LOCALAPPDATA 'SideStation'; $exe = Join-Path $dest 'SideStation.exe'
$reinstall = Test-Path (Join-Path $dest 'config.json')
# the small public zip has no SideStation.exe: use the Node already on this PC (checked before anything is touched)
$node = $null
if (-not (Test-Path (Join-Path $src 'SideStation.exe'))) {
  $node = (Get-Command node.exe -ErrorAction SilentlyContinue | Select-Object -First 1).Source
  if (-not $node -or [int]((& $node -p 'process.versions.node.split(".")[0]')) -lt 22) { Write-Warning 'This needs Node.js 22 or newer. The easy way: use SideStation.zip from github.com/RektOrReal/SideStation/releases, it has Node inside. Or install Node.js from nodejs.org and run this again.'; exit 1 }
}
Write-Host 'Installing Side Station...'
Get-Process SideStation -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $exe } | Stop-Process -Force
Start-Sleep -Milliseconds 600
New-Item -ItemType Directory -Force $dest | Out-Null
Get-ChildItem -LiteralPath $src | Where-Object { $_.Name -notin 'config.json', 'state.json' } | Copy-Item -Destination $dest -Recurse -Force
if ($node) { Copy-Item -LiteralPath $node -Destination $exe -Force }
Get-ChildItem -LiteralPath $dest -Recurse -File | Unblock-File

Write-Host 'Allowing phones on your home network to connect (Windows will ask for permission)...'
$fw = "netsh advfirewall firewall delete rule name=""Side Station"" >nul 2>&1 & netsh advfirewall firewall add rule name=""Side Station"" dir=in action=allow program=""$exe"" protocol=TCP localport=8080 remoteip=localsubnet"
try { Start-Process cmd.exe -ArgumentList '/c', $fw -Verb RunAs -Wait -WindowStyle Hidden }
catch { Write-Warning 'The permission prompt was declined, so the phone may not be able to connect. Run the installer again to retry.' }

# runs hidden (no console window), now and every time you sign in
$sh = New-Object -ComObject WScript.Shell
$lnk = $sh.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Startup')) 'SideStation.lnk'))
$lnk.TargetPath = "$env:WINDIR\System32\conhost.exe"; $lnk.Arguments = "--headless ""$exe"" agent.mjs"
$lnk.WorkingDirectory = $dest; $lnk.IconLocation = "$exe,0"; $lnk.Save()
Set-Content -LiteralPath (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Side Station Setup.url') -Value "[InternetShortcut]`r`nURL=http://localhost:8080/setup" -Encoding ASCII
Start-Process "$env:WINDIR\System32\conhost.exe" -ArgumentList "--headless ""$exe"" agent.mjs" -WorkingDirectory $dest

if ($reinstall) { Start-Sleep -Seconds 2; Start-Process 'http://localhost:8080/setup' } # a fresh install opens setup by itself
Write-Host ''
Write-Host 'Done. The Side Station setup page opens in your browser. You can reopen it any time from "Side Station Setup" on the desktop.'
