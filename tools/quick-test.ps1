$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$python = Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe'
if (-not (Test-Path -LiteralPath $python)) { $python = (Get-Command python.exe).Source }
New-Item -ItemType Directory -Force -Path '.runtime' | Out-Null
& $python -c "import sys,importlib.util as u; sys.path.insert(0,'.runtime/lib'); sys.exit(int(not all(u.find_spec(m) for m in ['PIL','reportlab','waitress'])))"
if ($LASTEXITCODE -ne 0) {
    & $python -m pip install --disable-pip-version-check --no-cache-dir --target .runtime/lib --only-binary=:all: -r requirements.txt
    if ($LASTEXITCODE -ne 0) { throw 'Python dependency installation failed.' }
}
$client = '.runtime\cloudflared.exe'
if (-not (Test-Path -LiteralPath $client)) {
    & $python -c "import urllib.request; urllib.request.urlretrieve('https://github.com/cloudflare/cloudflared/releases/download/2026.12.2/cloudflared-windows-amd64.exe','.runtime/cloudflared.exe')"
    if ($LASTEXITCODE -ne 0) { throw 'Cloudflare download failed.' }
}
& $python -c "import hashlib,sys; sys.exit(int(hashlib.sha256(open('.runtime/cloudflared.exe','rb').read()).hexdigest().upper()!='6957105ACAF646BD45A85F651057BDE93738A7124DC41D6324F8ABFE530A7264'))"
if ($LASTEXITCODE -ne 0) {
    throw 'Unexpected client checksum. Check the release before proceeding.'
}
& $python -u studio/trial.py
exit $LASTEXITCODE
