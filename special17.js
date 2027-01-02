(function(J){
'use strict'
const t=J.tw
if(t.w)return
const {wrap}=t,{gear17,cleanses,curses,state}=JSON.parse(require('fs').readFileSync(require('path').join(J.base,'special17.json'),'utf8'))
const ap=Game_Actor.prototype,ga=Game_Action.prototype,b=Game_Battler.prototype
const guest=a=>a&&a._twinSource,has=(a,k)=>guest(a)&&t.knows19(a,k)
const on=(a,i)=>a.isStateAffected(state[i])
const add=(a,i,user)=>{if(a&&a.isAlive()&&state[i]){a.addState(state[i]);if(on(a,i)&&user)a.setStateOrigin(state[i],user)}}
const actor=a=>+a._twinSource.key.split('-').pop()
const team=a=>a.friendsUnit().aliveMembers()
function itemRates(e){
 const original=gear17[(e.weapon?'w':'a')+(e.detail?e.detail.original:e.base)]
 return Object.assign({},original,e.detail&&e.detail.rates17)
}
t.itemRates17=itemRates
t.condition17=new Set([319,1097,1119,1121,1171,1210,2091,2343,2525,2526,2527,2683,2813,2814,3249])
function rate(a,s,key){
 if(!guest(a)||!s||!s.twinSkill)return 0
 const v=t.derive(a),mods=[v.totals]
 for(const e of v.gear){
  const m=itemRates(e)
  if(m)mods.push(m)
 }
 return mods.reduce((n,m)=>n+(+m[key+'All']||0)+(+m[key+(s.stypeId===1?'Mf':'Zj')]||0)+(+m[key+('0000'+s.twinSkill).slice(-4)]||0),0)
}
t.rate17=rate
for(const key of ['skillMpCost','skillTpCost'])wrap(ap,key,function(orig,s){
 const value=orig(s),n=rate(this,s,'ConsumeReduce')
 return n?Math.max(0,Math.floor(value*(100-n)/100)):value
})
const blood=s=>s&&[2358,2370,2750].includes(s.twinSkill)
wrap(ap,'canPaySkillCost',function(orig,s){return orig(s)&&(!blood(s)||this.hp>Math.floor(this.mhp*.35))})
wrap(ap,'paySkillCost',function(orig,s){const v=orig(s);if(blood(s))this.gainHp(-Math.min(this.hp-1,Math.floor(this.mhp*.35)));return v})
// Source event 527 uses positive HP operations followed by one forced skill.
// Queue local commands behind the action without executing a foreign event ID.
const bloodQueued=new WeakSet()
function finishBlood(action){
 if(!action)return
 const s=action.item()
 if(!s||s.twinSkill!==2358)return
 const a=action.subject()
 if(!guest(a)||!a.isAlive()||actor(a)!==64||!has(a,2362)||
    !$gameParty.inBattle()||!a.isBattleMember()||bloodQueued.has(action))return
 const follow=t.mapped[2370],who=a.actorId()
 if(!follow||!state[234]||!state[2]||!$gameTemp.forceActionQueue)return
 bloodQueued.add(action)
 // Victory skips the event interpreter. Never leak a forced action onto the map.
 if(a.opponentsUnit().isAllDead()){
  a.gainHp(Math.min(99990,a.mhp-a.hp))
  a.removeState(state[234])
  return
 }
 const queue=(code,...parameters)=>$gameTemp.forceActionQueue({code,indent:0,parameters})
 for(let i=0;i<10;i++)queue(311,0,who,0,0,9999,false)
 queue(313,0,who,1,state[234])
 queue(339,1,who,follow.id,-2)
 queue(313,0,who,0,state[2])
}
// OTB consumes reserved events before the first hit if queued in applyGlobal.
wrap(BattleManager,'endAction',function(orig,...args){
 const action=this._action
 const result=orig(...args)
 finishBlood(action)
 return result
})
wrap(ga,'itemCri',function(orig,target){
 const n=orig(target),s=this.item()
 return s&&s.twinSkill&&s.damage.critical?Math.min(1,n+rate(this.subject(),s,'SkillCriPush')/100):n
})
wrap(ga,'numRepeats',function(orig){
 const n=orig(),s=this.item(),a=this.subject()
 if(!s||!s.twinSkill||!guest(a)||this._extra17||!rate(a,s,"AgainUse"))return n
 if(this._twDouble17===undefined)this._twDouble17=Math.random()*100<rate(a,s,'AgainUse')
 return this._twDouble17?n*2:n
})
wrap(ga,'setSkill',function(orig,id){bloodQueued.delete(this);delete this._twDouble17;delete this._done17;delete this._mean17;return orig(id)})
wrap(ga,'targetsForFriends',function(orig){
 if(this.item().twinSkill!==2089)return orig()
 const list=team(this.subject()).slice().sort((a,b)=>(b.mhp-b.hp)-(a.mhp-a.hp)).slice(0,3)
 while(list.length&&list.length<3)list.push(list[0])
 return list
})
wrap(ga,'targetsForOpponents',function(orig){
 const id=this.item().twinSkill,a=this.subject()
 return (([2358,2370].includes(id)&&has(a,2361))||(id===2377&&has(a,2376)))?a.opponentsUnit().aliveMembers():orig()
})
wrap(ap,'attackSkillId',function(orig){
 if(guest(this)){
  if(on(this,120)||on(this,121))return t.mapped[1199].id
  if(on(this,66)||on(this,125))return t.mapped[562].id
 }
 return orig()
})
// The source rolls independently for each category, once per successful hit.
function duration22(a,target,roll){
 if(!guest(a))return
 const modifiers=t.derive(a).extras
 for(const id of (target._states||[]).slice()){
  const s=$dataStates[id];if(!s)continue
  const type=curses[s.id]
  if(!type||!Number.isFinite(target._stateTurns[s.id]))continue
  for(const mode of ['Add','Reduce']){
   const chance=modifiers.reduce((sum,m)=>sum+(m[mode]?.[type]||0),0)
   if(!chance||roll()*100>=chance)continue
   target._stateTurns[s.id]+=mode==='Add'?1:-1
   if(target._stateTurns[s.id]<=0)target.removeState(s.id)
  }
 }
}
t.duration22=duration22
wrap(ga,'apply',function(orig,target){
 const result=orig(target)
 if(target.result().isHit())duration22(this.subject(),target,Math.random)
 return result
})
// Source state 558 stores healing per recipient. Clear it on death and removal.
const reserve=state[558]
if(reserve){
 const bb=Game_BattlerBase.prototype
 wrap(bb,'resetStateCounts',function(orig,id){
  const result=orig(id)
  if(id===reserve)this._reserve22=(this._reserve22||0)+50000
  return result
 })
 wrap(bb,'eraseState',function(orig,id){if(id===reserve)delete this._reserve22;return orig(id)})
 wrap(bb,'clearStates',function(orig){delete this._reserve22;return orig()})
 function spend(a){
  if(!a.isAlive()||!a.isStateAffected(reserve)||!a._reserve22)return
  const value=Math.min(a.mhp-a.hp,a._reserve22)
  if(value>0){
   a._reserve22-=value
   const saved=a._result
   try{a._result=new Game_ActionResult();a.gainHp(value);a.startDamagePopup()}finally{a._result=saved}
  }
  if(!a._reserve22)a.removeState(reserve)
 }
 wrap(ga,'apply',function(orig,target){const v=orig(target);spend(target);return v})
 wrap(b,'regenerateAll',function(orig){const v=orig();spend(this);return v})
}
wrap(ga,'numRepeats',function(orig){
 const a=this.subject()
 return orig()+(a?.isActor()&&a.isStateAffected(state[415])?1:0)
})


wrap(b,'isStateAddable',function(orig,id){
 const type=curses[id]
 if(type&&guest(this)&&t.immunity22){
  const chance=t.immunity22(this,type)
  if(chance>0&&Math.random()*100<chance)return false
 }
 if(this.isActor()&&(type==='诅咒'||type==='魔法')){
  if($gameParty.inBattle()&&$gameParty.battleMembers().includes(this)&&
     $gameParty.battleMembers().some(a=>guest(a)&&a.isAlive()&&t.derive(a).bonuses.includes(4392)))return false
  if(guest(this)&&has(this,2953))return false
  if(type==='诅咒'&&(has(this,2814)||t.aura(this).includes(2814)))return false
 }
 return orig(id)
})
wrap(ga,'executeHpDamage',function(orig,target,n){
 if(n>0&&on(target,112)){
  target.removeState(state[112])
  if(this.item().damage.elementId!==4)n=0
 }
 if(n>=target.hp&&target.hp>0&&on(target,278))n=target.hp-1
 return orig(target,n)
})
wrap(ap,'onBattleStart',function(orig){
 const v=orig()
 if(guest(this)&&this.isBattleMember()&&this.isAlive()){
  if(has(this,3633))this.gainTp(30)
  // Hunter mark is rolled once in bonus20.begin from the source tag.
 }
 return v
})
wrap(b,'regenerateHp',function(orig){
 const v=orig()
 if(on(this,539)&&this.isAlive()){
  const source=this.stateOrigin(state[539])
  if(source)this.gainHp(Math.round(source.atk*5))
 }
 if(on(this,117)&&this.isAlive()){
  const a=$gameActors._data[this._spring17]
  if(a)this.gainHp(Math.round(a.mat*5))
 }
 return v
})
function cast(a,id,target){
 const s=t.mapped[id]
 if(!s||!a.isAlive())return
 const act=new Game_Action(a,true)
 act.setSkill(s.id);act._extra17=true;act._twinFollow=true
 const allies=team(a),op=a.opponentsUnit()
 const list=s.scope===8?allies:s.scope===7?[allies.includes(target)?target:allies.slice().sort((x,y)=>x.hpRate()-y.hpRate())[0]]:s.scope===2?op.aliveMembers():s.scope>=3&&s.scope<=6?Array.from({length:s.scope-2},()=>op.randomTarget()):[target&&target.isAlive()&&op.aliveMembers().includes(target)?target:op.randomTarget()]
 for(const p of act.repeatTargets(list.filter(Boolean))){
  if(!p.isAlive())continue
  const old=JsonEx.makeDeepCopy(p.result())
  act.apply(p)
  const res=p.result()
  for(const k of ['hpDamage','mpDamage','tpDamage'])res[k]+=old[k]
  for(const k of ['used','success','critical','hpAffected'])res[k]=res[k]||old[k]
  if(old.isHit())res.evaded=res.missed=false
  for(const k of ['addedStates','removedStates','addedBuffs','addedDebuffs','removedBuffs'])res[k]=Array.from(new Set(old[k].concat(res[k])))
 }
}
wrap(ga,'apply',function(orig,p){
 const s=this.item(),a=this.subject(),id=s&&s.twinSkill
 if(!guest(a)||!id)return orig(p)
 if(id===2584&&this._mean17==null){
  const list=team(a)
  this._mean17=list.reduce((n,x)=>n+x.hpRate(),0)/Math.max(1,list.length)+.15
 }
 const v=orig(p)
 if(!p.result().isHit())return v
 const owns=k=>has(a,k),all=i=>team(a).forEach(x=>add(x,i,a)),enemy=i=>a.opponentsUnit().aliveMembers().forEach(x=>add(x,i,a))
 if(cleanses[id])for(const k of p._states.slice())if(cleanses[id].includes(curses[k]))p.removeState(k)
 if(id===2584){p.setHp(Math.max(1,Math.floor(p.mhp*this._mean17)));p.result().success=true}
 if([1170,1172,1173].includes(id)&&owns(1168))add(p,116,a)
 if(id===73)add(a,345,a)
 if(id===1200&&owns(1202))add(a,121,a)
 if((id===4668||id===4667&&actor(a)===95)&&owns(4677))for(const x of team(a))if(guest(x)&&actor(x)===65)add(x,587,a)
 if(id===692)add(a,owns(1260)?125:66,a)
 if([1170,1172].includes(id))p._spring17=a.actorId()
 if([1118,1120,1122,1123].includes(id)&&owns(1121))add(p,115,a)
 if(id===3246&&owns(3249))add(p,358,a)
 if(id===3318){p._twinSinger=a.actorId();if(owns(624))add(p,56,a)}
 if(this._extra17||this._done17)return v
 this._done17=true
 if(s.damage.elementId===2&&s.stypeId===1&&owns(1210))add(a,122,a)
 if(owns(1097)&&s.twinTypes&&s.twinTypes.includes('A'))all(110)
 if([2317,2318,2320].includes(id)&&owns(2319))all(230)
 if(id===3316&&owns(3420))enemy(460)
 if(id===743&&owns(677))enemy(60)
 if(id===2358||id===2370){add(a,235,a);add(a,234,a)}
 const go=k=>cast(a,k,p)
 if(id===543){
  // Event 92 has two independent branches. Never mix actors from different source saves.
  const origin=a._twinSource.key.split('-').slice(0,2).join('-')+'-'
  const member=who=>team(a).find(z=>guest(z)&&z._twinSource.key===origin+who)
  const leader=member(13),mode=leader&&leader._twinSource.trio19
  if(!mode||mode.team){
   for(const [who,skill] of [[15,632],[14,633],[13,634]]){
    const x=member(who)
    if(x)cast(x,skill,p)
   }
  }
  if(mode&&mode.season)for(let i=0;i<3&&leader.isAlive();i++)cast(leader,634,p)
 }
 if(id===521){if(owns(4595)){go(4594);go(1799);go(4594)}if(owns(1798))go(1799)}
 if(id===379&&owns(736)){go(739);if(owns(1801)&&Math.random()<.02)go(1802)}
 if(id===1200&&owns(1204)){go(1205);if(owns(1267)||Math.random()<.1)go(1206)}
 if([2225,2226,2227].includes(id)&&owns(4533)){
  a._whip17=(a._whip17||0)+1
  if(a._whip17>=3){a._whip17=0;go(4534)}
 }
 if(id===2377){go(owns(2376)?2385:2384);if(owns(2379))team(a).forEach(x=>x.gainTp(20));if(owns(4531))all(539)}
 if(id===2378){if(owns(2383))go(2389);if(owns(4530))go(2389)}
 if(id===3225&&owns(3234))go(3235)
 if(id===3319)for(const e of t.gear(a))if(!e.weapon&&[4204,4999].includes(e.detail?e.detail.original:e.base))go(3316)
 const follow={73:[319,320],1112:[1113,1114],1118:[1119,1123],1170:[1171,1172],2812:[3419,2820],2816:[2817,2818],3226:[3229,3232]}[id]
 if(follow&&owns(follow[0]))go(follow[1])
 return v
})
})(Journey)
