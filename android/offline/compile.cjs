'use strict'
// Host code runs in a private work directory. Only JSON from the input APKs
// participates in rule generation. Game scripts are copied as opaque files.
const fs=require('node:fs'), path=require('node:path'), z=require('node:zlib')
const root=path.dirname(__dirname), out=path.join(root,'generated')
const progress=s=>fs.writeFileSync(path.join(root,'stage'),s)
function pack(){
 const fd=fs.openSync(path.join(root,'unsigned.apk'),'wx')
 let offset=0
 const entries=[],seen=new Set()
 function emit(bytes){
  let n=0
  while(n<bytes.length)n+=fs.writeSync(fd,bytes,n,bytes.length-n)
  offset+=n
 }
 // Single-disk ZIP32. Align all stored entries, including resources.arsc.
 function add(name,file){
  if(seen.has(name)||entries.length>=65534||fs.lstatSync(file).isSymbolicLink())throw Error('文件重复或数量超限 '+name)
  seen.add(name)
  const raw=fs.readFileSync(file),filename=Buffer.from(name)
  const method=/\.(png|rpgmvp|ogg|rpgmvo|arsc)$/i.test(name)?0:8
  const data=method?z.deflateRawSync(raw,{level:2}):raw
  if(offset+data.length>=0x7f000000)throw Error('安装包超过支持的大小')
  const head=Buffer.alloc(30),central=Buffer.alloc(46)
  const pad=method?0:(4-(offset+30+filename.length)%4)%4
  const extra=Buffer.alloc(pad?4+pad:0)
  if(pad){extra.writeUInt16LE(0xffff);extra.writeUInt16LE(pad,2)}
  head.writeUInt32LE(0x04034b50)
  head.writeUInt16LE(20,4);head.writeUInt16LE(0x800,6)
  head.writeUInt16LE(method,8);head.writeUInt16LE(33,12)
  head.writeUInt32LE(z.crc32(raw),14)
  head.writeUInt32LE(data.length,18);head.writeUInt32LE(raw.length,22)
  head.writeUInt16LE(filename.length,26);head.writeUInt16LE(extra.length,28)
  central.writeUInt32LE(0x02014b50);central.writeUInt16LE(20,4)
  head.copy(central,6,4,28)
  central.writeUInt32LE(offset,42)
  entries.push(Buffer.concat([central,filename]))
  for(const b of [head,filename,extra,data])emit(b)
 }
 try{
  for(const f of ['AndroidManifest.xml','classes.dex','resources.arsc'])add(f,path.join(__dirname,'host',f))
  add('assets/home.html',path.join(__dirname,'host/home.html'))
  add('assets/build/twin.js',path.join(out,'build/twin.js'))
  for(const w of ['0','1']){
   progress('打包'+(w==='0'?'大千世界':'再刷一把')+'资源')
   const dir=path.join(out,'build',w),prefix='assets/build/'+w+'/'
   const rules=['rules','tags','levels','ui','growth16']
   if(w==='0')rules.push('bonus20','special17')
   for(const k of rules)add(prefix+k+'.json',path.join(dir,k+'.json'))
   function walk(rel){
    for(const file of fs.readdirSync(path.join(dir,rel),{withFileTypes:true})){
     const name=rel+'/'+file.name
     if(file.isDirectory()){walk(name);continue}
     if(!file.isFile()||!['','.js','.json','.css','.txt','.ttf','.png','.ogg','.html','.rpgmvp','.rpgmvo'].includes(path.extname(name).toLowerCase()))throw Error('未知资源 '+name)
     add(prefix+name,name==='www/start.js'?path.join(__dirname,'host/start.js'):path.join(dir,name))
    }
   }
   walk('www')
  }
  const start=offset
  for(const e of entries)emit(e)
  const end=Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10)
  end.writeUInt32LE(offset-start,12);end.writeUInt32LE(start,16)
  emit(end)
 }finally{fs.closeSync(fd)}
}
try{
 progress('生成并核对双向兼容规则')
 require('./install.cjs')([path.join(root,'0'),path.join(root,'1'),__dirname,out],true)
 process.argv[2]=out
 require('./verify.cjs')
 pack()
}catch(e){
 fs.writeFileSync(path.join(root,'error.txt'),e.message||String(e))
 process.exitCode=1
}
