param(
    [Parameter(Mandatory = $false)]
    [string]$Email = ""
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($Email)) {
    $Email = Read-Host "Account email"
}
$Email = $Email.Trim().ToLowerInvariant()
if ($Email -notmatch '^[^\s@]+@[^\s@]+\.[^\s@]+$') {
    Write-Error "Invalid email address."
    exit 1
}

$sec = Read-Host -AsSecureString "Naya password (min 8 chars)"
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
try {
    $env:NEW_PW = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
}

try {
    $js = @'
const c = require('crypto');
const pw = process.env.NEW_PW || '';
if (pw.length < 8) { console.error('Password must be at least 8 characters.'); process.exit(1); }
const s = c.randomBytes(16);
const d = c.pbkdf2Sync(pw, s, 120000, 32, 'sha256');
process.stdout.write('pbkdf2$120000$' + s.toString('base64') + '$' + d.toString('base64'));
'@
    $hash = $js | node
    if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($hash)) {
        exit 1
    }
} finally {
    Remove-Item Env:NEW_PW -ErrorAction SilentlyContinue
}

$mongosh = "$env:LOCALAPPDATA\Programs\mongosh\mongosh.exe"
if (-not (Test-Path -LiteralPath $mongosh)) {
    $cmd = Get-Command mongosh -ErrorAction SilentlyContinue
    if (-not $cmd) {
        Write-Error "mongosh not found. Install mongosh or update the path in this script."
        exit 1
    }
    $mongosh = $cmd.Source
}

$safeEmail = $Email.Replace("'", "\'")
$mongoCmd = "const r = db.users.updateOne({ email: '$safeEmail' }, { `$set: { password: '$hash', role: 'ADMIN' } }); print('matched:', r.matchedCount, 'modified:', r.modifiedCount);"
$mongoCmd | & $mongosh 'mongodb://localhost:27017/amts_db' --quiet
Remove-Variable hash, js, sec, mongoCmd -ErrorAction SilentlyContinue

Write-Host "Done! Ab http://localhost:3000/login pe login karo."
