param([string]$OutputDir,[string]$RuntimeZip)
$ErrorActionPreference='Stop'
if(!$OutputDir){throw 'Supply an empty output directory'}
$dir=[IO.Path]::GetFullPath($OutputDir)
if(Test-Path $dir){throw 'Choose a new directory'}
$tool=Join-Path $dir tool
New-Item -ItemType Directory -Path $tool|Out-Null
$csc="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
Push-Location $PSScriptRoot
try{
 & $csc /nologo /codepage:65001 /target:winexe /optimize+ "/out:$tool\TwinMV.exe" Launcher.cs
 if($LASTEXITCODE){throw 'Launcher compile failed'}
 $files=@('compiler.html','Play.cmd')
 $files+=('install','verify','run','make17','legacy','rules','group13','extra16','extra17','skill22','levels14','growth16','uiData'|ForEach-Object {"$_.cjs"})
 $files+=('start','storage','send','receive','effects','party','growth','panel','nativeUI','special17','atlas','modern','cover','bonus20'|ForEach-Object {"$_.js"})
 foreach($f in $files){Copy-Item -LiteralPath $f -Destination $tool}
 Set-Content -Encoding ascii -Path "$tool/package.json" -Value '{"name":"twin-compiler","main":"compiler.html","window":{"show":false}}'
 Add-Type -AssemblyName System.IO.Compression.FileSystem
 [IO.Compression.ZipFile]::CreateFromDirectory($tool,"$dir/tool.zip")
 $opts=@('/nologo','/codepage:65001','/target:winexe','/optimize+','/r:System.IO.Compression.dll','/r:System.IO.Compression.FileSystem.dll',"/resource:$dir/tool.zip,tool.zip")
 & $csc @opts "/out:$dir/TwinMV-Setup.exe" Builder.cs
 if($LASTEXITCODE){throw 'Builder compile failed'}
 if($RuntimeZip){
  if((Get-FileHash $RuntimeZip).Hash -ne '0F082671B67B711F783D98CC989CF5AEBACFC9BCE3BEF78875B57D08FC2A6E86'){throw 'Bad NW.js ZIP'}
  & $csc @opts "/resource:$RuntimeZip,nw.zip" "/out:$dir/TwinMV-Offline.exe" Builder.cs
  if($LASTEXITCODE){throw 'Offline compile failed'}
 }
 Get-FileHash "$dir/*.exe"
}finally{Pop-Location}
