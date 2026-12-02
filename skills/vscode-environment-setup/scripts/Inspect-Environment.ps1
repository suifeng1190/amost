# Read-only inventory; never installs tools or changes environment variables.
$ErrorActionPreference = 'Continue'
$checks = @(
 @{Name='VS Code'; Command='code'; Args=@('--version')},
 @{Name='Python launcher'; Command='py'; Args=@('--list-paths')},
 @{Name='Node.js'; Command='node'; Args=@('--version')},
 @{Name='Git'; Command='git'; Args=@('--version')},
 @{Name='.NET SDK'; Command='dotnet'; Args=@('--list-sdks')},
 @{Name='Java'; Command='java'; Args=@('-version')},
 @{Name='Go'; Command='go'; Args=@('version')},
 @{Name='Rust'; Command='rustc'; Args=@('--version')},
 @{Name='PHP'; Command='php'; Args=@('--version')},
 @{Name='GCC'; Command='gcc'; Args=@('--version')},
 @{Name='Clang'; Command='clang'; Args=@('--version')}
)
$results = foreach ($check in $checks) {
 $found = Get-Command $check.Command -ErrorAction SilentlyContinue | Select-Object -First 1
 if ($found) {
  $cmdArgs = $check.Args
  try { $value = (& $found.Source @cmdArgs 2>&1 | Select-Object -First 4 | Out-String).Trim(); $exitStatus = $LASTEXITCODE }
  catch { $value = $_.Exception.Message; $exitStatus = -1 }
  [pscustomobject]@{Name=$check.Name; Found=$true; Path=$found.Source; Version=$value; ExitCode=$exitStatus}
 } else { [pscustomobject]@{Name=$check.Name; Found=$false; Path=$null; Version=$null; ExitCode=$null} }
}
$results | ConvertTo-Json -Depth 4
