;(function(J){
'use strict'
const t=J.tw,fs=require('fs'),path=require('path')
const limits=JSON.parse(fs.readFileSync(path.join(J.base,'levels.json'),'utf8'))
function required(e,a){
 if(!e)return 0
 const d=e.detail||{}
 const n=d.required||limits[(e.weapon?'w':'a')+(d.original||e.base||e.id)]||0
 const max=a&&a._twinSource&&a._twinSource.max
 if(!n||!max||max<2||max===a.maxLevel())return n
 return 1+Math.ceil((n-1)*(a.maxLevel()-1)/(max-1))
}
function upgradeLimits(r){
 for(const e of r.gear||[]){
  if(!e||!e.detail||e.detail.required!=null)continue
  const raw=/^equipment-[a-f0-9]{64}$/.test(e.archive||'')?t.read(e.archive,null):null
  e.detail.required=t.levelOf(raw)||required(e)
 }
}
function guests(){return $gameActors._data.filter(a=>a&&a._twinSource)}
function joined(a){return $gameParty._actors.includes(a.actorId())}
function highest(except){
 return $gameParty.allMembers().reduce((n,m)=>m&&m!==except?Math.max(n,m.level):n,1)
}
function restrict(a){
 const off=t.migrateOff(a,a._twinSource)
 a._twinOff=off
 let count=0
 for(const e of a._twinSource.gear){
  if(e&&!t.disabledGear(e)&&required(e,a)>a.level&&!t.isOff(a,e)){off.push(t.keyFor(a._twinSource,e));count++}
 }
 for(let i=0;i<a._equips.length;i++){
  const obj=a._equips[i]&&a._equips[i].object()
  if(obj&&t.levelOf(obj)>a.level){a.changeEquip(i,null);count++}
 }
 a.need_refresh=true;a.refresh()
 return count
}
function refresh(){
 const p=$gameParty
 if(Array.isArray(p._battleMembers)&&!p._battleMembers.some(id=>id&&p._actors.includes(id))&&p._actors.length)p.initializeBattleMembers()
 if(p._menuActorId&&!p._actors.includes(p._menuActorId))p._menuActorId=p._actors[0]||0
 $gamePlayer.refresh();$gameMap.requestRefresh()
}
function removeGuest(a){
 if(!joined(a)||$gameParty._actors.length<=1)return false
 $gameParty.removeActor(a.actorId())
 if(joined(a))return false
 delete a._twinCapSource15
 refresh()
 return true
}
function normalize(){
 for(const a of guests()){
  const id=a.actorId()
  if(($gameParty._saveactors||[]).includes(id))$gameParty._saveactors=$gameParty._saveactors.filter(n=>n!==id)
  if(!a._twinManaged14&&joined(a))removeGuest(a)
  a._twinManaged14=true
  if(joined(a)){upgradeLimits(a._twinSource);restrict(a)}
 }
}
function enlist(a){
 if(!a||!a._twinSource||joined(a)||$gameParty.inBattle())return false
 const cap=highest(a),before=a.level
 if(before>cap){
  a.changeLevel(cap,false)
  if(a.level>cap)return false
  const now=t.progress(a)
  a._twinCapSource15=a._twinSource.progress
  a._twinAnchor={exact:now,local:now}
 }
 const removed=restrict(a)
 a._twinManaged14=true
 $gameParty.addActor(a.actorId())
 refresh()
 J.log('ENLIST14',a.actorId(),before,cap,a.level,removed)
 return joined(a)
}
Object.assign(t,{required,upgradeLimits,guests,joined,highest,restrict,normalize,enlist,removeGuest})
})(Journey)
