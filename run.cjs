const fs=require('fs'),p=require('path'),cp=require('child_process')
const root=__dirname,w=process.argv[2]
if(!['0','1'].includes(w))throw Error('请选择 0 或 1')
const dir=p.join(root,'build',w),store=p.join(root,'User'),profile=p.join(dir,'profile')
for(const d of [store,p.join(store,'shared'),p.join(store,w),profile]){
 if(!fs.existsSync(d))fs.mkdirSync(d)
 if(fs.lstatSync(d).isSymbolicLink())throw Error('拒绝链接目录 '+d)
}
const env={...process.env,USERPROFILE:profile,APPDATA:profile,LOCALAPPDATA:profile,TEMP:profile,TMP:profile}
delete env.JOURNEY_TEST
const child=cp.spawnSync(p.join(dir,'Game.exe'),['--user-data-dir='+profile],{cwd:dir,env,stdio:'inherit'})
if(child.error)throw child.error
process.exitCode=child.status??1
