from pathlib import Path
import zipfile,sys,hashlib,stat
source=Path(sys.argv[1]).resolve()
if not (source/'twin.js').is_file():raise ValueError('Expected the generated build directory')
if (source.parent/'User').exists():raise ValueError('Use a fresh build without User')
def safe(p):
 if p.lstat().st_file_attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT:raise ValueError(p)
for p in [source.parent,source,source/'0',source/'1']:safe(p)
with zipfile.ZipFile('out/base.apk','a',compression=zipfile.ZIP_DEFLATED,compresslevel=2) as z:
 z.write('out/classes.dex','classes.dex')
 z.write('src/home.html','assets/home.html')
 z.write(source/'twin.js','assets/build/twin.js')
 for world in ('0','1'):
  d=source/world
  for name in ('rules','tags','special17','levels','ui','growth16','bonus20'):
   p=d/(name+'.json')
   if p.exists():
    safe(p); z.write(p,'assets/build/'+world+'/'+p.name)
  for p in (d/'www').rglob('*'):
   safe(p)
   if not p.is_file():continue
   arc='assets/build/'+p.relative_to(source).as_posix()
   if p.name=='start.js' and p.parent==d/'www':
    z.write('src/start.js',arc);continue
   if p.suffix.lower() not in ('.js','.png','.rpgmvp','.ogg','.rpgmvo','.html','.json','.txt','.css','.ttf',''):raise ValueError(p)
   if {'user','shared','save','profile'}.intersection(k.lower() for k in p.relative_to(source).parts):raise ValueError(p)
   z.write(p,arc,zipfile.ZIP_STORED if p.suffix.lower() in ('.png','.rpgmvp','.ogg','.rpgmvo') else zipfile.ZIP_DEFLATED)
 print('entries',len(z.namelist()))
