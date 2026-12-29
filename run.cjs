const fs=require('fs'),p=require('path'),cp=require('child_process'),crypto=require('crypto')
const root=__dirname,store=p.join(root,'User'),build=p.join(root,'build')
function ensure(d){
 if(!fs.existsSync(d))fs.mkdirSync(d)
 if(fs.lstatSync(d).isSymbolicLink())throw Error('拒绝链接目录 '+d)
}
for(const d of [store,...['shared','0','1'].map(x=>p.join(store,x))])ensure(d)
let w=process.argv[2]||'1',mode=process.argv[2]?'direct':'cover'
if(!['0','1'].includes(w))throw Error('请选择 0 或 1')
for(;;){
 const dir=p.join(build,w),profile=p.join(dir,'profile'),ticket=crypto.randomBytes(16).toString('hex')
 ensure(profile)
 const env={...process.env,TWIN_MODE:mode,TWIN_TICKET:ticket,USERPROFILE:profile,APPDATA:profile,LOCALAPPDATA:profile,TEMP:profile,TMP:profile}
 delete env.JOURNEY_TEST
 const child=cp.spawnSync(p.join(dir,'Game.exe'),['--user-data-dir='+profile],{cwd:dir,env,stdio:'inherit'})
 if(child.error)throw child.error
 if(child.status){process.exitCode=child.status;break}
 const file=p.join(build,ticket+'.route')
 if(!fs.existsSync(file))break
 const next=fs.readFileSync(file,'utf8')
 fs.unlinkSync(file)
 if(!/^(direct|portal)[01]$/.test(next))throw Error('无效的世界编号')
 mode=next.slice(0,-1);w=next.slice(-1)
}
