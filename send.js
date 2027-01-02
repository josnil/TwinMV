(function(J){
'use strict'
const fs=require('fs'),p=require('path'),crypto=require('crypto'),w=+J.id
const dir=(J.test?p.join(J.base,process.env.PATH16?'../trip16':'../lab'):p.join(J.base,'../../User/shared'))
fs.mkdirSync(dir,{recursive:true})
function file(n){return p.join(dir,n+'.json')}
function read(n,d){return fs.existsSync(file(n))?JSON.parse(fs.readFileSync(file(n),'utf8')):d}
function put(n,v){let f=file(n),t=f+'.'+process.pid;fs.writeFileSync(t,JSON.stringify(v));fs.renameSync(t,f)}
function wrap(o,k,f){const base=o[k];o[k]=function(...args){return f.call(this,base.bind(this),...args)}}
function fail(e){J.error(e);if(!J.test)window.alert('双世界同步未完成，已保留本地进度。请查看 run.log\n'+e.message)}
const roster=read('actors'+w,[]),images={}
function native(){return $gameParty.allMembers().filter(a=>a&&!a.actor().twin&&!a.actor()._visitor)}
function img(a){
 let o={characterIndex:a.characterIndex(),faceIndex:a.faceIndex()}
 for(let [k,folder] of [['character','characters'],['face','faces'],['battler','sv_actors']]){
  const n=a[k+'Name']()
  if(!n||/[\\/:]/.test(n))continue
  const key=(n.startsWith('$')?'$':'')+'Twin_'+w+'_'+crypto.createHash('sha256').update(folder+'/'+n).digest('hex').slice(0,20)
  const f=p.join(dir,key+'.png')
  if(fs.existsSync(f)){o[k+'Name']=key;continue}
  if(!images[key]&&['.png','.rpgmvp'].some(ext=>fs.existsSync(p.join(J.base,'www/img',folder,n+ext)))){
   const b=images[key]=ImageManager.loadBitmap('img/'+folder+'/',n)
   b.addLoadListener(()=>{try{fs.writeFileSync(f+'.tmp',Buffer.from(b.canvas.toDataURL().split(',')[1],'base64'));fs.renameSync(f+'.tmp',f)}catch(e){J.error(e)}})
  }
  if(images[key])o[k+'Name']=key
 }
 return o
}
// Reuse the local actor-image cache without copying foreign event scripts.
const forms22=['JiangMianQiShi','amz1','amz2']
if(!w)wrap(Scene_Map.prototype,'start',function(orig){
 const v=orig()
 for(const name of forms22)img({characterIndex:()=>0,faceIndex:()=>0,characterName:()=>'',faceName:()=>'',battlerName:()=>name})
 return v
})
function shape22(name){
 if(!forms22.includes(name))return
 const key='Twin_0_'+crypto.createHash('sha256').update('sv_actors/'+name).digest('hex').slice(0,20)
 return fs.existsSync(p.join(dir,key+'.png'))?key:null
}
const foreign22={270:'7eREK1G',226:'2_Brown',287:'8_Green',284:'Shaolin monk powered up-export',394:'Imp_Normal_YED'}
const key22=name=>'Twin_1_'+crypto.createHash('sha256').update('sv_actors/'+name).digest('hex').slice(0,20)
if(w){
 wrap(Scene_Map.prototype,'start',function(orig){
  const value=orig()
  for(const name of Object.values(foreign22))img({characterIndex:()=>0,faceIndex:()=>0,characterName:()=>'',faceName:()=>'',battlerName:()=>name})
  return value
 })
}else{
 wrap(Game_Actor.prototype,'battlerName',function(orig){
  for(const id of this._states||[]){const name=foreign22[$dataStates[id]?.twinState];if(name&&fs.existsSync(p.join(dir,key22(name)+'.png')))return key22(name)}
  return orig()
 })
}
const cache={}
wrap(ImageManager,'loadNormalBitmap',function(orig,url,hue){
 const m=decodeURIComponent(url).match(/\/(\$?Twin_[01]_[a-f0-9]{20})\.png$/)
 if(!m)return orig(url,hue)
 const key=m[1],f=p.join(dir,key+'.png')
 if(!fs.existsSync(f))return this.loadEmptyBitmap()
 if(!cache[key]){
  const b=cache[key]=new Bitmap(1,1),im=new Image()
  b._loadingState='requesting';this._imageCache.add(this._generateCacheKey(url,hue),b);im.onerror=()=>{b._loadingState='loaded';b._callLoadListeners()};im.onload=()=>{b.resize(im.width,im.height);b.context.drawImage(im,0,0);b._setDirty();b._loadingState='loaded';b._callLoadListeners()}
  im.src='data:image/png;base64,'+fs.readFileSync(f).toString('base64')
 }
 return cache[key]
})
function progress(a){
 const l=a.level,x=a.currentLevelExp(),y=a.nextLevelExp()
 return a.isMaxLevel()?1:Math.min(1,Math.max(0,(l-1+(a.currentExp()-x)/Math.max(1,y-x))/Math.max(1,a.maxLevel()-1)))
}
function returned(a){
 const now=progress(a),anchor=a._twinAnchor
 if(!anchor)return now
 if(now===anchor.local)return anchor.exact
 return now===1?1:Math.min(1,anchor.exact+Math.max(0,now-anchor.local))
}
function archive(e){
 const text=JSON.stringify(e),key="equipment-"+crypto.createHash("sha256").update(text).digest("hex")
 if(!fs.existsSync(file(key)))put(key,JSON.parse(text))
 return key
}
function groupTags(note){
 const result={}
 const add=(key,n)=>{
  let i=0
  while(result[i?key+'_'+i:key]!==undefined)i++
  result[i?key+'_'+i:key]=String(n)
 }
 for(const m of note.matchAll(/<(StartWTPushState|StartAEPushState)(\d+):\s*(\d+)%>/g))add(m[1]+m[2],m[3])
 for(const m of note.matchAll(/<(CriticalPushStateTa|CriticalPushStateSu):\s*(\d+)>/g))add(m[1]+m[2],100)
 return result
}

function triggerFields(raw){
 const result={},note=String(raw.note||'')
 Object.assign(result,groupTags(note))
 let self=false
 for(const m of note.matchAll(/<(RecPushState|PushState|PushsubState)(\d+):\s*(\d+)%>/ig)){
  const kind=({recpushstate:'RecPushState',pushstate:'PushState',pushsubstate:'PushsubState'})[m[1].toLowerCase()]
  if(kind==='PushsubState'&&self)continue
  if(kind==='PushsubState')self=true
  const k=kind+m[2]
  let i=0
  while(result[i?k+'_'+i:k]!==undefined)i++
  result[i?k+'_'+i:k]=m[3]
 }
 return result
}

function modifiers(raw){
 const m={},sums={},note=String(raw.note||'')
 for(const [k,v] of Object.entries(raw.meta||{}))if(/^(passive(?:HarmRi|CrHarmRi|HarmRe\d\d|PBST\d|XPBST\d|SPBST\d|APLUS|ELUP\d\d|IRUP|PREE|ASUP|GRUP|EXTTP|WPNM\d\d|PBSTEX[2-7]|XPBSTEX\d)|DepassiveHarmRe\d\d|SkillTypesDvup[A-Z]|SkillPass\d{4}(?:-\d{4})?|StartPushState\d+|SkETypeHarmRi\d+)$/i.test(k)&&Number.isFinite(parseFloat(v)))m[k]=String(v)
 if(/<passivePRETP>/i.test(note))m.passivePRETP='1'
 Object.assign(m,triggerFields(raw))
 const rx=/<(passiveHarmRi|passiveCrHarmRi|SkillTypesDvup[A-Z]):\s*([-+]?\d+)%?>/ig
 let hit;while((hit=rx.exec(note)))sums[hit[1]]=(sums[hit[1]]||0)+Number(hit[2])
 for(const [k,v] of Object.entries(sums))m[k]=String(v)
 return m
}
const dx=window.DreamX&&DreamX.RandomPrefixSuffix
if(dx&&typeof dx.combineWithBaseItem==='function')wrap(dx,'combineWithBaseItem',function(orig,part,item,kind){
 if(!item||!part||!Array.isArray(item.params)||!(item.wtypeId||item.atypeId))return orig(part,item,kind)
 const before=item.params.slice(),start=item.traits.length
 const result=orig(part,item,kind)
 const row={triggers:triggerFields(part),kind,name:String(part.meta.prefixSuffixName||part.name||''),id:part.id,delta:item.params.map((n,k)=>n-before[k]),traits:item.traits.slice(start).map(t=>({code:t.code,dataId:t.dataId,value:t.value}))}
 item._twinRolls=(item._twinRolls||[]).concat([row])
 return result
})

function levelOf(e){
 if(!e)return 0
 const m=String(e.note||'').match(/<req_level:\s*(\d+)>/i)||String(e.note||'').match(/等级需求[:：]\s*(\d+)/)
 return Math.max(0,parseInt(e.meta&&e.meta.req_level,10)||Number(m&&m[1])||0)
}
function detail(e){
 const original=e.originalBaseItemId||e.baseItemId||e.id
 const proto=(e.wtypeId?$dataWeapons:$dataArmors)[original]||e
 const gems=(e.augmentSlotItems||[]).map(x=>{const m=/^item (\d+)$/i.exec(x);return m&&$dataItems[m[1]]?$dataItems[m[1]].name:null}).filter(Boolean)
 const meta=modifiers(e)
 const rates17={}
 if(w)for(const m of String(e.note||'').matchAll(/<((?:AgainUse|ConsumeReduce|SkillCriPush)(?:All|Mf|Zj|\d+)):\s*([+-]?[\d.]+)%>/g))rates17[m[1]]=(rates17[m[1]]||0)+Number(m[2])
 return {extra22:w?J.tw.parseGear22(e.note||""):undefined,bonus20:w&&/<(?:SkillCertainHit|SkillElement|DamageElements|ImmunityBuff|StartRec[HMT]p|StartRomEmePushState)/i.test(e.note)?J.tw.parse20(e.note):undefined,rates17,format:10,required:levelOf(e)||levelOf(proto),icon:e.iconIndex,quality:e.meta&&e.meta.quality,rolls:e._twinRolls||[],links:(e.note.match(/<Share(?:Learn)?Skill:\s*\d+>/ig)||[]).map(x=>+x.match(/\d+/)[0]),original,baseName:proto.name,wtype:e.wtypeId||0,atype:e.atypeId||0,baseParams:proto.params.slice(),upgrades:(e.slotsApplied||[]).slice(),gems,meta,amp:e.elementAmplify||{},flat:e.elementAmplifyN||{},random:!!e.originalBaseItemId}
}
function capture(a,home){
 const suits={}
 const base=e=>(e.baseItemId&&DataManager.getBaseItem(e))||e
 for(const e of a.equips().filter(Boolean))for(const id of base(e).equipSuit||[]){
  const set=window.$dataEquipSuits&&$dataEquipSuits[id]
  if(set&&set.bonuses)suits[id]=set.bonuses.map(b=>({min:b.requirePieces,skills:b.skills||[],states:b.states||[],resist:b.statesResist||[]}))
 }
 const gear=a.equips().map((e,i)=>e&&({i,detail:detail(e),archive:archive(e),suits:base(e).equipSuit||[],name:e.name,id:e.id,base:e.baseItemId||e.id,slot:e.etypeId,params:e.params.slice(),traits:e.traits,weapon:!!e.wtypeId}))
 const skills=a.skills().filter(Boolean).map(s=>({id:s.id,name:s.name,type:s.stypeId,damage:s.damage,effects:s.effects,scope:s.scope,cost:s.mpCost,tp:s.tpCost,hit:s.hitType}))
 // Only export eligibility for the source move. Never copy switches to the other world.
 const trio19=w===1&&a.actorId()===13?{team:a.isLearnedSkill(92),season:!!$gameSwitches.value(272)}:undefined
 const carried27={}
 if(!w)for(const k of [445,207])if(a.isStateAffected(k))carried27[k]=Math.max(1,a._stateTurns[k]||1)
 return {carried27,trio19,seal22:w&&$gameSwitches.value(272),sourceVar22:w?0:Number($gameVariables.value(1))||0,class16:a._classId,course16:a.currentClass().learnings.filter(l=>l.level>1).map(l=>[l.level,l.skillId]),actorLinks:(a.actor().note.match(/<ShareSkill:\s*\d+>/ig)||[]).map(x=>+x.match(/\d+/)[0]),key:w+'-'+home+'-'+a.actorId(),name:a.name(),level:a.level,max:a.maxLevel(),progress:progress(a),img:img(a),gear,skills,suits,learned:a._skills.slice(),base:Array.from({length:8},(_,i)=>a.paramBase(i)),plus:a._paramPlus.slice(),hp:a.hpRate(),mp:a.mpRate()}
}
wrap(DataManager,'saveGameWithoutRescue',function(orig,slot){
 J.tw.published=false
 const sys=$gameSystem
 if(!sys._twinHome)sys._twinHome=crypto.randomBytes(10).toString('hex')
 const done=ok=>{
  if(ok&&slot>0&&sys===$gameSystem)try{
   const team=native().map(a=>capture(a,sys._twinHome))
   const updates=J.tw.guests().map(a=>({key:a._twinSource.key,progress:returned(a)}))
   put('world'+w,{version:1,world:w,slot,at:Date.now(),team,updates})
   J.tw.published=true
   J.log('PUBLISHED',slot,team.length,updates.length)
  }catch(e){fail(e)}
  return ok
 }
 const result=orig(slot)
 return result&&result.then?result.then(done):done(result)
})
J.tw={shape22,levelOf,detail,modifiers,dir,read,put,wrap,fail,roster,native,progress,returned,img,w}
})(Journey)
