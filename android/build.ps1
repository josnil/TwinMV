param(
 [Parameter(Mandatory)][string]$BuildDir,
 [string]$Sdk=$env:ANDROID_HOME,
 [string]$BuildTools='35.0.0',
 [string]$Platform='android-35'
)
$ErrorActionPreference='Stop'
$BuildDir=(Resolve-Path -LiteralPath $BuildDir).Path
$Sdk=(Resolve-Path -LiteralPath $Sdk).Path
Set-Location $PSScriptRoot
$bt=Join-Path $Sdk "build-tools/$BuildTools"
$jar=Join-Path $Sdk "platforms/$Platform/android.jar"
$env:PATH="$env:JAVA_HOME\bin;$bt;$env:PATH"
function Run-BuildTool($exe){ & $exe @args; if($LASTEXITCODE){throw "$exe failed"} }
$apk='TwinMV-0.22-local.apk'
if(Test-Path $apk){throw 'Move the existing APK to a safe location before rebuilding.'}
if(!(Test-Path out)){New-Item -Type Directory out | Out-Null}
Run-BuildTool node --check src/start.js
Run-BuildTool javac -encoding UTF-8 -source 8 -target 8 -cp $jar -d out src/Main.java
$classes=Get-ChildItem out/local/twinmv/android21/*.class | ForEach-Object FullName
Run-BuildTool java -cp "$bt/lib/d8.jar" com.android.tools.r8.D8 --lib $jar --min-api 26 --output out @classes
Run-BuildTool aapt2 link -I $jar --manifest src/AndroidManifest.xml -o out/base.apk
Run-BuildTool python pack.py $BuildDir
Run-BuildTool zipalign -f 4 out/base.apk out/aligned.apk
if(!(Test-Path signing.p12)){
 if(Test-Path signing.pass){throw 'Existing key password found. Restore signing.p12 before rebuilding.'}
 Run-BuildTool python -c "import secrets;open('signing.pass','x').write(secrets.token_hex(24))"
 Run-BuildTool keytool -genkeypair -keystore signing.p12 -storetype PKCS12 '-storepass:file' signing.pass -alias local -keyalg RSA -keysize 2048 -validity 10000 -dname CN=TwinMVLocal
}
Run-BuildTool java -jar "$bt/lib/apksigner.jar" sign --ks signing.p12 --ks-pass file:signing.pass --v1-signing-enabled false --out $apk out/aligned.apk
Run-BuildTool java -jar "$bt/lib/apksigner.jar" verify --verbose $apk
Get-FileHash $apk | Format-List
