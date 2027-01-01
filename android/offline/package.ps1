param(
 [Parameter(Mandatory)][string]$OutputDir,
 [Parameter(Mandatory)][string]$NodeLicense,
 [string]$Sdk=$env:ANDROID_HOME,
 [string]$NodeExe=(Get-Command node.exe).Source
)
$ErrorActionPreference='Stop'
$dir=[IO.Path]::GetFullPath($OutputDir)
if(Test-Path -LiteralPath $dir){throw 'Use a new output directory'}
$license=(Resolve-Path -LiteralPath $NodeLicense).Path
$node=(Resolve-Path -LiteralPath $NodeExe).Path
$bt=Join-Path $Sdk 'build-tools/35.0.0'
$jar=Join-Path $Sdk 'platforms/android-35/android.jar'
$android=Split-Path $PSScriptRoot -Parent
$tool=Split-Path $android -Parent
$env:PATH="$env:JAVA_HOME\bin;$bt;$env:PATH"
function Run-Compiler($exe){& $exe @args; if($LASTEXITCODE){throw "$exe failed"}}
Run-Compiler $node '-e' "if(process.platform!=='win32'||process.arch!=='x64'||!require('node:zlib').crc32)process.exit(1)"
$stage="$dir/payload"
$hostDir="$stage/host"
New-Item -ItemType Directory $hostDir,"$dir/classes","$dir/dex"|Out-Null
Run-Compiler javac -encoding UTF-8 -source 8 -target 8 -cp $jar -d "$dir/classes" "$android/src/Main.java"
$classes=Get-ChildItem "$dir/classes/local/twinmv/android21/*.class"|ForEach-Object FullName
Run-Compiler java -cp "$bt/lib/d8.jar" com.android.tools.r8.D8 --lib $jar --min-api 26 --output "$dir/dex" @classes
Run-Compiler aapt2 link -I $jar --manifest "$android/src/AndroidManifest.xml" -o "$dir/host.zip"
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::ExtractToDirectory("$dir/host.zip",$hostDir)
Copy-Item "$dir/dex/classes.dex","$android/src/home.html","$android/src/start.js" $hostDir
Copy-Item $node "$stage/node.exe"
Copy-Item $license "$stage/NODE-LICENSE.txt"
Copy-Item "$PSScriptRoot/compile.cjs" $stage
foreach($f in 'install','verify','make17','legacy','rules','group13','extra16','extra17','skill22','levels14','growth16','uiData'){Copy-Item "$tool/$f.cjs" $stage}
foreach($f in 'start','storage','send','receive','effects','party','growth','panel','nativeUI','special17','atlas','modern','cover','bonus20'){Copy-Item "$tool/$f.js" $stage}
# Keep entry names portable even when Windows PowerShell uses backslashes.
$zip=[IO.Compression.ZipFile]::Open("$dir/payload.zip",'Create')
try {
 foreach($item in Get-ChildItem -LiteralPath $stage -File -Recurse){
  $entry=$item.FullName.Substring($stage.Length+1).Replace('\','/')
  [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$item.FullName,$entry)
 }
} finally { $zip.Dispose() }
$csc="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
Push-Location $PSScriptRoot
try { Run-Compiler $csc /nologo /codepage:65001 /target:winexe /platform:x64 /optimize+ /r:System.Security.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll "/resource:$dir/payload.zip,payload.zip" "/out:$dir/TwinMV-Android-Offline.exe" Builder.cs Sign.cs } finally { Pop-Location }
Get-FileHash "$dir/TwinMV-Android-Offline.exe"|Format-List Hash,Path
