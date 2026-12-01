param([switch]$GpuDependencies)
$ErrorActionPreference='Stop'
$sourceDir=$PSScriptRoot
$runtimeDir=Join-Path $env:LOCALAPPDATA 'suifeng-runtime'
$venvDir=Join-Path $runtimeDir '.venv'
New-Item -ItemType Directory -Force -Path $runtimeDir | Out-Null
if(-not(Test-Path (Join-Path $venvDir 'Scripts/python.exe'))){ & uv venv --python 3.12 $venvDir; if($LASTEXITCODE){throw 'Python 3.12 environment creation failed'} }
$pythonExe=Join-Path $venvDir 'Scripts/python.exe'
& uv pip install --python $pythonExe -r (Join-Path $sourceDir 'requirements.txt')
if($LASTEXITCODE){throw 'Runtime installation failed'}
if($GpuDependencies){
  & uv pip install --python $pythonExe torch --index-url https://download.pytorch.org/whl/cu128
  if($LASTEXITCODE){throw 'CUDA PyTorch installation failed'}
  & uv pip install --python $pythonExe -r (Join-Path $sourceDir 'requirements-training.txt')
  if($LASTEXITCODE){throw 'Training dependencies installation failed'}
}
Write-Host "Runtime: $pythonExe"
Write-Host 'Model weights and training data are not downloaded by this script.'
