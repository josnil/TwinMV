const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto')
const join=path.join,exists=fs.existsSync
const fail=m=>{throw new Error(m)}
function real(p){return fs.realpathSync.native(path.resolve(p))}
function copy(src,dest){
 const stat=fs.lstatSync(src)
 if(stat.isSymbolicLink())fail('不接受链接 '+src)
 if(stat.isFile())return fs.copyFileSync(src,dest,fs.constants.COPYFILE_EXCL)
 if(!stat.isDirectory())fail('不支持的文件 '+src)
 fs.mkdirSync(dest)
 for(const f of fs.readdirSync(src)){
  if(/^(?:save|saves|profile|User|login|shared|\.git|node_modules)$|\.(?:rpgsave|sav|log|bak)$/i.test(f))continue
  copy(join(src,f),join(dest,f))
 }
}
function patch(file,fn){
 const text=fs.readFileSync(file,'utf8'),updated=fn(text)
 fs.writeFileSync(file,updated)
}
function build(args,android=false){
 if(args.length!==4)fail('node install.cjs 大千世界目录 再刷一把目录 NW运行时目录 全新输出目录')
 const [dq,pa,nw]=args.slice(0,3).map(real)
 const out=join(real(path.dirname(path.resolve(args[3]))),path.basename(path.resolve(args[3])))
 if(exists(out))fail('目标已存在，拒绝覆盖')
 for(const src of [dq,pa,nw,real(__dirname)]){
  const rel=path.relative(src,out)
  if(!rel.startsWith('..'+path.sep)&&!path.isAbsolute(rel))fail('输出目录必须独立于输入目录和工具目录')
 }
 const bin=['nw.exe','Game.exe'].find(x=>exists(join(nw,x)))
 if(!android&&(!bin||!exists(join(nw,'nw.dll'))))fail('需要独立 NW.js Windows x64 运行时')
 for(const [i,src] of [dq,pa].entries()){
  for(const p of ['index.html',i?'img/titles1/login.rpgmvp':'img/titles1/login.png','js/plugins.js','data/System.json','data/Actors.json','data/Skills.json','js/plugins/JAH_StatusMenuCore.js',...(i?['mod/hwgoe-shim.js','js/plugins/HY_LvUpSkill.js']:[])])if(!exists(join(src,p)))fail('缺少 '+join(src,p))
  const db=JSON.parse(fs.readFileSync(join(src,'data/System.json'),'utf8'))
  const digest=crypto.createHash('sha256')
  for(const key of ['Actors','Classes','Skills','States','Weapons','Armors','CommonEvents']){
   const data=JSON.parse(fs.readFileSync(join(src,'data',key+'.json'),'utf8'))
   digest.update(JSON.stringify(data))
  }
  const expected=['93e20d500ae626e781c77190beacd60198bb00c40acfc4cd378c799b3c1f9056','6be2dea89beb4169fdfeff9674e32b910760c69922b68c32d51de11cfece9162']
  if(digest.digest('hex')!==expected[i])fail('未验证的数据库版本，停止构建 '+db.gameTitle)
  if(!db.gameTitle.includes(i?'再刷一把':'大千世界'))fail('世界顺序或数据库不匹配 '+db.gameTitle)
 }
 fs.mkdirSync(out)
 const tmp=join(out,'compiler'),base=join(tmp,'build')
 fs.mkdirSync(base,{recursive:true})
 const sources=['legacy','rules','group13','growth16','extra16','extra17','skill22','levels14','uiData','make17']
 for(const f of [...sources.map(k=>k+'.cjs'),...['storage','send','receive','effects','party','growth','panel','nativeUI','special17','atlas','cover','modern','bonus20'].map(k=>k+'.js')])copy(join(__dirname,f),join(tmp,f))
 for(const [i,src] of [dq,pa].entries()){
  const dir=join(base,String(i)),www=join(dir,'www')
  fs.mkdirSync(www,{recursive:true})
  for(const f of ['audio','css','data','fonts','glsl','icon','img','js','movies','index.html'])if(exists(join(src,f)))copy(join(src,f),join(www,f))
  if(i){
   fs.mkdirSync(join(www,'mod'))
   copy(join(src,'mod/hwgoe-shim.js'),join(www,'mod/hwgoe-shim.js'))
   patch(join(www,'js/plugins/HY_LvUpSkill.js'),x=>x.replace(/(var item\s*=\s*\$dataItems\[check\.learnId\])\s*(?=item\._HYskillId)/,'$1; if(!item)continue;\n').replace(/if\(item\._HYskillId != 0\)(?=item\.name = item\.name \+)/,'if(item._HYskillId != 0 && $dataSkills[item._HYskillId])'))
  }
  patch(join(www,'js/plugins/JAH_StatusMenuCore.js'),s=>s.replace(/(SwitchedProfiles\[this\._actor\._actorId\]);/g,'$1 || [];'))
  patch(join(www,'index.html'),text=>{
   const html=text.replace(/<script\b[^>]*src=["']mod\/(?:rmmod|perf525[\w-]*)\.js["'][^>]*>\s*<\/script>/gi,'').replace(/(["'])js\/main\.js\1/,'"start.js"')
   if(!html.includes('"start.js"')||/src=["']mod\/(?!hwgoe-shim\.js)/i.test(html))fail('未知的 HTML 启动入口')
   return html
  })
  copy(join(__dirname,'start.js'),join(www,'start.js'))
  if(android)continue
  copy(join(nw,bin),join(dir,'Game.exe'))
  for(const f of ['nw.dll','nw_elf.dll','icudtl.dat','locales','swiftshader','d3dcompiler_47.dll','ffmpeg.dll','libEGL.dll','libGLESv2.dll','node.dll','nw_100_percent.pak','nw_200_percent.pak','resources.pak','v8_context_snapshot.bin','snapshot_blob.bin'])if(exists(join(nw,f)))copy(join(nw,f),join(dir,f))
  fs.writeFileSync(join(dir,'package.json'),JSON.stringify({name:'twinmv-local-'+i,main:'www/index.html',window:{title:i?'再刷一把 · 双世界':'大千世界 · 双世界',width:1152,height:720,toolbar:false,show:false},'chromium-args':'--force-color-profile=srgb --autoplay-policy=no-user-gesture-required'}))
 }
 for(const name of ['rules','extra16','extra17','skill22','growth16','levels14','uiData','make17']){
  if(!process.versions.nw)cp.execFileSync(process.execPath,[name+'.cjs'],{cwd:tmp,stdio:'inherit'})
  else {
   const prior=process.cwd()
   try{
    process.chdir(tmp)
    for(const key of Object.keys(require.cache))if(key.startsWith(tmp+path.sep))delete require.cache[key]
    require(join(tmp,name+'.cjs'))
   }finally{process.chdir(prior)}
  }
 }
 for(const i of [0,1]){
  const r=JSON.parse(fs.readFileSync(join(base,String(i),'rules.json'),'utf8'))
  if(r.order.length!==[1679,956][i]||r.order.some(k=>!r.dict[k]))fail('数据库规则数不符，请核对版本')
 }
 fs.renameSync(base,join(out,'build'))
 if(android)return
 if(exists(join(nw,'credits.html')))copy(join(nw,'credits.html'),join(out,'credits.html'))
 for(const f of ['run.cjs','Play.cmd'])copy(join(__dirname,f),join(out,f))
 console.log('构建成功，请运行',join(out,'Play.cmd'))
}
async function main(){
 const args=process.argv.slice(2)
 if(args.length)return build(args)
 const prompt=require('readline/promises').createInterface({input:process.stdin,output:process.stdout})
 try{
  for(const label of ['大千世界游戏根目录','再刷一把的 www 目录','NW.js 运行时目录','新的输出目录（必须不存在）']){
   const val=(await prompt.question(label+' > ')).trim().replace(/^"|"$/g,'')
   if(!val)fail('已取消')
   args.push(val)
  }
 }finally{prompt.close()}
 build(args)
}
module.exports=build
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1})
