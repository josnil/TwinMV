(function(J){
'use strict'
const t=J.tw
function parse(note){
 const v={hits:[],elements:{},random:[]}
 for(const m of String(note||'').matchAll(/<(SkillCertainHits|SkillCertainHit|SkillElement\d+|DamageElements|DontEle|StartRecTp|StartRomEmePushState\d+)(?::\s*([+-]?\d+)%?)?>/ig)){
  const key=m[1].toLowerCase(),n=Number(m[2])
  if(key==='skillcertainhits')v.all=true
  else if(key==='dontele')v.fixed=true
  else if(!Number.isFinite(n))continue
  else if(key==='skillcertainhit')v.hits.push(n)
  else if(key==='startrectp'&&v.tp==null)v.tp=n
  else if(key.startsWith('startrom'))v.random.push([+key.match(/\d+$/)[0],n])
  else if(n>=1&&n<=10){
   if(key==='damageelements')v.element=n
   if(key.startsWith('skillelement'))v.elements[+key.match(/\d+$/)[0]]=n
  }
 }
 return v
}
t.parse20=parse
if(t.w)return
const path=require('path'),fs=require('fs'),db=JSON.parse(fs.readFileSync(path.join(J.base,'bonus20.json'),'utf8'))
const table={}
for(const [k,n] of Object.entries(db.tags))table[k]=parse(n)
const {wrap}=t,ga=Game_Action.prototype
const snapshots=new WeakMap()
function bonuses(a){
 const v=t.derive(a)
 if(snapshots.has(v))return snapshots.get(v)
 const items=[]
 for(const e of v.gear){
  const d=e.detail||{}
  const fx=d.bonus20||table[(e.weapon?'w':'a')+(d.original||e.base)]
  if(fx)items.push(fx)
 }
 for(const k of v.ids)if(table['s'+k])items.push(table['s'+k])
 snapshots.set(v,items)
 return items
}
function context(a,s){
 if(!s||!s.twinSkill||!a||!a._twinSource)return null
 const id=s.twinSkill
 let sure=false,element=0,all=0
 for(const fx of bonuses(a)){
  if(fx.all||fx.hits.includes(id))sure=true
  if(fx.elements[id])element=fx.elements[id]
  if(fx.element)all=fx.element
 }
 return {sure,element:table['s'+id]?.fixed?0:all||element}
}
t.context20=context
for(const key of ['isCertainHit','isPhysical','isMagical'])wrap(ga,key,function(orig,...args){
 const s=this.item()
 if(s&&s.twinSkill&&this._subjectActorId&&(key==='isCertainHit'||!this.Ble)&&context(this.subject(),s)?.sure)return key==='isCertainHit'
 return orig(...args)
})
// Keep the shared skill database immutable across simultaneous actions.
const local=new WeakMap()
wrap(ga,'item',function(orig){return local.get(this)||orig()})
wrap(ga,'makeDamageValue',function(orig,...args){
 const s=this.item(),el=s&&s.twinSkill&&context(this.subject(),s)?.element
 if(!el||!s.damage||s.damage.elementId===el||local.has(this))return orig(...args)
 local.set(this,Object.assign({},s,{damage:Object.assign({},s.damage,{elementId:el})}))
 try{return orig(...args)}finally{local.delete(this)}
})
const mark=db.states[338]
function begin(a,enemies,roll){
 if(!a||!a._twinSource||!a.isAlive())return
 for(const fx of bonuses(a)){
  if(fx.tp)a.gainTp(fx.tp)
  for(const [source,chance] of fx.random){
   const state=db.states[source]
   if(!state||roll()*100>=chance)continue
   const alive=enemies.filter(e=>e&&e.isAlive()&&e.isAppeared())
   if(!alive.length)continue
   const e=alive[Math.floor(roll()*alive.length)]
   e.addState(state)
   if(!e.isStateAffected(state))continue
   e.setStateOrigin(state,a)
   if(state===mark)e._twinMark20={owner:a.actorId(),total:0}
  }
 }
}
t.begin20=begin
wrap(BattleManager,'startBattle',function(orig,...args){
 const result=orig(...args)
 for(const a of $gameParty.battleMembers())begin(a,$gameTroop.members(),Math.random)
 return result
})
wrap(ga,'executeHpDamage',function(orig,target,n){
 const data=target._twinMark20
 if(data&&n>0&&this._subjectActorId===data.owner&&target.isStateAffected(mark)&&this.isHpEffect())data.total+=n
 return orig(target,n)
})
wrap(Game_Battler.prototype,'leaveStateEffects',function(orig,id){
 const data=id===mark&&this._twinMark20
 const result=orig(id)
 if(data&&data.total>0&&this.isAlive()){
  const saved=this._result
  this._result=new Game_ActionResult()
  try{
   this.gainHp(-Math.round(data.total*.10))
   if(!Array.isArray(this._damagePopup))this.clearDamagePopup()
   this.startDamagePopup()
  }finally{this._result=saved}
 }
 return result
})
// krz_state_re caches the previous parent method on the enemy subclass.
wrap(Game_Enemy.prototype,'removeState',function(orig,id){
 const result=orig(id)
 if(id===mark&&!this.isStateAffected(mark))delete this._twinMark20
 return result
})
})(Journey)
