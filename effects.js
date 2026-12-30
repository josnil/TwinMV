(function(J){
const {wrap,w}=J.tw
const {suitBook,dict,medians,order,stateMap,notes,extra,innate}=JSON.parse(require('fs').readFileSync(require('path').join(J.base,'rules.json'),'utf8'))
const mapped={}
let initialized=false
wrap(DataManager,'isDatabaseLoaded',function(orig){
 const ok=orig()
 if(ok&&!initialized){
  initialized=true
  for(const state of extra){
   if($dataStates[state.id])throw Error('状态编号冲突 '+state.id)
   $dataStates[state.id]=Object.assign(JsonEx.makeDeepCopy($dataStates[4]),state,{meta:{}})
  }
  for(let id of order){
   const o=dict[id],template=$dataSkills[w?9:133]
   const s=Object.assign(JsonEx.makeDeepCopy(template),o,{id:$dataSkills.length,twinSkill:+id,iconIndex:o.stypeId===1?64:76,description:'【异界】'+o.description})
   s.cooldown={};if(o.twinCD)s.cooldown[s.id]=o.twinCD
   if(o.twinSteal&&s.lifeSteal)s.lifeSteal.hpRate=o.twinSteal/100
   $dataSkills.push(s);mapped[id]=s
  }
 }
 return ok
})
const ap=Game_Actor.prototype
function active(a){const r=a._twinSource;return r?Array.from(new Set(available(a).map(id=>mapped[id]).filter(Boolean))):[]}
wrap(ap,'skills',function(orig){
 const list=orig()
 if(!this._twinSource)return list
 return list.filter(s=>s&&s.id<=2).concat(active(this))
})
wrap(ap,'addedSkillTypes',function(orig){
 const t=orig()
 return this._twinSource?Array.from(new Set(t.concat(active(this).map(s=>s.stypeId)))):t
})
function keyFor(r,e){
 const rank=r.gear.filter(x=>x&&x.archive===e.archive&&x.i<e.i).length
 return e.archive+'#'+rank
}
function isOff(a,e){
 const off=a._twinOff||[]
 return off.includes(e.i)||off.includes(e.archive)||off.includes(keyFor(a._twinSource,e))
}
function migrateOff(a,next){
 const prev=a._twinSource||next
 const old=Object.create(a);old._twinSource=prev
 const used=new Set(),keys=[]
 for(const e of prev.gear.filter(Boolean)){
  if(!isOff(old,e))continue
  const matching=next.gear.filter(g=>g&&!used.has(g)&&g.archive===e.archive)
  const item=matching.find(g=>g.i===e.i)||matching[0]
  if(item){used.add(item);keys.push(keyFor(next,item))}
 }
 return keys
}

function sourceGear(a){
 const r=a._twinSource
 if(!r)return []
 const slots=a._twinSlots||[],used=[]
 return r.gear.filter(e=>{
  if(!e||J.tw.required(e,a)>a.level||e.slot<1||e.slot>14)return false
  if(e.slot>=12){
   const idx=slots.indexOf(e.slot)
   return !isOff(a,e)&&(idx<0||!a._equips[idx]||!a._equips[idx].object())
  }
  const idx=slots.findIndex((s,i)=>s===e.slot&&!used.includes(i))
  if(idx<0)return false
  used.push(idx)
  return !isOff(a,e)&&(!a._equips[idx]||!a._equips[idx].object())
 })
}
const busy=new WeakSet()
wrap(ap,'paramPlus',function(orig,k){
 const local=orig(k),r=this._twinSource
 if(!r||busy.has(this))return local
 busy.add(this)
 try{
  const raw=Math.max(1,r.base[k]||1),median=medians[k][r.level]||raw
  const base=this.currentClass().params[k][this.level]||1
  const ratio=Math.max(.75,Math.min(1.35,raw/median))
  const gear=sourceGear(this).reduce((sum,e)=>{
   const p=e.params[k]||0
   if(!e.weapon||!e.detail||p<=0)return sum+p
   const key='passiveWPNM'+('0'+e.detail.wtype).slice(-2)
   return sum+p+derive(this).mod.reduce((v,m)=>v+(!m[key]?0:m[key].endsWith('%')?Math.floor(p*parseFloat(m[key])/100):parseFloat(m[key])),0)
  },0)
  return local+Math.round(base*(ratio-1)+base*ratio*(gear+(r.plus[k]||0))/raw)
 }finally{busy.delete(this)}
})
const tags=JSON.parse(require('fs').readFileSync(require('path').join(J.base,'tags.json'),'utf8'))
const cache=new WeakMap()
const elements20=[2498,2505,2506,2507,2508]
const schools20=new Set(elements20.concat([2534],...[2511,2518,2528,2535].map(k=>elements20.map((_,i)=>k+i))))
function formation20(a){
 const r=a&&a._twinSource
 if(w||!r||Number(r.key.split('-').pop())!==71)return null
 const learned=new Set((r.learned||[]).concat((r.skills||[]).map(s=>s.id)))
 const owns=k=>learned.has(k)
 const row=k=>elements20.some((_,i)=>owns(k+i))
 const tier=owns(2527)||owns(2534)||row(2535)?4:owns(2526)||row(2528)?3:owns(2525)||row(2518)?2:1
 const current=elements20.findIndex(owns)
 const index=Number.isInteger(a._twinElement20)&&a._twinElement20>=0&&a._twinElement20<5?a._twinElement20:Math.max(0,current)
 const ids=[elements20[index],2511+index]
 if(tier>=2)ids.push(2518+index)
 if(tier>=3)ids.push(2528+index)
 if(tier===4)ids.push(2534,2535+index)
 return {tier,index,ids,name:'火水土木金'[index],next:'水土木金火'[index]}
}
function rotate20(a){
 const form=formation20(a)
 if(!form||$gameParty.inBattle())return false
 a._twinElement20=(form.index+1)%5
 cache.delete(a)
 a.need_refresh=true
 a.refresh()
 return true
}
Object.assign(J.tw,{formation20,rotate20})
function derive(a){
 const r=a._twinSource,gear=sourceGear(a),previous=cache.get(a)
 if(previous&&previous.r===r&&previous.gear.length===gear.length&&gear.every((e,i)=>e===previous.gear[i]))return previous
 const special=new Set()
 const extraStats={param:[],xparam:[],bResult:[]},bonusStates=new Set()
 const counts={},bonuses=new Set(),skills=new Set(),blocked=new Set(),states=[],resist=[],traits=[],mod=[],thresholds=[]
 for(const k of r.actorLinks||[])skills.add(k)
 for(const e of gear){
  if(e.detail)for(const k of e.detail.links||[])skills.add(k)
  for(const id of new Set(e.suits||[]))counts[id]=(counts[id]||0)+1
  if(e.detail)mod.push(e.detail.meta||{})
  for(const t of e.traits||[]){
   if(!Number.isFinite(t.value))continue
   if(t.code===43){skills.add(t.dataId);continue}
   if([21,22,23,32,33,34,61].includes(t.code)||([11,31].includes(t.code)&&t.dataId<=10)){
    if(t.code!==32)traits.push(t)
    else if(stateMap[t.dataId])traits.push(Object.assign({},t,{dataId:stateMap[t.dataId]}))
   }else if([13,14].includes(t.code)&&stateMap[t.dataId])traits.push(Object.assign({},t,{dataId:stateMap[t.dataId]}))
  }
 }
 // Source ShareLearnSkill temporarily writes equipment grants into _skills.
 // Restore each grant only from the active instances collected above.
 for(const e of r.gear.filter(Boolean)){
  for(const t of e.traits||[])if(t.code===43)blocked.add(t.dataId)
  if(!w&&e.detail)for(const id of e.detail.links||[])blocked.add(Number(id))
 }
 for(const [id,steps] of Object.entries(r.suits||{}))for(const b of steps){
  const count=counts[id]||0
  for(const k of b.skills)blocked.add(Number(k))
  const book=suitBook[id],stage=book&&book.steps[steps.indexOf(b)]
  const adds=stage&&stage.min===b.min?stage.adds:[]
  if(count)thresholds.push({id,count,min:b.min,adds,name:(book&&book.name)||b.skills.map(k=>notes[k]&&notes[k].name).filter(Boolean)[0]||('套装 '+id)})
  if(count<b.min)continue
  for(const item of adds)extraStats[item.kind][item.index]=(extraStats[item.kind][item.index]||0)+item.amount
  for(const k of b.states||[])if((w?[513,595]:[79,102,250]).includes(+k))special.add(+k)
  for(const k of b.states||[])if((w?[477,634]:[41,400,598]).includes(+k)&&!stateMap[k])bonusStates.add(+k)

  for(const k of b.skills){bonuses.add(Number(k));skills.add(Number(k))}
  for(const k of b.states||[])if(stateMap[k])states.push(stateMap[k])
  for(const k of b.resist||[])if(stateMap[k])resist.push(stateMap[k])
 }
 for(const id of new Set(resist))traits.push({code:14,dataId:id,value:1})
 for(const id of new Set(states))if(!resist.includes(id)&&$dataStates[id])traits.push(...$dataStates[id].traits.filter(t=>[11,13,14,21,22,23,31,32,33,34,61].includes(t.code)))
 for(const k of bonusStates)traits.push({code:34,dataId:0,value:w&&k===477?2:1})
 const learned=new Set((r.learned||[]).concat(innate[r.key.split("-").pop()]||[]))
 for(const s of r.skills){
  if((notes[s.id]&&notes[s.id].share)||blocked.has(s.id)||/^(套装|装备[:：]|羁绊|觉醒)/.test(s.name))continue
  if(learned.has(s.id)||mapped[s.id])skills.add(s.id)
 }
 const form=formation20(a)
 if(form){
  // The saved rotation is local to this visitor. Replace the previous school as a unit.
  for(const id of schools20)skills.delete(id)
  for(const id of form.ids)skills.add(id)
 }
 for(const id of skills)if(notes[id])for(const k of notes[id].links)skills.add(k)
 const passives=[]
 for(const id of skills)if(tags[id]){passives.push(id);mod.push(tags[id])}
 const totals={}
 for(const m of mod)for(const k of Object.keys(m))totals[k]=(totals[k]||0)+(parseFloat(m[k])||0)
 const v={r,gear,blocked,special:Array.from(special),extraStats,thresholds,bonuses:Array.from(bonuses),ids:Array.from(skills),passives,mod,totals,traits}
 cache.set(a,v);return v
}
wrap(ap,'equipSuitBonusParamEdit',function(orig,kind,k,edit){
 const local=orig(kind,k,edit)
 if(edit||!this._twinSource)return local
 const stats=derive(this).extraStats[kind]
 return local+(stats&&stats[k]||0)
})
function available(a){return derive(a).ids}
function knows(a,id){
 const v=derive(a)
 return v.ids.includes(id)||(!v.blocked.has(id)&&!(schools20.has(id)&&formation20(a))&&v.r.learned.includes(id))
}
J.tw.knows19=knows
function aura(a){
 if(w||!window.$gameParty||!a.isActor||!a.isActor())return []
 const lineup=($gameParty._battleMembers||$gameParty._actors||[]).slice(0,$gameParty.maxBattleMembers())
 if(!lineup.includes(a.actorId()))return []
 const own=a._twinSource?derive(a).passives:[],ids=new Set()
 for(const id of lineup){
  const actor=$gameActors._data[id]
  if(!actor||actor===a||!actor._twinSource||actor._hp<=0)continue
  for(const k of derive(actor).passives)if(notes[k].share&&!own.includes(k))ids.add(k)
 }
 return Array.from(ids)
}
function statuses(a){return a&&a._states?a._states.map(i=>$dataStates[i]).filter(x=>x&&x.twinEffect):[]}
function starting(a){
 const list=[]
 if(!w&&a&&a._twinSource)for(const m of derive(a).mod)for(const k of Object.keys(m)){
  const match=/^StartPushState(\d+)$/.exec(k)
  if(!match)continue
  const s=$dataStates[stateMap[+match[1]]]
  if(s&&s.twinState)list.push({state:s.id,original:s.twinState,name:s.name,chance:parseFloat(m[k])})
 }
 return list
}
if(!w)wrap(ap,"onBattleStart",function(orig){
 const v=orig();if(this._twinSource&&this.isBattleMember()&&this.isAlive())for(const item of starting(this))if(Math.random()*100<item.chance)this.addState(item.state)
 return v
})
if(!w)wrap(Game_Action.prototype,"executeHpDamage",function(orig,target,n){
 const revive=n>0&&target.isAlive()&&$gameParty.inBattle()&&statuses(target).find(s=>[114,312,163,252].includes(s.twinState))
 const result=orig(target,n)
 if(revive&&target.isDead()){target.removeState(revive.id);target.removeState(target.deathStateId());target.setHp(Math.max(1,Math.floor(target.mhp/2)));target.clearDamagePopup();target.startDamagePopup()}
 return result
})
function total(a,key){
 const local=statuses(a).reduce((sum,s)=>sum+(s.twinState===196?0:s.twinEffect.bonus[key]||0),a&&a._twinSource?derive(a).totals[key]||0:0)
 return aura(a).reduce((n,id)=>n+(parseFloat(tags[id][key])||0),local)
}
function shield(a,element){

 if(element===undefined)element=1
 return total(a,'passiveHarmRe'+('0'+element).slice(-2))
}
function passBonus(a,skill){
 let pct=0,fixed=0
 if(!a._twinSource||!skill.twinSkill)return {pct,fixed}
 const v=derive(a),id=skill.twinSkill
 for(const m of v.mod.concat(aura(a).map(i=>tags[i]))){
  for(const k of Object.keys(m)){
   const match=/^SkillPass(\d{4})(?:-(\d{4}))?$/.exec(k)
   if(!match||(match[2]?id<+match[1]||id>=+match[2]:id!==+match[1]))continue
   if(String(m[k]).includes("%"))pct+=parseFloat(m[k]);else fixed+=parseFloat(m[k])
  }
 }
 return {pct,fixed}
}
function group13(a){return statuses(a).filter(s=>s.twinEffect.group13)}
if(!w){
 for(const key of ['isCertainHit','isPhysical','isMagical'])wrap(Game_Action.prototype,key,function(orig,...args){
  if((key==='isCertainHit'||!this.Ble)&&this._subjectActorId&&this.isSkill()&&group13(this.subject()).some(s=>s.twinEffect.certain))return key==='isCertainHit'
  return orig(...args)
 })
 wrap(Game_Action.prototype,'itemCri',function(orig,target){
  const item=this.item()
  return item&&item.damage&&[1,5].includes(item.damage.type)&&group13(target).some(s=>s.twinEffect.critical)?1:orig(target)
 })
}
function amp(a,k,flat){
 let n=flat?0:statuses(a).reduce((v,s)=>v+(s.twinEffect.amps[k]||0),0),v=derive(a)
 for(const e of v.gear)if(e.detail)n+=Number(((flat?e.detail.flat:e.detail.amp)||{})[k])||0
 for(const id of v.passives){
  const raw=tags[id]['Element Amplify '+k]
  if(raw&&raw.endsWith('%')!==flat)n+=parseFloat(raw)/(flat?1:100)
 }
 return n
}
wrap(ap,'elementAmplifyRate',function(orig,k){return orig(k)+(this._twinSource?amp(this,k,false):group13(this).reduce((n,s)=>n+(s.twinEffect.amps[k]||0),0))})
if(ap.elementAmplifyNRate)wrap(ap,'elementAmplifyNRate',function(orig,k){return orig(k)+(this._twinSource?amp(this,k,true):0)})
wrap(ap,'iteratePassiveSkill',function(orig,key,cb){
 orig(key,cb)
 if(/^passive(?:ELUP|WPNM)/.test(key))return
 if(this._twinSource)for(const m of derive(this).mod)if(m[key])cb(m[key])
 if(!w&&window.$gameParty&&window.$gameActors&&$gameActors._data&&this._actorId&&$gameActors._data[this._actorId]===this)for(const id of aura(this))if(tags[id][key])cb(tags[id][key])
})
function passiveElements(a,item){
 const k='passiveELUP'+('0'+item.damage.elementId).slice(-2)
 return (a._twinSource?derive(a).mod:[]).concat(aura(a).map(id=>tags[id])).map(m=>parseFloat(m[k])).filter(Number.isFinite)
}
if(!w)wrap(Game_Action.prototype,'calcElementRate',function(orig,target){
 const n=orig(target),a=this.subject(),s=this.item()
 if(!a||!a.isActor()||!s||!s.damage)return n
 return n+passiveElements(a,s).reduce((v,x)=>v+x/100,0)
})
else wrap(Game_Action.prototype,'executeDamage',function(orig,target,n){
 const a=this.subject(),s=this.item()
 if(a&&a._twinSource&&s&&s.damage)for(const x of passiveElements(a,s))n=Math.floor(n*Math.max(0,1+x/100))
 return orig(target,n)
})
wrap(ap,'traitObjects',function(orig){
 const result=orig();if(!this._twinSource)return result
 const traits=derive(this).traits
 return traits.length?result.concat([{traits,meta:{},note:''}]):result
})
wrap(ap,'isSkillWtypeOk',function(orig,skill){
 if(orig(skill))return true
 return !!(this._twinSource&&skill.twinSkill&&sourceGear(this).some(e=>e.weapon&&e.detail&&e.detail.wtype>0&&[skill.requiredWtypeId1,skill.requiredWtypeId2].includes(e.detail.wtype)))
})
wrap(Game_Action.prototype,'applyCritical',function(orig,val){
 const a=this.subject(),result=orig(val)
 return a&&a.isActor()&&val>0?result+val*total(a,"passiveCrHarmRi")/100:result
})
wrap(Game_Action.prototype,'makeDamageValue',function(orig,target,crit){
 let n=orig(target,crit),a=this.subject(),item=this.item()
 if(!item||!item.damage||!n)return n
 const el=item.damage.elementId
 if(a&&a.isActor()&&(a._twinSource||(!w&&(aura(a).length||group13(a).some(s=>Object.keys(s.twinEffect.bonus).some(k=>/^(passiveHarmRi|SkETypeHarmRi|SkillTypesDvup)/.test(k))))))){
  const v=a._twinSource?derive(a):{ids:[],totals:{}}
  if(a._twinSource&&!ap.elementAmplifyNRate&&el>0)n+=Math.sign(n)*amp(a,el,true)
  if(n>0&&[1,5].includes(item.damage.type)){
   let mult=1+total(a,"passiveHarmRi")/100
      for(const k of item.twinTypes||[])mult+=((v.totals["SkillTypesDvup"+k]||0)+group13(a).reduce((n,s)=>n+(s.twinEffect.bonus["SkillTypesDvup"+k]||0),0))/100
   if(!w&&this.isPhysical()&&a.isStateAffected(stateMap[196]))mult+=0.1
      const bonus=passBonus(a,item)
   if(a._twinSource)for(const wt of new Set(v.gear.filter(e=>e.weapon&&e.detail).map(e=>e.detail.wtype)))mult+=total(a,"SkETypeHarmRi"+wt)/100
   if(!w&&a.isWtypeEquipped(2)&&(!a._twinSource||!v.gear.some(e=>e.weapon&&e.detail&&e.detail.wtype===2)))mult+=group13(a).reduce((n,s)=>n+(s.twinEffect.bonus.SkETypeHarmRi2||0),0)/100
   n=Math.round(n*Math.max(0,mult)*Math.max(0,1+bonus.pct/100)+bonus.fixed)
  }
 }
 if(n>0&&target&&target.isActor()&&(target._twinSource||!w)&&[1,5].includes(item.damage.type)){
  const element=el<0?1:el,pen=a&&a.isActor()?total(a,"DepassiveHarmRe"+("0"+element).slice(-2)):0
  n=Math.max(0,n-Math.round(shield(target,element)*(1-Math.min(100,pen)/100)))
 }
 return n
})
J.tw.stateHits=(a,s)=>!w&&s.twinSkill===4629&&a.isStateAffected(stateMap[576])?2:0
wrap(Game_Action.prototype,'numRepeats',function(orig){
 const n=orig(),s=this.item(),a=this.subject()
 if(!s||!s.twinSkill||!a||!a._twinSource)return n
 const v=derive(a),r=a._twinSource
 const extra=s.conditions.filter(g=>g.skill?knows(a,g.skill):v.gear.some(e=>e.weapon===g.weapon&&e.detail&&e.detail.original===g.id)).length
 return n*(s.baseHits+extra+J.tw.stateHits(a,s))
})
function targetsFor(a,s,first){
 if(s.scope===8)return a.friendsUnit().aliveMembers()
 if(s.scope===11)return [a]
 if(s.scope===2)return a.opponentsUnit().aliveMembers()
 if(s.scope>=3&&s.scope<=6)return Array.from({length:s.scope-2},()=>a.opponentsUnit().randomTarget()).filter(Boolean)
 return [first]
}
if(!w)wrap(Game_Action.prototype,'itemCri',function(orig,target){
 const skill=this.item()
 if(skill&&skill.twinSkill===2543&&target.isStateAffected(stateMap[26]))return 1
 return orig(target)
})
function chainInfo(a,s){
 const p=s.proc,r=a._twinSource,v=derive(a)
 const has=id=>knows(a,id)
 const allowed=(!p.actor||Number(r.key.split('-').pop())===p.actor)&&(!p.requires||has(p.requires))&&(!p.needs||p.needs.every(id=>v.gear.some(e=>e.weapon===p.weapon&&(e.detail?e.detail.original:e.base)===id)))
 const chance=p.boost&&p.boost.some(has)?p.boostRate:(p.chance===undefined?1:p.chance)
 const ids=p.extra.slice()
 for(const [skill,step,num] of p.optional||[])if(has(skill))for(let i=0;i<num;i++)ids.push(step)
 return {ready:allowed&&(!!p.mark||ids.length>0),chance,ids}
}
function follow(a,s){
 if(!s||!s.proc||!a||!a._twinSource)return []
 const p=s.proc,info=chainInfo(a,s)
 if(!info.ready||(info.chance<1&&Math.random()>=info.chance))return []
 if(p.mark)return [{twinMark:p.mark}]
 const ids=info.ids
 return (p.random?[ids[Math.randomInt(ids.length)]]:ids).map(id=>mapped[id]).filter(Boolean)
}

const sequences15=new WeakMap()
if(!w)wrap(Game_Action.prototype,'repeatTargets',function(orig,targets){
 const result=orig(targets),skill=this.item()
 if(skill&&skill.twinSkill===4629&&this.subject()&&this.subject()._twinSource){
  sequences15.set(this,{planned:J.tw.stateHits(this.subject(),skill)>0,hits:0})
 }else sequences15.delete(this)
 return result
})
function appendFlameHits(action,orig,a,target){
 const seq=sequences15.get(action)
 if(!seq||seq.planned||++seq.hits!==4)return
 sequences15.delete(action)
 if(!a.isStateAffected(stateMap[576])||!$gameParty.inBattle())return
 for(let i=0;i<2&&a.isAlive()&&target.isAlive();i++){
  const previous=JsonEx.makeDeepCopy(target.result())
  orig(target)
  const result=target.result()
  for(const key of ['hpDamage','mpDamage','tpDamage'])result[key]+=previous[key]
  for(const key of ['hpAffected','critical','success','used'])result[key]=result[key]||previous[key]
  if(previous.isHit()){result.missed=false;result.evaded=false}
  for(const key of ['addedStates','removedStates','addedBuffs','addedDebuffs','removedBuffs'])result[key]=Array.from(new Set(previous[key].concat(result[key])))
 }
}

wrap(Game_Action.prototype,'apply',function(orig,target){
 const main=orig(target),s=this.item(),a=this.subject()
 if(!w&&s&&s.twinSkill===4629&&a&&a._twinSource)appendFlameHits(this,orig,a,target)
 if(!w&&s&&s.twinSkill&&a&&a._twinSource&&target.result().isHit()){
  if(s.twinSkill===623&&target.isStateAffected(stateMap[55])){
   target._twinSinger=a.actorId()
   if(knows(a,624))target.addState(stateMap[56])
  }
  if(s.twinSkill===2275&&target.isStateAffected(stateMap[224]))target._twinDrain=a.actorId()
 }
 if(!s||!s.proc||this._twinFollow||!$gameParty.inBattle()||!target.result().isHit()||!a||!a.isAlive())return main
 this._twinFollow=true
 const steps=follow(a,s)
 for(const step of steps){
  if(step.twinMark){
   for(const enemy of a.opponentsUnit().aliveMembers()){
    enemy.addState(step.twinMark)
    if(enemy.isStateAffected(step.twinMark))enemy.setStateOrigin(step.twinMark,a)
   }
   continue
  }
  const act=new Game_Action(a,true);act._twinFollow=true;act.setSkill(step.id)
  for(const other of act.repeatTargets(targetsFor(a,step,s.proc.randomTarget?a.opponentsUnit().randomTarget():target))){
   if(!other||other.isDead()||!a.isAlive())continue
   const prev=other===target?JsonEx.makeDeepCopy(other.result()):null
   act.apply(other)
   const result=other.result()
   if(prev){
    for(const key of ['hpDamage','mpDamage','tpDamage'])result[key]+=prev[key]
    for(const key of ['hpAffected','critical','success'])result[key]=result[key]||prev[key]
    result.missed=false;result.evaded=false
    for(const key of ['addedStates','removedStates','addedBuffs','addedDebuffs','removedBuffs'])result[key]=Array.from(new Set(prev[key].concat(result[key])))
   }
   if(J.test)J.log('FOLLOW',s.twinSkill,step.twinSkill,other.name(),result.hpDamage)
  }
 }
 return main
})
if(!w){
 const st=id=>stateMap[id]
 wrap(Game_Battler.prototype,'regenerateHp',function(orig){
  const ans=orig()
  if(!$gameParty.inBattle()||!this.isAlive())return ans
  for(const s of statuses(this))if(s.twinEffect.regen)this.gainHp(s.twinEffect.regen)
  if(this.isStateAffected(st(185))){const origin=this.stateOrigin(st(185))||this;this.gainHp(Math.round(origin.mat*5))}
  const singer=$gameActors._data[this._twinSinger],drain=$gameActors._data[this._twinDrain]
  if(singer&&this.isStateAffected(st(55)))this.gainHp(Math.round(singer.mat*5))
  if(drain&&drain!==this&&drain.isAlive()&&this.isStateAffected(st(224))){
   const amount=Math.max(0,Math.ceil(drain.mat*5*this.elementRate(6)))
   drain.gainHp(amount);this.gainHp(-amount)
   if(this.isDead())this.performCollapse()
  }
  return ans
 })
 wrap(Game_BattlerBase.prototype,'paramPlus',function(orig,k){
  let n=orig(k)
  if(!this._states)return n
  for(const s of statuses(this))n+=s.twinEffect.fixed[k]||0



  return n
 })
 wrap(Game_Action.prototype,'makeDamageValue',function(orig,target,crit){
  let n=orig(target,crit),a=this.subject(),item=this.item()
  if(!item||!item.damage||n<=0||![1,5].includes(item.damage.type))return n
  if(a&&a._states){
   const stacks=a._twinSource?0:[292,293].filter(id=>a._states.includes(st(id))).length
   n*=1+stacks*0.1
   if(crit)n*=1+stacks*0.1+(!a._twinSource&&a._states.includes(st(296))?0.35:0)
   if(!a._twinSource&&item.damage.elementId===7&&a._states.includes(st(352)))n*=2
  }
  if(target._states&&target._states.includes(st(291)))n=Math.max(0,n-750)
  return Math.round(n)
 })
}
if(w)wrap(Game_BattlerBase.prototype,'paramPlus',function(orig,k){
 return statuses(this).reduce((v,s)=>v+(s.twinEffect.fixed[k]||0),orig(k))
})
const specialNames={79:'凯旋 · 胜利恢复生命和魔法 20%',513:'凯旋 · 胜利恢复生命和魔法 30%',595:'凤凰 · 胜利恢复生命和魔法 20%',102:'吞没者 · 消耗魔法后回复三倍生命',250:'魔法盾 · 魔法抵消 30% 生命伤害'}
function special(a,id){return !!(a&&a._twinSource&&derive(a).special.includes(id))}
function victory(a){
 if(!a||!a._twinSource||!a.isAlive())return
 for(const id of derive(a).special){
  const rate=({79:0.2,513:0.3,595:0.2})[id]
  if(rate){a.gainHp(Math.ceil(a.mhp*rate));a.gainMp(Math.ceil(a.mmp*rate))}
 }
}
wrap(Game_Unit.prototype,'processStateEval',function(orig,type){
 const result=orig(type)
 if(this===$gameParty&&type==='victory')for(const a of this.allMembers())victory(a)
 return result
})
function triggerTag(k,chance){
 if(w)return null
 const m=/^(RecPushState|PushState|PushsubState)(\d+)(?:_\d+)?$/.exec(k)
 if(!m)return null
 const state=$dataStates[stateMap[+m[2]]]
 if(!state)return null
 return {state:state.id,name:state.name,chance:Number(chance),heal:m[1]==='RecPushState',self:m[1]==='PushsubState'}
}
function triggers(a,heal){
 if(w||!a||!a.isActor()||!a._twinSource)return []
 const mods=derive(a).mod.concat(aura(a).map(k=>tags[k])),out=[]
 for(const m of mods)for(const k of Object.keys(m)){
  const entry=triggerTag(k,m[k])
  if(entry&&entry.heal===heal)out.push(entry)
 }
 return out
}
function blessings(a){return triggers(a,true)}
function hitStates(a){return triggers(a,false)}
function applyTriggered(a,target,list){
 for(const b of list)if(Math.random()*100<b.chance){
  const recipient=b.self?a:target
  recipient.addState(b.state)
  if(recipient.isStateAffected(b.state))recipient.setStateOrigin(b.state,a)
 }
}

if(!w){
 wrap(ap,'paySkillCost',function(orig,s){
  const start=this.mp,result=orig(s)
  if(start>this.mp&&$gameParty.inBattle()&&this.isAlive()&&special(this,102)){
   const saved=this._result;this._result=new Game_ActionResult();try{this.gainHp(Math.ceil((start-this.mp)*3));if(!Array.isArray(this._damagePopup))this.clearDamagePopup();this.startDamagePopup()}finally{this._result=saved}
  }
  return result
 })
 wrap(Game_Action.prototype,'executeHpDamage',function(orig,target,n){
  const a=this.subject(),s=this.item()
  if($gameParty.inBattle()&&target.isAlive()){
   if(n>0){
    for(const buff of statuses(target)){
     if(n<=0||![332,361].includes(buff.twinState))continue
     const exempt=buff.twinState===361?3:11
     const elements=this.getItemElements?this.getItemElements():[s.damage.elementId]
     if(!elements.includes(exempt))n=0
     target.removeState(buff.id)
    }
    if(n>0&&s&&(s.twinSkill||this.isAttack())&&[1,5].includes(s.damage.type))applyTriggered(a,target,hitStates(a))
    if(n>0&&special(target,250)){
     const cost=Math.min(target.mp,Math.floor(n*0.3))
     if(cost>0){target.gainMp(-cost);n-=cost}
    }
   }else if(n<0&&s&&s.twinSkill&&s.damage.type===3){
    applyTriggered(a,target,blessings(a))
   }
  }
  return orig(target,n)
 })
}
Object.assign(J.tw,{specialNames,blessings,hitStates,triggerTag,victory})

function eventTag(k,chance){
 if(w)return null
 const m=/^(StartWTPushState|StartAEPushState|CriticalPushStateTa|CriticalPushStateSu)(\d+)(?:_\d+)?$/.exec(k)
 if(!m||!stateMap[+m[2]])return null
 const state=$dataStates[stateMap[+m[2]]]
 if(!state)return null
 const mode=({StartWTPushState:'队友全体',StartAEPushState:'敌方全体',CriticalPushStateTa:'目标',CriticalPushStateSu:'自身'})[m[1]]
 return {mode,critical:m[1].startsWith('Critical'),state:state.id,name:state.name,chance:+chance}
}
function eventsFor(a,crit){
 if(w||!a||!a._twinSource)return []
 const results=[]
 for(const mod of derive(a).mod)for(const k of Object.keys(mod)){
  const info=eventTag(k,mod[k])
  if(info&&info.critical===crit)results.push(info)
 }
 return results
}
function applyGroup(actor,party,enemies,roll){
 if(!actor||!actor.isAlive()||!actor._twinSource)return
 for(const e of eventsFor(actor,false)){
  if(roll()*100>=e.chance)continue
  for(const t of e.mode==='队友全体'?party:enemies){
   if(!t||!t.isAlive())continue
   t.addState(e.state)
   if(t.isStateAffected(e.state))t.setStateOrigin(e.state,actor)
  }
 }
}
if(!w){
 wrap(BattleManager,'startBattle',function(orig){
  const value=orig()
  const party=$gameParty.battleMembers().slice(),enemies=$gameTroop.members().slice()
  for(const actor of party)applyGroup(actor,party,enemies,Math.random)
  if(J.test)J.log('TEAM09',party.length,enemies.length)
  return value
 })
 wrap(Game_Action.prototype,'executeHpDamage',function(orig,target,n){
  const a=this.subject()
  if($gameParty.inBattle()&&a&&a._twinSource&&this.isSkill()&&target.isAlive()&&target.result().critical&&n>0){
   for(const e of eventsFor(a,true)){
    const t=e.mode==='自身'?a:target
    t.addState(e.state)
    if(t.isStateAffected(e.state))t.setStateOrigin(e.state,a)
   }
  }
  return orig(target,n)
 })
}
if(!w){
 const has13=(a,id)=>!!(a&&a._states&&a._states.includes(stateMap[id]))
 for(const method of ['skillMpCost','skillTpCost'])wrap(Game_BattlerBase.prototype,method,function(orig,skill){
  const cost=orig(skill)
  return has13(this,540)?Math.max(0,Math.floor(cost*0.75)):cost
 })
 if(Game_Battler.prototype.lifeSteal){
  const stealing=new WeakSet()
  wrap(Game_Battler.prototype,'lifeSteal',function(orig,...args){
   if(!has13(this,528)||stealing.has(this))return orig(...args)
   stealing.add(this)
   try{return orig(...args)}finally{stealing.delete(this)}
  })
  wrap(Game_Battler.prototype,'gainHp',function(orig,n){
   return orig(n>0&&stealing.has(this)?Math.floor(n*0.2):n)
  })
 }
 wrap(Game_Action.prototype,'executeHpDamage',function(orig,target,n){
  if(n>0&&$gameParty.inBattle()&&target.isAlive()&&has13(target,555)){
   const holder=target.friendsUnit().aliveMembers().find(m=>m!==target&&has13(m,556))
   if(holder){
    holder.gainHp(-Math.ceil(n/2));holder.startDamagePopup()
    if(holder.isDead())holder.performCollapse()
    n=0
   }
  }
  if(n>0&&has13(target,237)&&target.isAlive())n=Math.min(n,Math.max(0,target.hp-1))
  return orig(target,n)
 })
}

Object.assign(J.tw,{eventTag,eventsFor,applyGroup})

J.tw.chainInfo=chainInfo
J.tw.follow=follow

Object.assign(J.tw,{isOff,keyFor,migrateOff,starting,passBonus,tags,notes,aura,mapped,gear:sourceGear,passives:a=>derive(a).passives,bonuses:a=>derive(a).bonuses,shield,derive,amp})
})(Journey)
