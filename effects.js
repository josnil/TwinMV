(function(J){
const {wrap,w}=J.tw
const {equipAttack22={},attackRules22={},disabled22=[],suitBook,dict,medians,order,stateMap,notes,extra,innate}=JSON.parse(require('fs').readFileSync(require('path').join(J.base,'rules.json'),'utf8'))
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
  // Append after the existing imported states, leaving saved IDs unchanged.
  if(w&&!stateMap[485]){
   const id=$dataStates.length
   stateMap[485]=id
   $dataStates.push(Object.assign(JsonEx.makeDeepCopy($dataStates[extra[0].id]),{
    id,name:'神灵赐福',iconIndex:64,twinState:485,traits:[],removeAtBattleEnd:true,
    twinEffect:{fixed:{2:50,3:40,4:50,5:40},bonus:{},amps:{},regen:0}
   }))
  }
  // Keep every earlier save ID (including 485) stable.
  function visitorState(k,name,turns,traits,fixed={},amps={}){
   if(stateMap[k])return
   const id=$dataStates.length
   stateMap[k]=id
   $dataStates.push(Object.assign(JsonEx.makeDeepCopy($dataStates[extra[0].id]),{
    id,name,iconIndex:64,twinState:k,traits,removeAtBattleEnd:true,
    minTurns:turns||1,maxTurns:turns||1,autoRemovalTiming:turns?2:0,
    twinEffect:{fixed,amps,bonus:{},regen:0}
   }))
  }
  if(w){
   visitorState(566,'飞雷神暴击',1,[{code:22,dataId:2,value:.1}])
   visitorState(629,'决斗艺术',0,[],{2:200},{1:.35})
   visitorState(552,'风灵',3,[],{6:20},{6:.1})
   visitorState(345,'特效判断',1,[])
  }else{
   visitorState(123,'连斩术',5,[{code:34,dataId:0,value:1}])
   visitorState(266,'凝神',0,[])
  }

  const crit26=value=>[{code:22,dataId:2,value}]
  if(w){
   visitorState(437,'杀意',0,crit26(.1))
   visitorState(456,'淘气',1,[1,4].map(dataId=>({code:22,dataId,value:.2})))
   visitorState(467,'南拳北腿暴击',0,crit26(.2))
   visitorState(471,'风之气息',2,[],{6:10})
   visitorState(481,'绿帽加成',2,[],{4:50})
   visitorState(499,'满弦射击暴击',0,crit26(.7))
   visitorState(500,'绿帽加成',2,crit26(.3))
   visitorState(525,'风之气息',2,[],{6:20})
   visitorState(561,'不灭金身',1,[{code:14,dataId:1,value:1}])
   visitorState(616,'绿色魔力',0,[],{},{6:.5})
   for(const k of [509,642,643])visitorState(k,'回血',0,[])
  }else{
   visitorState(30,'眩晕（鬼神连环击）',2,[])
   $dataStates[stateMap[30]].restriction=4
   for(const k of [39,73])visitorState(k,'暴击增幅',0,crit26(.5))
   visitorState(40,'神光斩',0,[],{4:100})
   visitorState(76,'狂风法杖敏捷',2,[],{6:30})
   visitorState(85,'风动',3,[],{4:75})
   visitorState(101,'雷电印记',2,[],{2:-20,3:-20,4:-20,5:-20,6:-20,7:-20})
   visitorState(105,'神圣护盾',3,[])
   visitorState(106,'霸道真气',0,[])
   visitorState(108,'三昧真火',0,[])
   visitorState(109,'追击',0,[])
   visitorState(437,'杀意',0,crit26(.1))
   visitorState(467,'南拳北腿暴击',0,crit26(.2))
   visitorState(571,'火烈盾',3,[],{},{2:.2})
   for(let i=1;i<=9;i++)$dataStates[stateMap[571]].twinEffect.bonus['passiveHarmRe0'+i]=500
   visitorState(572,'激光电影',3,[],{4:75,6:100},{5:.2})
  }

  if(w){
   visitorState(445,'火焰之力IV',150,[],{},{2:.35})
   visitorState(207,'吞噬反转',0,[])
   // Skill 909 specifies a regeneration callback, with no native duration.
   visitorState(9090,'火球术·吸取',0,[])
  }
  for(let id of order.concat(Object.keys(attackRules22).filter(k=>!dict[k]))){
   const o=dict[id]||attackRules22[id],template=$dataSkills[w?9:133]
   const s=Object.assign(JsonEx.makeDeepCopy(template),o,{id:$dataSkills.length,twinSkill:+id,iconIndex:o.stypeId===1?64:76,description:'【异界】'+o.description})
   if(/^A+$/.test(sweeps25.get(+id)||hostile26.get(+id)||''))s.scope=2
   // YEP Target Core processed the host template before the imported scope was assigned.
   if(DataManager.makeRandomTargets)DataManager.makeRandomTargets(s)
   s.cooldown={};if(o.twinCD)s.cooldown[s.id]=o.twinCD
   if(o.twinSteal&&s.lifeSteal)s.lifeSteal.hpRate=o.twinSteal/100
   $dataSkills.push(s);mapped[id]=s
  }
 }
 return ok
})
const ap=Game_Actor.prototype
function active(a){const r=a._twinSource;return r?Array.from(new Set(available(a).map(id=>mapped[id]).filter(s=>s&&!s.internal22&&!denied22.has(s.twinSkill)))):[]}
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

// Only foreign equipment is filtered. Preserve the original instance and its off flag.
const invalidPrefixes=new Set([1422, 1427, 1428, 1429, 1432, 1433, 1434, 1451, 1453, 1459, 1461, 1463, 1465, 1466, 1467, 1468, 1469, 1687, 1694, 1710])
const sourceId=e=>Number(e.detail?.original||e.base||e.id)
const disabledGear=e=>!w&&!!e?.weapon&&invalidPrefixes.has(sourceId(e))
const drinkGlove=e=>!w&&e&&!e.weapon&&sourceId(e)===632
const missingTiers=[{"4":[3],"42":[4],"44":[1],"45":[1],"46":[1],"48":[1],"49":[1],"50":[1],"51":[1],"52":[1],"66":[1],"84":[2,4],"97":[1],"98":[1],"99":[2],"101":[3],"107":[4,8],"127":[3,5],"128":[2,4],"129":[2,4],"130":[2,4],"131":[2,4],"132":[2,4],"133":[5],"134":[1],"136":[3],"137":[2],"154":[1]},{"37":[1],"79":[2,4],"99":[2],"138":[1]}][w]
const missingTier=(id,min)=>!!missingTiers[id]?.includes(Number(min))
const gearLimits=()=>{
 const lines=['跨界装备说明    ·    来源：'+(w?'大千世界':'再刷一把')]
 if(!w){
  lines.push('以下武器缺少随机词条模板，跨界时整件禁用，原世界仍可使用。')
  for(const id of invalidPrefixes)lines.push('    #'+id+'    '+J.tw.itemName(true,id))
  lines.push('麦克莱恩的饮魔手套    ·    跨界不提供击杀回魔。')
 }
 lines.push('以下档位在来源游戏中缺少可用部件，无法凑齐。其他档位不受影响。')
 for(const [id,tiers] of Object.entries(missingTiers))
  for(const n of tiers)lines.push('    #'+id+'    '+suitBook[id].name+'    ·    '+n+' 件档    缺少部件')
 return lines
}
Object.assign(J.tw,{disabledGear,drinkGlove,missingTier,gearLimits})
const ryoma=a=>w===1&&a._twinSource?.key?.split('-').pop()==='19'
if(w){
 wrap(ap,'isDualWield',function(orig){return ryoma(this)||orig()})
 wrap(ap,'equipSlots',function(orig){
  const slots=orig()
  if(!ryoma(this)||slots[1]!==2)return slots
  const copy=slots.slice();copy[1]=1;return copy
 })
}
function sourceGear(a){
 const r=a._twinSource
 if(!r)return []
 const slots=(a._twinSlots||[]).slice(),used=[]
 if(ryoma(a)&&slots[1]===2)slots[1]=1
 return r.gear.filter(e=>{
  if(!e||disabledGear(e)||J.tw.required(e,a)>a.level||e.slot<1||e.slot>14)return false
  // A carried two-handed weapon must not force-remove an existing host offhand.
  if((e.traits||[]).some(t=>t.code===54&&slots.some((slot,i)=>slot===t.dataId&&a._equips[i]?.object())))return false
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
// Keep host state and local weapon overrides ahead of carried equipment.
// Never cache a visitor's attack across an F6 swap.
wrap(ap,'attackSkillId',function(orig){
 const native=orig()
 if(!this._twinSource||native!==1)return native
 for(const e of sourceGear(this)){
  const id=equipAttack22[(e.weapon?'w':'a')+(e.detail?.original||e.base||e.id)]
  if(id&&mapped[id]&&!denied22.has(id))return mapped[id].id
 }
 return native
})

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
   const factor=!w&&J.tw.item22?.(e)?.level?.[k]
   const p=(e.params[k]||0)+(factor?factor*(this._twinAnchor?J.tw.sourceLevel16(this):r.level):0)
   if(!e.weapon||!e.detail||p<=0)return sum+p
   const key='passiveWPNM'+('0'+e.detail.wtype).slice(-2)
   return sum+p+derive(this).mod.reduce((v,m)=>v+(!m[key]?0:m[key].endsWith('%')?Math.floor(p*parseFloat(m[key])/100):parseFloat(m[key])),0)
  },0)
  return local+Math.round(base*(ratio-1)+base*ratio*(gear+(r.plus[k]||0))/raw)
 }finally{busy.delete(this)}
})
const tags=JSON.parse(require('fs').readFileSync(require('path').join(J.base,'tags.json'),'utf8'))
// Source tags omitted by the legacy importer. Both games use identical IDs here.
const grants24={315:{passiveEWPN08:'1'},316:{passiveEWPN11:'1'},587:{passiveEARM03:'1'},641:{passiveEWPN12:'1'},125:{passiveELUP10:'20%'},865:{passiveELUP10:'10%'},1037:{passiveELUP10:'15%'}}
if(w)for(const [id,m] of Object.entries(grants24))tags[id]={...tags[id],...m}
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
   if(t.code===42&&[1,2].includes(t.dataId)){traits.push({...t,dataId:3-t.dataId});continue}
   if(t.code===43){skills.add(t.dataId);continue}
   if([21,22,23,32,33,34,53,54,61,62,64].includes(t.code)||([11,31].includes(t.code)&&t.dataId<=10)){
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
  for(const k of b.states||[])if(suitRates[k]||(w?[513,518,595,696,697,546]:[79,102,250,50,97,559,544]).includes(+k))special.add(+k)
  for(const k of b.states||[])if((w?[477,634]:[41,400,598]).includes(+k)&&!stateMap[k])bonusStates.add(+k)

  for(const k of b.skills){bonuses.add(Number(k));skills.add(Number(k))}
  for(const k of b.states||[])if(stateMap[k])states.push(stateMap[k])
  for(const k of b.resist||[])if(stateMap[k])resist.push(stateMap[k])
 }
 for(const id of new Set(resist))traits.push({code:14,dataId:id,value:1})
 for(const id of new Set(states))if(!resist.includes(id)&&$dataStates[id])traits.push(...$dataStates[id].traits.filter(t=>[11,13,14,21,22,23,31,32,33,34,61].includes(t.code)))
 if(w&&special.has(699))traits.push({code:22,dataId:2,value:.2})
 if(w&&special.has(518)&&!stateMap[518])traits.push({code:11,dataId:1,value:1.35})
 for(const k of bonusStates)traits.push({code:34,dataId:0,value:w&&k===477?2:1})
 const learned=new Set((r.learned||[]).concat(innate[r.key.split("-").pop()]||[]))
 for(const s of r.skills){
  if((notes[s.id]&&notes[s.id].share)||blocked.has(s.id)||/^(套装|装备[:：]|羁绊|觉醒)/.test(s.name))continue
  if(learned.has(s.id)||mapped[s.id])skills.add(s.id)
 }
 if(w)for(const id of [41,116,125,135,170,315,316,425,587,641,865,1037])if(learned.has(id)&&!blocked.has(id))skills.add(id)
 if(!w)for(const id of [4946,4947,4948,4949])if(learned.has(id)&&!blocked.has(id))skills.add(id)
 for(const id of denied22)skills.delete(id)
 const form=formation20(a)
 if(form){
  // The saved rotation is local to this visitor. Replace the previous school as a unit.
  for(const id of schools20)skills.delete(id)
  for(const id of form.ids)skills.add(id)
 }
 for(const id of skills)if(notes[id])for(const k of notes[id].links)skills.add(k)
 const extras=[]
 if(!w&&J.tw.item22){
  for(const e of gear){const m=J.tw.item22(e);if(m)extras.push(m)}
  for(const id of skills){const m=J.tw.skill22(id);if(m)extras.push(m)}
  // Equipment tags use source IDs. Skill tags already compiled into tags.json
  // must not be granted again under a local or untranslated state number.
  for(const x of extras)if(x.permissions){
   const granted={}
   for(const key of Object.keys(x.permissions)){
    const match=/^passiveSTREG(\d+)$/.exec(key)
    if(match&&!stateMap[+match[1]])continue
    const local=match?'passiveSTREG'+String(stateMap[+match[1]]).padStart(4,'0'):key
    if(!mod.some(m=>m[local])&&![...skills].some(id=>tags[id]?.[local]))granted[local]='1'
   }
   if(Object.keys(granted).length)mod.push(granted)
  }
 }
 if(w&&bonuses.has(624))traits.push({code:34,dataId:0,value:1})
 if(w&&bonuses.has(899))mod.push({passiveWPNM11:'30'})
 const passives=[]
 for(const id of skills)if(tags[id]){passives.push(id);mod.push(tags[id])}
 const totals={}
 for(const m of mod)for(const k of Object.keys(m))totals[k]=(totals[k]||0)+(parseFloat(m[k])||0)
 const v={r,gear,extras,blocked,special:Array.from(special),extraStats,thresholds,bonuses:Array.from(bonuses),ids:Array.from(skills),passives,mod,totals,traits}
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
 const revive=n>0&&target.isAlive()&&$gameParty.inBattle()&&statuses(target).find(s=>[114,312,163,252,432,319,329,492].includes(s.twinState))
 const result=orig(target,n)
 if(revive&&(target.hp<=0||target.isDead())){target.removeState(revive.id);target.removeState(target.deathStateId());target.setHp(Math.max(1,Math.floor(target.mhp/(revive.twinState===329?1:2))));target.clearDamagePopup();target.startDamagePopup()}
 return result
})
function total(a,key){
 const local=statuses(a).reduce((sum,s)=>sum+(s.twinState===196?0:s.twinEffect.bonus[key]||0),a&&a._twinSource?derive(a).totals[key]||0:0)
 return aura(a).reduce((n,id)=>n+(parseFloat(tags[id][key])||0),local)
}
function shield(a,element){

 if(element===undefined)element=1
 return (adapted.get(a)?.has(element)&&special(a,544)?2000:0)+total(a,'passiveHarmRe'+('0'+element).slice(-2))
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
 if(/^passiveELUP/.test(key)||(!w&&/^passiveWPNM/.test(key)))return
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
 if(orig(skill)||(!w&&skill.twinSkill&&this._twinSource&&J.tw.universal22(this)))return true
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
 const mud=!w&&s.twinSkill===786&&(v.bonuses.includes(801)||(gear26(a,943)&&gear26(a,944)))
 return n*(s.baseHits+extra+J.tw.stateHits(a,s)+(mud?1:0))
})
// Actions with a normal target followed by a party-wide hit keep that order.
// Source action sequences, keyed by the visiting skill ID. T = selected target, A = living opponents.
// Offensive enemy scripts refer to the original player party as "actors".
// Imported actors must keep the same hostile relationship, never target allies.
const hostile26=new Map()
for(const [pattern,ids] of (w?[
 ['AAAAAA',[1019,1654,1656,1739]],['AAAAA',[1021,1655,1657,1928]],['AAAA',[373]],
 ['A',[177,1386,1387]],['TA',[1249,1703,1706,1736,1744]]
]:[
 ['AAAAA',[961,970,978,1917,1991,1992,2446,2654,2661,2909,3055,3174,4009,4271,4329,4418,4435,771,3048]],
 ['AAAA',[4339]],['A',[2991,3004,3013,4352,4362]],['TA',[874,979,1300,2911,3887,4348,3009]]
]))for(const id of ids)hostile26.set(id,pattern)

const sweeps25=new Map()
function sweep25(pattern,ids){for(const id of ids)sweeps25.set(id,pattern)}
if(w){
 sweep25('AAAAA',[198,1002,1020,1661])
 sweep25('AAAAAA',[378,379,1017,1660,1856])
 sweep25('AAAAAAAA',[1007,1030])
 sweep25('A',[1415,1875])
 sweep25('TA',[439,636,1060,1110,1114,1245,1396,1595,1794,1862,1955])
 sweep25('TAAA',[1953])
}else{
 sweep25('A',[504,2124,2260,2291,2341,2429,3303,3621,4624,4738,4739,1229,3287,1055,3206])
 sweep25('AAAAA',[821,2843,4719])
 sweep25('AAAAAA',[2842])
 sweep25('TA',[263,653,1279,2609,2611,2840,3632,3886,4619,4653,4747])
 sweep25('TTA',[2639])
 sweep25('TAAAAA',[2846])
 sweep25('TTAA',[4461,4460])
}
const speed25=new Set(w?[311,802,1579]:[121,491,1226,1358,2121,4592,4694])
const flame25=new Set(w?[]:[656,754,756,758,760,3668,3670,3672])
const plans25=new WeakMap()
function sequence25(a,id,target){
 const has=k=>knows(a,k),on=(b,k)=>b.isStateAffected(stateMap[k])
 const pattern=sweeps25.get(id)||hostile26.get(id)
 if(speed25.has(id))return (w||id!==4694?a.agi:a.atk)>target.agi?'TTT':'TT'
 if(w){
  if([1310,1311,1392,1474].includes(id))return gear26(a,937)?'TTTT':on(target,354)?'TTT':'T'
  if(id===1569)return on(target,627)?'TT':'T'
  if(id===1325)return on(target,555)?'TTTTT':on(target,554)?'TTT':on(target,553)?'TT':''
  if([1306,1309,1394].includes(id)){
   const armor=k=>derive(a).gear.some(e=>!e.weapon&&sourceId(e)===k)
   return 'T'+(armor(935)?'T':'')+(armor(936)?'A':'')
  }
 }else{
  if([1274,1275,1277,1284].includes(id))return 'TTTTT'
  if(id===956||id===995)return [1568,1569,1570].every(k=>gear26(a,k))?'TTTT':'TT'
  if(id===790)return 'T'
  if(flame25.has(id))return on(target,20)?'TTT':'T'
  if(id===954||id===1049)return on(target,16)?'TT':'T'
  if(id===2613)return 'T'+(has(3586)?'T':'')+(on(a,266)?'TT':'')
  if(id===3286||id===3287||id===3288)return (id===3287?'A':'T').repeat(on(a,368)?2:1)
  if(id===3291||id===3296)return 'T'.repeat(3+Number(on(a,368))+Number(has(3292))+Number(has(3294)))
  if(id===1055||id===3206)return has(id===1055?1059:3209)?'AA':'A'
  if([1098,1102].includes(id))return 'TTT'+(has(1099)?'TT':'')+(has(3967)?'AA':'')
  if([1212,1218,4654].includes(id))return has(1270)?'TAA':'TA'
  if([2067,3130,3131].includes(id))return has(4485)?'TTTTTAA':'TTTTT'
  if(id===2430)return has(2361)?'AAA':'TTT'
  if(id===2704||id===2709)return has(2701)?'TTTTAA':'TTTT'
  if(id===3306)return 'T'+(has(3309)?'T':'')+(has(3311)?'TT':'')+(has(4566)?'TA':'')
  if([3644,3650,4324].includes(id))return 'ATT'+(has(3640)?'T':'')+(has(3940)?'T':'')
  if(id===3657)return has(4525)?'TA':'T'
  if(id===4905)return has(4890)?'TTAA':'TTA'
 }
 return pattern
}
wrap(Game_Action.prototype,'repeatTargets',function(orig,targets){
 const s=this.item(),a=this.subject(),id=s?.twinSkill
 if(!id||!a?._twinSource||!targets?.[0])return orig(targets)
 const seq=sequence25(a,id,targets[0])
 if(seq==null)return orig(targets)
 // Preserve host repeat bonuses without repeating the old flat hit count.
 const unit=s.baseHits+s.conditions.filter(c=>c.skill?knows(a,c.skill):derive(a).gear.some(e=>e.weapon===c.weapon&&e.detail?.original===c.id)).length
 const copies=Math.max(1,Math.round(this.numRepeats()/Math.max(1,unit)))
 const all=a.opponentsUnit().aliveMembers(),list=[]
 const burns=new Set(),seen=new Set()
 for(let i=0;i<copies;i++){
  if(flame25.has(id)){
   for(const b of targets){
    list.push(b)
    if(seen.has(b)||b.isStateAffected(stateMap[20]))list.push(b,b)
    burns.add(list.length);seen.add(b)
   }
  }else if(id===3288&&!w){
   for(const b of targets)for(const k of seq)list.push(b)
  }else for(const k of seq)list.push(...(k==='A'?all:targets))
 }
 plans25.set(this,{id,left:list.length,seq,first:true,burns,index:0})
 return list
})
wrap(Game_Action.prototype,'apply',function(orig,target){
 const plan=plans25.get(this),a=this.subject(),id=this.item()?.twinSkill
 if(!plan||plan.id!==id||!a?._twinSource)return orig(target)
 const add=(b,k)=>{if(b.isAlive()){b.addState(stateMap[k]);if(b.isStateAffected(stateMap[k]))b.setStateOrigin(stateMap[k],a)}}
 if(plan.first){
  plan.first=false
  if(w&&id===1325){
   if(plan.seq.length===5)add(a,566)
   for(const k of [553,554,555])if(target.isStateAffected(stateMap[k]))target.removeState(stateMap[k])
  }
  if(w&&(id===439||id===1060))add(a,345)
  if(!w){
   if((id===1098||id===1102)&&knows(a,1097))for(const b of a.friendsUnit().aliveMembers())add(b,110)
   if((id===2704||id===2709)&&knows(a,2701))add(a,277)
   if(id===4460&&knows(a,1202))add(a,121)
   if([656,1212,1218,4654].includes(id)&&knows(a,1210))add(a,122)
   if([1226,1229,2121].includes(id)&&knows(a,1230))add(a,123)
   if(id===954||id===2260)add(a,345)
  }
 }
 const value=orig(target)
 if(plan.burns.has(++plan.index))add(target,20)
 if(--plan.left===0){
  plans25.delete(this)
  if(w&&[1306,1309,1394].includes(id)&&plan.seq.endsWith('A'))add(a,552)
  if(!w&&id===2430){add(a,234);add(a,235)}
  if(w&&id===1579&&plan.seq==='TTT')add(a,629)
  if(!w&&(id===2609||id===2611))add(a,266)
  if(!w&&id===2613)a.removeState(stateMap[266])
 }
 return value
})

// Native state and resource commands. Only imported actions get a plan.
const commands26=new Map(),pending26=new WeakMap()
function grant26(ids,k,gate=0,who='user',end=false){
 for(const id of ids){
  if(!commands26.has(id))commands26.set(id,[])
  commands26.get(id).push({k,gate,who,end})
 }
}
const special26=new Set(w?[1816,1817,1245,1396,1955,556,558,746,791,661,896,898,1178,1619,1923,1310,1311,1392,1474,1483,1485,1486,1503,1504,1675,1874,1875,1890]:[1180,2840,692,2815,2904,2992,4261,1212,1218,4654,2611,2704,2709,793,956,995,2617,365,401,402,1804,1805,438,448,456,787,788,790,164,515,1065,1067,1068,1073,1265,4278,1083,1086,1223,1311,3882])
if(w){
 grant26([607,609,751,753],456)
 grant26([685],471);grant26([775],481);grant26([780],500)
 grant26([995,997,1160],509);grant26([1716],642);grant26([1717],643)
 grant26([1101,1557],525);grant26([1440],561,0,'party')
 grant26([1416],600,0,'user',true)
}else{
 grant26([107,138,143,275,280,283,360,615,784,948,987,1004,1211,1215,1216,1219,1220,1952,1963,1984,2488,2489,3664,3676,4109,4122],122,1210)
 grant26([1232,1244,1223],123,1230)
 grant26([2729,2733,2738,2756,3888,2726,2731,2734,2735,2741],285,2736)
 grant26([1199,1206,4223,1200,1205],121,1202)
 grant26([1103,1104,2780,2922,1094,1095],110,1097,'party')
 grant26([1009,1013,1014,1016,1017],101,1015,'target')
 grant26([1060,4257,4413,4641,4658],105)
 grant26([1120,1122,3247,1118,1123],115,1121,'target',true)
 grant26([1170,1173,1172],116,1168,'target')
 grant26([3246],358,3249,'target')
 grant26([787,788,966,1005,1031,1043,1955,1966,3765,3973,4238,951,965,1288],76)
 grant26([1955,1966],118)
 grant26([1108,1109],111,1110,'target',true)
 grant26([2702,2703],277,2701)
 grant26([286],471);grant26([2066],194,0,'party')
 grant26([163],16,3377,'target',true)
 grant26([4133],572);grant26([4139],572,0,'party')
 grant26([4135,4645],571);grant26([4138],437)
 grant26([1274,1275,1277,1284],126,0,'target',true)
 grant26([4737],607,0,'user',true)
 grant26([2358,2370],234,0,'user',true);grant26([2358,2370],235,0,'user',true)
}
const gear26=(a,id,weapon=false)=>derive(a).gear.some(e=>!!e.weapon===weapon&&sourceId(e)===id)
wrap(Game_Action.prototype,'repeatTargets',function(orig,targets){
 const id=this.item()?.twinSkill,a=this.subject()
 if(!w&&(id===1172||id===2089)&&a?._twinSource){
  const wounded=a.friendsUnit().aliveMembers().filter(x=>x.hp<x.mhp).sort((x,y)=>(y.mhp-y.hp)-(x.mhp-x.hp)).slice(0,3)
  if(wounded.length){
   while(wounded.length<3)wounded.push(wounded[0])
   targets=wounded
  }
 }
 const list=orig(targets) // visitor targets
 if(id&&a?._twinSource&&targets?.length){
  const all=()=>a.opponentsUnit().aliveMembers()
  if(w?id===1475:[2428,2432,3651].includes(id)){
   if(id===3651&&!knows(a,4525))return list
   return list.flatMap(b=>id===2428||id===2432?all():[b,...all()])
  }
  if(!w){
   if(id===4629&&knows(a,4631))list.splice(4,0,...all())
   if(id===4471||id===4472)for(let i=0;i<4;i++)list.push(...all())
  }
 }
 if(!id||!a?._twinSource||(!commands26.has(id)&&!special26.has(id)))return list
 const counts=new Map()
 for(const b of list)counts.set(b,(counts.get(b)||0)+1)
 pending26.set(this,{id,counts,i:0,n:list.length})
 return list
})
function add26(b,k,a){
 const state=stateMap[k]
 if(!state||!b.isAlive())return
 b.addState(state)
 if(b.isStateAffected(state))b.setStateOrigin(state,a)
}
// Delay command 339 until the parent action is done. queueForceAction() clears
// the active target list in this engine and would silently truncate a combo.
const follow27=new WeakMap()
let root27=null
function fire27(action,a,b){
 if(!a.isAlive()||!b.isAlive()||!mapped[1090]||!$gameParty.inBattle())return
 const owner=root27||action
 if(!follow27.has(owner))follow27.set(owner,[])
 follow27.get(owner).push([a,b])
}
if(!w){
 wrap(Game_Action.prototype,'apply',function(orig,b){
  const parent=root27
  root27=parent||BattleManager._action||this
  try{return orig(b)}finally{root27=parent}
 })
 wrap(BattleManager,'endAction',function(orig,...args){
  const action=this._action,requests=follow27.get(action)
  follow27.delete(action)
  const result=orig(...args)
  if(requests&&$gameParty.inBattle()&&!this.isBattleEnd()){
   for(const [a,b] of requests){
    if(!a.isAlive()||!a.isBattleMember()||!b.isAlive()||!b.isAppeared()||b.index()<0)continue
    const cmd={code:339,indent:0,parameters:[1,a.actorId(),mapped[1090].id,b.index()],twinFire27:true}
    $gameTemp.forceActionQueue(cmd)
   }
  }
  return result
 })
 wrap(Game_Interpreter.prototype,'command339',function(orig,...args){
  const cmd=this.currentCommand()
  if(cmd?.twinFire27){
   const a=$gameActors.actor(cmd.parameters[1]),b=$gameTroop.members()[cmd.parameters[3]]
   if(!$gameParty.inBattle()||!a?._twinSource||!a.isAlive()||!a.isBattleMember()||!b?.isAlive()||!b.isAppeared())return true
  }
  return orig(...args)
 })
 wrap(BattleManager,'endBattle',function(orig,...args){
  const list=$gameTemp._forceActionQueue?.list
  if(list)for(let i=list.length-1;i>=0;i--)if(list[i].twinFire27)list.splice(i,1)
  return orig(...args)
 })
}

wrap(Game_Action.prototype,'apply',function(orig,b){
 const p=pending26.get(this),a=this.subject(),s=this.item(),id=s?.twinSkill
 if(!p||id!==p.id||!a?._twinSource)return orig(b)
 const i=++p.i,last=i===p.n,left=p.counts.get(b)-1
 p.counts.set(b,left)
 const has=k=>knows(a,k),team=()=>a.friendsUnit().aliveMembers()
 function run(end){
  for(const c of commands26.get(id)||[]){
   if(c.end!==end||(c.gate&&!has(c.gate)))continue
   if(c.who==='target'){if(end?!left:true)add26(b,c.k,a)}
   else if(end?last:i===1)for(const t of c.who==='party'?team():[a])add26(t,c.k,a)
  }
 }
 run(false)
 let temp=0
 if(w){
  if(i===1)temp=({556:437,558:437,746:467,791:467,661:467,896:499,898:499})[id]
 }else{
  if(id===365)temp=437
  if(id===456)temp=39
  if((id===401||id===1804)&&i<=(has(542)?2:1))temp=467
  if((id===402||id===1805)&&has(741)&&i===(has(542)?9:7))temp=467
  if(id===438&&i===2&&gear26(a,498))temp=40
  if(id===448&&i===2&&gear26(a,491))temp=39
  if(id===790&&gear26(a,1025,true))temp=73
  if((id===787||id===788)&&last&&gear26(a,1052))temp=85
 }
 if(!w&&temp===467&&i===1&&(id===401||id===1804)&&has(542)&&!a.isStateAffected(stateMap[temp]))p.keep=true
 const fresh=temp&&!a.isStateAffected(stateMap[temp])
 if(fresh)add26(a,temp,a)
 let value
 try{value=orig(b)}finally{if(p.keep&&i===2){a.removeState(stateMap[467]);p.keep=false}else if(fresh&&!p.keep)a.removeState(stateMap[temp])}
 run(true)
 if(w){
  if([1310,1311,1392,1474].includes(id)&&!left)add26(b,354,a)
  if([1503,1504].includes(id)){
   if(i===5)add26(b,617,a)
   if(last&&gear26(a,582,true))b.removeState(stateMap[617])
  }
  if(id===1675)b.gainMp(-b.mmp)
  if(id===1874||id===1890)a.gainHp(1000)
  if(last){
   if([1816,1817,1245,1396,1955].includes(id))for(const t of team())t.gainTp(-Math.floor(t.maxTp()*(id===1816 ? .5 : 1)))
   if([1178,1619,1923].includes(id)&&gear26(a,553,true))a.gainTp(30)
   if([1483,1485,1486].includes(id)&&gear26(a,1038))add26(a,616,a)
   if(id===1875)for(const t of team())t.gainHp(2000)
  }
 }else{
  if(i===1&&id===1180)for(const t of team())if(t!==a&&t.isStateAffected(stateMap[445]))t.gainTp(-50)
  if(last&&id===2840)for(const t of team())t.setTp(0)
  if(last&&id===2815)a.addState(a.deathStateId())
  if(last&&id===692){
   if(has(1260))a.removeState(stateMap[66])
   add26(a,has(1260)?125:66,a)
  }
  if(id===2904||id===2992||id===4261)a.gainHp(id===2904?5000000:id===2992?100000000:2000000)
  if(last&&[1212,1218,4654].includes(id))a.setMp(id===1218&&has(3959)?Math.floor(a.mmp*.15):0)
  if(last&&id===2611&&has(2614))a.gainTp(35)
  if(last&&id===793&&gear26(a,1108,true))a.gainTp(30)
  if(id===956||id===995)a.gainHp(500)
  if(id===965||id===1288)a.gainHp(100000)
  if(id===2704||id===2709){
   for(const t of team()){
    if(i<=4)t.gainHp(600)
    if(last&&has(2707))t.gainHp(3000)
   }
  }
  if(id===2617){
   for(const k of [2614,2615,2618])if(has(k))a.gainHp(300)
   if(last){add26(a,266,a);add26(a,8,a);if(has(2619))a.gainHp(10000)}
  }
  if(last&&(id===164||id===515)){add26(a,30,a);if(has(751))a.gainTp(20)}
  if([1065,1067,1068,1073,1265,4278].includes(id)){
   for(const k of [1066,1264])if(has(k)){
    const count=b.isStateAffected(stateMap[106])?b._twinQi26||0:0
    add26(b,106,a)
    if(b.isStateAffected(stateMap[106]))b._twinQi26=count+2
   }
  }
  if(!left&&[1083,1086,1223,1311,3882].includes(id)&&has(1089)){
   add26(b,108,a);add26(a,109,a)
   if(a.isStateAffected(stateMap[109]))fire27(this,a,b)
  }
 }
 if(last)pending26.delete(this)
 return value
})
wrap(Game_Battler.prototype,'regenerateHp',function(orig){
 const result=orig()
 if(!$gameParty.inBattle()||!this.isAlive())return result
 if(w){
  for(const [k,hp] of [[509,20000],[642,350000],[643,500000]])if(this.isStateAffected(stateMap[k]))this.gainHp(hp)
 }else if(this.isStateAffected(stateMap[106])){
  const source=this.stateOrigin(stateMap[106])
  if(source&&this._twinQi26){this.gainHp(-this._twinQi26*source.atk);if(this.isDead())this.performCollapse()}
 }
 return result
})
if(!w){
 wrap(ap,'restriction',function(orig){
  return this._twinSource&&this._states?.includes(stateMap[30])?4:orig()
 })
 wrap(Game_Action.prototype,'executeDamage',function(orig,target,value){
  if(this.isHpEffect()&&value>0&&target.isStateAffected(stateMap[105])){
   const elements=this.getItemElements?this.getItemElements():[this.item().damage.elementId]
   if(!elements.includes(8))value=0
   target.removeState(stateMap[105])
  }
  return orig(target,value)
 })
 wrap(Game_Action.prototype,'apply',function(orig,b){
  const fire=this.item()?.twinSkill!==1090&&b.isStateAffected(stateMap[108])&&
   (this.getItemElements?this.getItemElements().includes(2):this.item()?.damage?.elementId===2)
  const value=orig(b)
  if(fire&&b.result().hpDamage>0&&b.isAlive())for(const a of b.opponentsUnit().aliveMembers())if(a._twinSource&&a.isStateAffected(stateMap[109]))fire27(this,a,b)
  return value
 })
}
if(J.test)Object.assign(J.tw,{commands26,special26})

if(w){
 // Numeric state keys belong to the source game only.
 const carried27=[445,207]
 J.tw.receive27=function(a,r){
  for(const k of carried27){
   const id=stateMap[k],turns=r.carried27?.[k]
   if(!id)continue
   if(!turns){if(a.isStateAffected(id))a.removeState(id);continue}
   if(a.isAlive()){
    a.addState(id)
    if(a.isStateAffected(id)&&k===445)a._stateTurns[id]=Math.min(150,turns)
   }
  }
 }
 const spent=new WeakSet()
 wrap(Game_Action.prototype,'repeatTargets',function(orig,targets){spent.delete(this);return orig(targets)})
 wrap(Game_Action.prototype,'apply',function(orig,target){
  const a=this.subject(),id=this.item()?.twinSkill
  if(a?._twinSource&&[744,745,985].includes(id)&&!spent.has(this)&&$gameParty.inBattle()){
   spent.add(this)
   for(const ally of a.friendsUnit().aliveMembers())if(ally!==a&&ally.isStateAffected(stateMap[445]))ally.gainTp(-50)
  }
  const result=orig(target)
  if(id===909&&a?._twinSource&&a!==target&&target.isAlive()&&target.result().isHit()&&$gameParty.inBattle()){
   add26(target,9090,a)
  }
  return result
 })
}
function drain27(b,source,amount){
 if(!source||b===source||!source.isAlive()||!b.isAlive())return
 const n=Math.ceil(amount*b.elementRate(6))
 if(!Number.isFinite(n)||n<=0)return
 source.gainHp(n);b.gainHp(-n)
 if(b.isStateAffected(stateMap[207]))b.gainHp(3*n)
 if(b.isDead())b.performCollapse()
}

const visitorHits22=new WeakMap()
wrap(Game_Action.prototype,'makeTargets',function(orig){
 const list=orig(),s=this.item(),a=this.subject()
 if(!s?.twinSkill||!a?._twinSource||!list.length)return list
 if(s.splash22)for(let i=0;i<s.splash22;i++)list.push(...a.opponentsUnit().aliveMembers())
 if(s.mark22){
  const recipient=s.mark22.length===1&&s.twinSkill!==1284?a:list[0]
  if(s.mark22.length===1&&recipient.isStateAffected(s.mark22[0]))list.push(list[0],list[0])
  visitorHits22.set(this,{recipient,hits:list.length})
 }
 return list
})
wrap(Game_Action.prototype,'apply',function(orig,target){
 const s=this.item(),a=this.subject(),value=orig(target)
 if(!s?.twinSkill||!a?._twinSource)return value
 if(s.teamHeal22&&target.result().hpDamage>0){
  const heal=Math.floor(target.result().hpDamage*s.teamHeal22)
  for(const ally of a.friendsUnit().aliveMembers())ally.gainHp(heal)
 }
 const plan=visitorHits22.get(this)
 if(s.mark22&&plan&&--plan.hits===0){
  const y=plan.recipient,keys=s.mark22
  const i=keys.findIndex(k=>y.isStateAffected(k))
  if(i<keys.length-1){
   if(i>=0)y.removeState(keys[i])
   y.addState(keys[i+1])
  }
  visitorHits22.delete(this)
 }
 return value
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
// Keep the formula and the receiving world's variables intact.
wrap(Game_Action.prototype,'evalDamageFormula',function(orig,target){
 const skill=this.item()
 if(skill?.thunder22&&this.subject()?._twinSource){
  const a=this.subject(),b=target
  const mp=Math.min(Math.ceil(b.mp*.5),Math.ceil(a.mmp*.5))
  const tp=Math.min(Math.ceil(b.tp*.5),Math.ceil(a.maxTp()*.5))
  b.gainHp(-3000);b.gainMp(-mp);b.gainTp(-tp)
  return Math.ceil(tp*.5)
 }
 if(skill?.stance22||skill?.noBase22)return 0
 if(!skill?.variable22||!this.subject()?._twinSource)return orig(target)
 const a=this.subject(),b=target,v=[0,Number(a._twinSource.sourceVar22)||0]
 const value=skill.twinSkill===449?650+a.mat*4.3-b.mdf*1.8+v[1]*10:400+a.mat*4-b.mdf*1.8+v[1]*10
 return Math.max(0,value)
})
wrap(Game_Action.prototype,'makeTargets',function(orig){
 const skill=this.item()
 if(w&&skill?.twinSkill===1200&&this.subject()?._twinSource){
  const target=this.subject().opponentsUnit().randomTarget()
  return target?this.repeatTargets([target]):[]
 }
 if(!skill?.distinct22||!this.subject()?._twinSource)return orig()
 const pool=this.subject().opponentsUnit().aliveMembers().slice()
 if(pool.length<=skill.distinct22)return this.repeatTargets(pool)
 const pick=()=>pool.splice(Math.randomInt(pool.length),1)[0]
 return this.repeatTargets([pick(),pick()])
})
// Cost and per-action effects apply only to appended visitor skills.
function hp22(a,s){return s.hpCost22===-1?Math.ceil(a.hp/2):s.hpCost22}
wrap(ap,'canPaySkillCost',function(orig,s){
 return (!s.hpCost22||this.hp>hp22(this,s))&&orig(s)
})
wrap(ap,'paySkillCost',function(orig,s){
 const hp=hp22(this,s),result=orig(s)
 if(hp)this.gainHp(-hp)
 return result
})
wrap(Game_Action.prototype,'applyGlobal',function(orig){
 const result=orig(),s=this.item(),a=this.subject()
 if(a?._twinSource&&s?.gold22){
  if($gameParty.gold()>=1500)$gameParty.loseGold(1500)
  else for(const member of $gameParty.members())if(member.isAlive())member.gainHp(-3000)
 }
 if(a?._twinSource&&s?.quake22)for(const e of a.opponentsUnit().aliveMembers())e.gainHp(-s.quake22)
 if(a?._twinSource&&s?.self22)a.addState(s.self22)
 return result
})
if(w)wrap(Game_Action.prototype,'executeDamage',function(orig,target,value){
 if(this.isHpEffect()&&value>0)for(const s of statuses(this.subject())){
  const rate=s.twinEffect.confirm22
  if(rate)value+=Math.sign(rate)*Math.ceil(value*Math.abs(rate))
 }
 return orig(target,value)
})
// RPG Maker may use the active turn battler for scripted follow-ups.
wrap(Game_Action.prototype,'itemEffectAddState',function(orig,target,effect){
 const result=orig(target,effect)
 const id=effect.dataId
 if(this.item()?.twinSkill&&this.subject()?._twinSource&&$dataStates[id]?.twinEffect?.confirm22!==undefined&&
    target.result().addedStates.includes(id)&&target.isStateAffected(id))target.setStateOrigin(id,this.subject())
 return result
})
wrap(Game_Battler.prototype,'regenerateHp',function(orig){
 const result=orig()
 if(!$gameParty.inBattle()||!this.isAlive())return result
 if(w&&this.isStateAffected(stateMap[9090])){
  const source=this.stateOrigin(stateMap[9090])
  this.removeState(stateMap[9090])
  if(source)drain27(this,source,this.hp*.08+source.mmp*.08)
 }
 for(const s of statuses(this))if(s.twinEffect.drain22){
  const source=this.stateOrigin(s.id)
  if(!source||source===this||!source.isAlive())continue
  drain27(this,source,source.mat*5)
 }
 return result
})
if(w)wrap(Game_Action.prototype,'executeDamage',function(orig,target,value){
 if(value>0&&this.isHpEffect()&&target.isActor()&&statuses(target).some(s=>s.twinEffect.link22)){
  const members=target.friendsUnit().aliveMembers()
  if(members.includes(target)){
   value=Math.floor(value/members.length)
   for(const member of members)if(member!==target){
    member.gainHp(-value)
    if(member.isDead())member.performCollapse()
   }
  }
 }
 return orig(target,value)
})
function chainInfo(a,s){
 const p=s.proc,r=a._twinSource,v=derive(a)
 if(p.needsState22&&!a.isStateAffected(p.needsState22))return {ready:false,chance:1,ids:[]}
 if(p.paths){
  const actor=Number(r.key.split('-').pop())
  const test=([kind,id,yes])=>yes===(kind===3?knows(a,id):v.gear.some(e=>!!e.weapon===(kind===4)&&(e.detail?e.detail.original:e.base)===id))
  const ids=p.paths.filter(x=>(!x.actor||x.actor===actor)&&x.tests.every(test)).map(x=>x.step)
  return {ready:!!ids.length||!!(p.tpSkill22&&knows(a,p.tpSkill22)),chance:1,ids}
 }
 const has=id=>knows(a,id)
 const allowed=(!p.actor||Number(r.key.split('-').pop())===p.actor)&&(!p.requires||has(p.requires))&&(!p.needs||p.needs.every(id=>v.gear.some(e=>e.weapon===p.weapon&&(e.detail?e.detail.original:e.base)===id)))
 const chance=p.boost&&p.boost.some(has)?p.boostRate:(p.chance===undefined?1:p.chance)
 const ids=p.extra.slice()
 for(const [skill,step,num] of p.optional||[])if(has(skill))for(let i=0;i<num;i++)ids.push(step)
 return {ready:allowed&&(!!p.mark||!!p.tp22||ids.length>0),chance,ids}
}
function follow(a,s){
 if(!s||!s.proc||!a||!a._twinSource)return []
 const p=s.proc,info=chainInfo(a,s)
 if(!info.ready||(info.chance<1&&Math.random()>=info.chance))return []
 if(p.mark)return [{twinMark:p.mark}]
 const ids=info.ids.filter(id=>!denied22.has(id))
 if(p.mantra22){let n=3+Math.randomInt(4);if(w&&derive(a).bonuses.includes(1518))n=6;return ids.slice(0,n).map(k=>mapped[k])}
 if(p.snake22)return a.isStateAffected(stateMap[549])?[mapped[1283]]:a.isStateAffected(stateMap[548])?[mapped[1282]]:[]
 if(p.bonusRoll22&&Math.randomInt(100)>=69)ids.push(2291)
 if(p.weights22){const roll=Math.randomInt(100);return [mapped[ids[p.weights22.findIndex(n=>roll<n)]]]}
 return (p.random?[ids[Math.randomInt(ids.length)]]:ids).map(id=>mapped[id]).filter(Boolean)
}

// Use the source's certain-hit variant once after both primary hits.
const mountedHits=new WeakMap()
if(!w){
 wrap(Game_Action.prototype,'makeDamageValue',function(orig,target,crit){
  const n=orig(target,crit),s=this.item(),a=this.subject()
  if(!a?._twinSource||!s?.twinSkill)return n
  if(this._mountedFollow&&s.twinSkill===991&&n>0)return Math.round(n*1.2)
  if(n<0&&s.damage.type===3&&derive(a).bonuses.includes(4392))return Math.round(n*1.35)
  return n
 })
 wrap(Game_Action.prototype,'apply',function(orig,target){
  const result=orig(target),a=this.subject()
  if(this.item()?.twinSkill!==955||!a?._twinSource||!$gameParty.inBattle()||!derive(a).bonuses.includes(990))return result
  const n=(mountedHits.get(this)||0)+1
  mountedHits.set(this,n)
  if(n!==2||!a.isAlive()||!target.isAlive())return result
  const act=new Game_Action(a,true)
  act.setSkill(mapped[991].id)
  act._mountedFollow=true
  act._twinFollow=true
  for(const enemy of act.repeatTargets([target])){
   if(!enemy.isAlive()||!a.isAlive())break
   const prev=JsonEx.makeDeepCopy(enemy.result())
   act.apply(enemy)
   mergeHits(enemy.result(),prev)
  }
  return result
 })
}
function mergeHits(result,prev){
 for(const key of ['hpDamage','mpDamage','tpDamage'])result[key]+=prev[key]
 for(const key of ['hpAffected','critical','success','used'])result[key]=result[key]||prev[key]
 if(prev.isHit()){result.missed=false;result.evaded=false}
 for(const key of ['addedStates','removedStates','addedBuffs','removedBuffs'])result[key]=Array.from(new Set(prev[key].concat(result[key])))
}
if(w){
 const acted=new WeakSet()
 // Some host plugins hide imported states from states(), which MV uses for battle cleanup.
 wrap(ap,'removeBattleStates',function(orig){
  const result=orig()
  for(const k of [485,566,629,437,456,467,471,481,499,500,525,561,616,509,642,643,445,207,9090])if(this._states.includes(stateMap[k]))this.removeState(stateMap[k])
  return result
 })
 wrap(ap,'onBattleStart',function(orig,...args){acted.delete(this);return orig(...args)})
 function finishFirst(a){
  if(!a?._twinSource||acted.has(a)||!$gameParty.inBattle())return
  acted.add(a)
  if(a.isAlive()&&derive(a).bonuses.includes(794))for(const ally of a.friendsUnit().aliveMembers())ally.addState(stateMap[485])
 }
 wrap(BattleManager,'endAction',function(orig,...args){
  const a=this._subject,action=this._action
  const value=orig(...args)
  if(action)finishFirst(a)
  return value
 })
}
if(!w)wrap(ap,'removeBattleStates',function(orig){
 const result=orig()
 for(const k of [123,266,30,39,40,73,76,85,101,105,106,108,109,437,467,571,572])if(this._states.includes(stateMap[k]))this.removeState(stateMap[k])
 return result
})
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
  if([623,2579].includes(s.twinSkill)&&target.isStateAffected(stateMap[55])){
   target._twinSinger=a.actorId()
   if(knows(a,624))target.addState(stateMap[56])
  }
  if(s.twinSkill===2275&&target.isStateAffected(stateMap[224]))target._twinDrain=a.actorId()
 }
 if(!s||!s.proc||this._twinFollow||!$gameParty.inBattle()||!target.result().isHit()||!a||!a.isAlive())return main
 this._twinFollow=true
 const steps=follow(a,s)
 if(s.proc.snake22&&chainInfo(a,s).ready&&!a.isStateAffected(stateMap[549])){
  if(a.isStateAffected(stateMap[548])){a.removeState(stateMap[548]);a.addState(stateMap[549])}
  else a.addState(stateMap[548])
 }
 if(s.proc.tp22&&knows(a,s.proc.tpSkill22||s.proc.requires))a.gainTp(s.proc.tp22)
 for(const step of steps){
  if(step.twinMark){
   for(const enemy of a.opponentsUnit().aliveMembers()){
    enemy.addState(step.twinMark)
    if(enemy.isStateAffected(step.twinMark))enemy.setStateOrigin(step.twinMark,a)
   }
   continue
  }
  const act=new Game_Action(a,true);act._twinFollow=true;act.setSkill(step.id)
  for(const other of act.repeatTargets(targetsFor(a,step,s.proc.randomFriend22?a.friendsUnit().randomTarget():s.proc.randomTarget?a.opponentsUnit().randomTarget():target))){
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
const specialNames={696:'魔法盾 · 魔法抵消 40% 生命伤害',697:'魔法吸血 · 消耗魔法后回复三倍生命',79:'凯旋 · 胜利恢复生命和魔法 20%',513:'凯旋 · 胜利恢复生命和魔法 30%',595:'凤凰 · 胜利恢复生命和魔法 20%',102:'吞没者 · 消耗魔法后回复三倍生命',250:'魔法盾 · 魔法抵消 30% 生命伤害'}
// IDs and rates refer to source-world equipment states, never the host database.
const suitRates=w?{
 514:[2,.15],519:[2,.25],520:[12,.5],547:[2,.55],601:[4,.25],602:[4,.25],
 604:[2,.18],609:[2,.23],633:[2,.35],648:[2,.66],656:[2,.40],657:[2,.15],
 658:[2,.20],662:[2,.35],668:[2,.10],669:[2,.20],670:[2,.25],691:[2,.75],
 700:[2,.75],710:[2,.12],714:[2,.75],717:[2,.90],722:[2,.40],723:[2,.20],725:[2,.12],
 694:[0,.20],699:[0,.35],706:[0,.20],709:[0,.12],711:[0,1],724:[0,.20],
 515:[-1,.10],644:[-1,.25]
}:{38:[0,.05],560:[-2,.15],565:[-3,.15],597:[-2,.03]}
for(const [id,[kind,rate]] of Object.entries(suitRates)){
 const when=kind>0?'来源武器类型 '+kind:kind===-1?'远程普攻':kind===-2?'来源魔法':kind===-3?'来源战技':'生命伤害'
 specialNames[id]=when+' · 额外伤害 '+Math.round(rate*100)+'%'
}
const adapted=new WeakMap()
Object.assign(specialNames,{518:'铁蒺藜 · 物理元素承伤 135%',546:'团结 · 存活队员分摊伤害',544:'自适应头盔 · 受击后对应元素减伤',50:'普攻附加雷电伤害',97:'普攻附加风伤害',559:'普攻附加物理伤害'})
function confirmSuit(action,a,n){
 if(!a||!a._twinSource||!$gameParty.inBattle()||n<=0||!action.isHpEffect())return n
 const v=derive(a),types=v.gear.filter(e=>e.weapon).map(e=>e.detail?.wtype)
 for(const id of v.special){
  const spec=suitRates[id]
  if(!spec)continue
  const [kind,rate]=spec
  if(kind>0&&!types.includes(kind))continue
  if(kind===-1&&(!action.isAttack()||![7,8,12].includes(types[0])))continue
  if(kind<=-2&&(!action.item()?.twinSkill||action.item().stypeId!==(kind===-2?1:2)))continue
  n+=Math.ceil(n*rate)
 }
 return n
}
function runeHits(action,a,target,n){
 if(!a?._twinSource||!action.isAttack()||!action.isHpEffect())return
 for(const id of derive(a).special){
  const hit=id===559?[1,Math.ceil(n*.2)]:id===50?[5,1250]:id===97?[6,5250]:null
  if(!hit||!target.isAlive()||(id!==559&&!action.isPhysical()))continue
  const old=target._result
  try{
   target._result=new Game_ActionResult()
   target.gainHp(-Math.ceil(target.elementRate(hit[0])*hit[1]))
   target.startDamagePopup()
   if(target.isDead())target.performCollapse()
  }finally{target._result=old}
 }
}
wrap(ap,'onBattleEnd',function(orig,...args){adapted.delete(this);return orig(...args)})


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

{
 wrap(ap,'paySkillCost',function(orig,s){
  const start=this.mp,result=orig(s)
  if(start>this.mp&&$gameParty.inBattle()&&this.isAlive()&&special(this,w?697:102)){
   const saved=this._result;this._result=new Game_ActionResult();try{this.gainHp(Math.ceil((start-this.mp)*3));if(!Array.isArray(this._damagePopup))this.clearDamagePopup();this.startDamagePopup()}finally{this._result=saved}
  }
  return result
 })
 wrap(Game_Action.prototype,'executeHpDamage',function(orig,target,n){
  const a=this.subject(),s=this.item()
  n=confirmSuit(this,a,n)
  if(w){
   if(n>0&&$gameParty.inBattle()&&special(target,546)&&target.isAlive()){
    const team=$gameParty.aliveMembers()
    if(team.includes(target)){
     n=Math.floor(n/team.length)
     for(const ally of team)if(ally!==target){
      ally.gainHp(-n);ally.startDamagePopup();ally.clearResult()
      if(ally.isDead())ally.performCollapse()
     }
    }
   }
   if(n>0&&$gameParty.inBattle()&&target.isAlive()&&special(target,696)){
    const cost=Math.min(target.mp,Math.floor(n*0.4))
    if(cost>0){target.gainMp(-cost);n-=cost}
   }
   return orig(target,n)
  }
  if($gameParty.inBattle()&&target.isAlive()){
   if(n>0){
    runeHits(this,a,target,n)
    for(const buff of statuses(target)){
     if(n<=0||![332,361,480,564].includes(buff.twinState))continue
     const exempt=({361:3,480:4,564:5})[buff.twinState]||11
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
  const result=orig(target,n)
  if(n>0&&target.isAlive()&&$gameParty.inBattle()&&special(target,544)){
   const seen=adapted.get(target)||new Set()
   for(const k of this.getItemElements?this.getItemElements():[s.damage.elementId])if(k>=1&&k<=9)seen.add(k)
   adapted.set(target,seen)
  }
  return result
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
  return has13(this,594)?0:has13(this,540)?Math.max(0,Math.floor(cost*0.75)):cost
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


// 0.22 final batch. Only mapped visitor actions can use these hooks.
const denied22=new Set(disabled22)
J.tw.denied22=denied22
const forbidden22=s=>!!s&&denied22.has(s.twinSkill)
wrap(ap,'canUse',function(orig,item){return !forbidden22(item)&&orig(item)})
wrap(ap,'canPaySkillCost',function(orig,item){return !forbidden22(item)&&orig(item)})
const shape22=new WeakMap(),monkey22=new WeakMap()
if(w)wrap(ap,'skills',function(orig){
 const list=orig()
 return shape22.has(this)&&!list.includes(mapped[12])?list.concat(mapped[12]):list
})
wrap(ap,'onBattleEnd',function(orig){
 shape22.delete(this);monkey22.delete(this)
 return orig()
})
if(w)wrap(ap,'battlerName',function(orig){
 if(!this._twinSource)return orig()
 const name=this.isStateAffected(stateMap[732])?'amz2':this.isStateAffected(stateMap[731])?'amz1':shape22.get(this)
 return name&&J.tw.shape22(name)||orig()
})
const ga22=Game_Action.prototype
wrap(ga22,'applyGlobal',function(orig){
 if(forbidden22(this.item()))return
 return orig()
})
// Match the source target sequence: two direct hits then four sweeps.
if(!w)wrap(ga22,'repeatTargets',function(orig,targets){
 const list=orig(targets)
 if(this.item()?.twinSkill!==4470||!this.subject()?._twinSource)return list
 const enemies=this.subject().opponentsUnit().aliveMembers()
 for(let i=0;i<4;i++)list.push(...enemies)
 return list
})
if(!w)wrap(ga22,'executeHpDamage',function(orig,target,n){
 if(n>=target.hp&&target.hp>0&&target.isStateAffected(stateMap[566]))n=target.hp-1
 return orig(target,n)
})
function grant22(target,id,source){
 const key=stateMap[id]
 target.addState(key)
 if(target.isStateAffected(key))target.setStateOrigin(key,source)
}
wrap(ga22,'apply',function(orig,target){
 const s=this.item(),id=s?.twinSkill
 if(!id)return orig(target)
 if(forbidden22(s))return
 const a=this.subject()
 if(!a?._twinSource)return orig(target)
 const result=orig(target)
 if(!target.result().isHit())return result
 if(w){
  if(id===13){shape22.set(a,'JiangMianQiShi');target.result().success=true}
  if(id===248||id===249)a.removeState(stateMap[id===248?732:731])
  if(id===1503&&target.isAlive()){
   // Final equipment hits remove the venom. Other builds keep it.
   const weapon=sourceGear(a).some(e=>e.weapon&&e.detail?.original===582)
   if(weapon)target.removeState(stateMap[617]);else grant22(target,617,a)
   if(knows(a,1505))for(const b of a.opponentsUnit().aliveMembers())grant22(b,618,a)
  }
  if((id===693||id===730)&&!this._slam22&&sourceGear(a).some(e=>!e.weapon&&e.detail?.original===422)){
   this._slam22=true
   for(const b of a.opponentsUnit().aliveMembers()){b.gainHp(-2000);if(b.isDead())b.performCollapse()}
  }
 }else{
  if(id===141&&!this._curse22&&!a._twinSource.seal22){
   this._curse22=true
   if(Math.randomInt(1001)===1)for(const b of a.opponentsUnit().aliveMembers())b.addState(b.deathStateId())
  }
  if(id===4470&&!this._staff22&&a._twinSource.key.endsWith('-36')&&knows(a,4469)){
   this._staff22=true
   const count=monkey22.get(a)||0
   const next=Math.randomInt(5)===0?4471:count===3?4472:0
   monkey22.set(a,next?0:count+1)
   if(next){
    const act=new Game_Action(a,true)
    act.setSkill(mapped[next].id)
    for(const other of act.repeatTargets([target]))if(other.isAlive())act.apply(other)
   }
  }
 }
 return result
})

J.tw.chainInfo=chainInfo
if(J.test)Object.assign(J.tw,{sweeps25,stateMap25:stateMap})
J.tw.follow=follow

Object.assign(J.tw,{isOff,keyFor,migrateOff,starting,passBonus,tags,notes,aura,mapped,gear:sourceGear,passives:a=>derive(a).passives,bonuses:a=>derive(a).bonuses,shield,derive,amp})
})(Journey)


