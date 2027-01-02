(function(J){
'use strict'
const {dir,read,put,wrap,fail,roster,native,progress,img,w}=J.tw
const fs=require('fs'),path=require('path')
const source=JSON.parse(fs.readFileSync(path.join(J.base,'rules.json'),'utf8'))
J.tw.itemName=(weapon,id)=>(source.equipment[(weapon?'w':'a')+id]||{}).name||(weapon?'来源武器':'来源防具')
function upgradeRecord(r){
 for(const e of r.gear||[]){
  if(!e||e.detail&&e.detail.format>=9||!/^equipment-[a-f0-9]{64}$/.test(e.archive||''))continue
  const raw=read(e.archive,null)
  if(!raw||raw.id!==e.id)continue
  const original=raw.originalBaseItemId||raw.baseItemId||raw.id
  const proto=source.equipment[(e.weapon?'w':'a')+original]
  const gems=(raw.augmentSlotItems||[]).map(x=>{let m=/^item (\d+)$/i.exec(x);return m&&source.items[m[1]]}).filter(Boolean)
  const meta=J.tw.modifiers(raw)
  const links=(String(raw.note||'').match(/<Share(?:Learn)?Skill:\s*\d+>/ig)||[]).map(x=>+x.match(/\d+/)[0])
  e.detail={format:9,icon:raw.iconIndex,quality:raw.meta&&raw.meta.quality,rolls:raw._twinRolls||[],original,baseName:proto?proto.name:raw.baseItemName,wtype:raw.wtypeId||0,atype:raw.atypeId||0,baseParams:proto?proto.params:[],upgrades:raw.slotsApplied||[],gems,meta,links,amp:raw.elementAmplify||{},flat:raw.elementAmplifyN||{},random:!!raw.originalBaseItemId}
 }
}
J.tw.upgradeRecord=upgradeRecord

let ready=false
function register(r){
 let t=$dataActors[r.template]||$dataActors[1]
 if($dataActors[r.id]&&$dataActors[r.id].twin!==r.key)throw Error('角色编号冲突 '+r.id)
 let o=Object.assign({},t,{id:r.id,name:r.name,twin:r.key,initialLevel:1,equips:t.equips.map(()=>0),profile:'来自'+(w?'大千世界':'再刷一把')+'的旅伴'})
 for(let k of ['character','face','battler']){
  let n=r.img[k+'Name']
  if(n&&/^\$?Twin_[01]_[0-9a-f]{20}$/.test(n)&&fs.existsSync(path.join(dir,n+'.png'))){
   o[k+'Name']=n
   if(k!=='battler')o[k+'Index']=r.img[k+'Index']||0
  }
 }
 $dataActors[r.id]=o
 if(window.JahwsUF&&JahwsUF.StatusMenuCore){
  const p=JahwsUF.StatusMenuCore.Param
  if(p.SwitchedProfiles)p.SwitchedProfiles[r.id]=[]
  if(p.ExtendedProfiles)p.ExtendedProfiles[r.id]=o.profile
 }
}
wrap(DataManager,'isDatabaseLoaded',function(orig){
 const ok=orig()
 if(ok&&!ready){roster.forEach(register);ready=true}
 return ok
})
function advance(a,f){
 const z=Math.min(1,Math.max(0,f))*(a.maxLevel()-1),level=Math.min(a.maxLevel(),1+Math.floor(z+1e-7))
 const x=a.expForLevel(level),y=level===a.maxLevel()?x:a.expForLevel(level+1)
 const xp=Math.round(x+(y-x)*Math.max(0,z-level+1))
 if(xp>a.currentExp())a.changeExp(xp,false)
}
function bring(){
 J.tw.normalize()
 const src=read('world'+(1-w),null)
 if(!src||src.version!==1||src.world!==1-w)return
 const team=src.team;team.forEach(upgradeRecord);team.forEach(J.tw.upgradeLimits)
 for(let r of team){
  let entry=roster.find(e=>e.key===r.key)
  if(!entry){
   const t=$dataActors.find(a=>a&&!a.twin&&a.name===r.name&&a.faceName&&a.battlerName&&$dataClasses[a.classId])
   entry={key:r.key,id:$dataActors.length,template:t?t.id:1}
   roster.push(entry)
  }
  Object.assign(entry,{img:r.img,name:r.name})
  register(entry)
 }
 put('actors'+w,roster)
 for(let r of team){
  const id=roster.find(e=>e.key===r.key).id
  const a=$gameActors.actor(id),fresh=!a._twinSource
  a.setName(r.name)
  a.initImages()
  if(/^Twin_/.test(a.faceName()))ImageManager.loadFace(a.faceName())
  if(a._twinOff)a._twinOff=J.tw.migrateOff(a,r)
  a._twinSource=r;a._twinSlots=a.equipSlots().slice()
  const imported=J.tw.joined(a)&&a._twinCapSource15!=null&&r.progress<=a._twinCapSource15+1e-10?0:r.progress
  const incoming=fresh?r.progress:Math.max(imported,J.tw.returned(a))
  const active=J.tw.joined(a),max=active?Math.max(a.level,J.tw.highest(a)):a.maxLevel()
  const limited=active&&Math.floor(incoming*(a.maxLevel()-1)+1e-7)+1>max
  a._sync16=true
  try{if(!limited)advance(a,incoming)
  else if(a.level<max)a.changeLevel(max,false)
  }finally{delete a._sync16}
  if(limited)a._twinCapSource15=r.progress
  const now=progress(a)
  a._twinAnchor={exact:limited?now:incoming,local:now}
  a._twinManaged14=true
  J.tw.learn16(a)
  if(active)J.tw.restrict(a)
  a.need_refresh=true;a.refresh()
  if(fresh){a.setHp(r.hp>0?Math.max(1,Math.round(a.mhp*r.hp)):0);a.setMp(Math.round(a.mmp*r.mp))}
  if(w)J.tw.receive27(a,r)

 }
 for(let a of native()){
  const k=w+'-'+$gameSystem._twinHome+'-'+a.actorId()
  const rec=src.updates.find(u=>u.key===k)
  if(rec&&rec.progress>progress(a)+1e-10)advance(a,rec.progress)
 }
 $gamePlayer.refresh();$gameMap.requestRefresh()
 J.log('RECEIVED',src.slot,team.length,$gameParty._actors.length)
}
let pending=true
for(let method of ['extractSaveContents','setupNewGame'])wrap(DataManager,method,function(orig,...args){const v=orig(...args);pending=true;return v})
wrap(Scene_Map.prototype,'start',function(orig,...args){
 const v=orig(...args)
 if(pending){pending=false;try{bring();native().forEach(img)}catch(e){fail(e)}}
 return v
})
J.tw.bring=bring
})(Journey);
