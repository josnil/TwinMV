require('./legacy.cjs')
const fs=require('fs')
for(let w of [0,1]){
 const root='./build/'+w+'/',other='./build/'+(1-w)+'/www/data/'
 const cfg=require(root+'rules.json'),dict=cfg.dict
 cfg.order=Object.keys(dict)
 const states=require(other+'States.json'),local=require(root+'www/data/States.json')
 const skills=require(other+'Skills.json'),tags=require(root+'tags.json')
 const unique=(arr,n)=>arr.filter(s=>s&&s.name===n)
 const stateMap={0:0}
 for(let s of states){
  if(!s||!s.name||unique(states,s.name).length!==1)continue
  const matches=unique(local,s.name),t=matches[0]
  if(matches.length!==1||s.restriction!==t.restriction)continue
  if(/^(无法战斗|防御|中毒|黑暗|沉默|愤怒|混乱|魅惑|睡眠|眩晕|灼伤[IⅤⅣⅢⅡⅠV]*|冰冷[IⅤⅣⅢⅡⅠV]*|碎甲[IⅤⅣⅢⅡⅠV]*)$/.test(s.name)||
    (s.note===t.note&&JSON.stringify(s.traits)===JSON.stringify(t.traits)&&s.minTurns===t.minTurns&&s.maxTurns===t.maxTurns&&!/eval|custom|script/i.test(s.note)))stateMap[s.id]=t.id
 }
 const pairs=[[1,1],[2,2],[4,4],[5,5],[6,6],[7,7],[8,8],[9,9],[10,10],[14,29],[372,16]]
 for(const pair of pairs){
  const a=pair[1-w],b=pair[w]
  if(states[a].name!==local[b].name||states[a].restriction!==local[b].restriction)throw Error("state conflict "+a)
  stateMap[a]=b
 }
 const extra=[],recipes={},events=require(other+'CommonEvents.json')
 if(!w){
  for(const id of [63,72,281,291,292,293,294,295,296,352,55,56,224,114,139,142,149,152,155,157,160,162,166,168,170,193,196,235,246,245,244,267,277,285,307,312,353,362]){
   const s=states[id],traits=[]
   for(const t of s.traits){
    if([21,22,23,34,61,62].includes(t.code))traits.push(t)
    if(t.code===42&&[1,2].includes(t.dataId))traits.push({...t,dataId:3-t.dataId})
    if([13,14].includes(t.code)&&stateMap[t.dataId])traits.push({...t,dataId:stateMap[t.dataId]})
   }
   const key=local.length+extra.length
   stateMap[id]=key
   const {autoRemovalTiming,chanceByDamage,maxTurns,minTurns,motion,name,priority,removeAtBattleEnd,removeByDamage,removeByRestriction,removeByWalking,restriction,stepsToRemove}=s
      const bonus={},amps={},fixed={}
   for(const m of s.note.matchAll(/^\s*(mhp|mmp|atk|def|mat|mdf|agi|luk)\s*=\s*([+-]?\d+)\s*$/gim))fixed[["mhp","mmp","atk","def","mat","mdf","agi","luk"].indexOf(m[1].toLowerCase())]=+m[2]
   for(const m of s.note.matchAll(/<Element Amplify (\d+):\s*([+-]?\d+)%>/g))amps[m[1]]=Number(m[2])/100
   for(const m of s.note.matchAll(/<(passiveHarmRe\d\d|passiveHarmRi|passiveCrHarmRi):\s*([+-]?\d+)>/g))bonus[m[1]]=+m[2]
   const regen=Number((s.note.match(/<Regen Formula:\s*(\d+)>/)||[])[1]||0)
   extra.push({id:key,twinState:id,twinEffect:{bonus,amps,fixed,regen},autoRemovalTiming,chanceByDamage,maxTurns,minTurns,motion,name,priority,removeAtBattleEnd,removeByDamage,removeByRestriction,removeByWalking,restriction,stepsToRemove,traits,note:'',iconIndex:64,overlay:0,message1:'',message2:'',message3:'',message4:''})
  }
  for(const id of [145,146,149,150,339,396,402,403,426,529,531,571,572,574,1074]){
   const entries=events[id].list
   if(entries.map(x=>x.code).join(',')!=='111,111,339,0,412,0,412,0')continue
   const [a,b,c]=entries.map(x=>x.parameters)
   if(a[0]===4&&a[2]===0&&b[0]===4&&b[2]===3&&b[1]===a[1]&&c[0]===1&&c[1]===a[1]&&c[3]===-2)recipes[id]={actor:a[1],requires:b[3],extra:[c[2]]}
  }
  for(const [id,weapon,needs,extra] of [[116,true,[1100],[971]],[126,false,[241],[1045]],[121,false,[1564,1565],[987]],[130,false,[1595,1596],[1049]],[530,false,[4167],[2848]],[161,false,[1600],[1271,1272]]])recipes[id]={weapon,needs,extra}
 }
 if(!w)Object.assign(recipes,{
  75:{weapon:false,needs:[488],extra:[452]},73:{weapon:false,needs:[481],extra:[454]},
  110:{actor:30,requires:822,chance:0.15,extra:[824]},
  404:{actor:73,requires:2740,extra:[2738]},
  100:{random:true,extra:[352,353,354]}
 })
 // Preserve every previously assigned state ID. Append reviewed templates only.
 const simple=w?[91,92,155,470,448,505,521,596,623,673,674,729]:[111,100,130,32,53,31,92,375,420,263,272,46,182,192,131,342,421]
 const dots=w?[364,365,379,393,438,459,468,503,516,531,535,619,625,626,632,660,672,678]:[33,35,48,69,70,84,89,90,91,93,135,164,176,177,181,243,306,318,321,347,365,382,431,472,497,132]
 for(const id of simple.concat(dots)){
  const s=states[id]
  if(stateMap[id]||!s.removeAtBattleEnd)continue
  const dot=s.note.match(/<DoT Formula:\s*(\d+)>/i)
  if(dots.includes(id)&&(!dot||/<(?:custom|passive|DoT Element|DoT Variance)/i.test(s.note)))continue
  if(s.traits.some(t=>![11,21,22,23,34,42].includes(t.code)))continue
  const fixed={}
  for(const m of s.note.matchAll(/^\s*(mhp|mmp|atk|def|mat|mdf|agi|luk)\s*=\s*([+-]?\d+)\s*$/gim))fixed[['mhp','mmp','atk','def','mat','mdf','agi','luk'].indexOf(m[1].toLowerCase())]=+m[2]
  const traits=s.traits.map(t=>t.code===42?{...t,dataId:3-t.dataId}:t)
  const key=local.length+extra.length
  stateMap[id]=key
  const state={...s,id:key,twinState:id,twinEffect:{fixed,bonus:{},amps:{},regen:0},traits,note:'',iconIndex:s.restriction?8:64,overlay:0,message1:'',message2:'',message3:'',message4:''}
  if(dot)Object.assign(state,{dotAnimation:0,dotFormula:'var value = '+Number(dot[1])+'; healing = false;'})
  extra.push(state)
 }

 const plugLine=fs.readFileSync(other+'../js/plugins.js','utf8').split('\n').find(l=>l.includes('"GT_EquipSuitCore"'))
 const db=JSON.parse(plugLine.trim().replace(/,$/,'')).parameters
 cfg.suitBook={}
 for(const [key,value] of Object.entries(db)){
  if(!/^Suit \d+$/.test(key)||!value)continue
  const suit=JSON.parse(value),steps=[]
  for(const b of JSON.parse(suit.SuitBonuses||'[]').map(JSON.parse)){
   const adds=[]
   for(const [field,kind,keys] of [['ParamBonuses','param','MHP MMP ATK DEF MAT MDF AGI LUK'],['XParamBonuses','xparam','HIT EVA CRI CEV MEV MRF CNT HRG MRG TRG'],['BResultBonuses','bResult','EXP GOLD ITEM']]){
    for(const m of JSON.parse(b[field]||'[]').map(JSON.parse)){
     const index=keys.split(' ').indexOf(m.ParamName)
     if(index<0||Number(m.ParamRate)!==1||!Number.isFinite(+m.ParamPlus))throw Error(key+' '+field)
     // GT_EquipSuitCore assigns each stat within a tier. Later rows replace earlier rows, including zero.
     const prior=adds.findIndex(a=>a.kind===kind&&a.index===index)
     if(prior>=0)adds.splice(prior,1)
     if(+m.ParamPlus)adds.push({kind,index,amount:+m.ParamPlus})
    }
   }
   steps.push({min:+b.RequirePieces,adds})
  }
  cfg.suitBook[key.slice(5)]={name:suit.SuitName,steps}
 }
 // Keep 0.6 generated state IDs stable.
 for(const id of (w?[373,380,409,415,465,479,491,502,507,511,524,541,559,585,594,661,681,686,726,729]:[36,42,47,65,67,71,87,88,103,124,136,165,167,183,223,227,241,262,274,393])){
  const s=states[id]
  if(stateMap[id]||(!s.removeAtBattleEnd&&!s.autoRemovalTiming))continue
  const fixed={}
  for(const m of s.note.matchAll(/^\s*(mhp|mmp|atk|def|mat|mdf|agi|luk)\s*=\s*([+-]?\d+)\s*$/gim))fixed[['mhp','mmp','atk','def','mat','mdf','agi','luk'].indexOf(m[1].toLowerCase())]=+m[2]
  const traits=s.traits.map(t=>t.code===42?{...t,dataId:3-t.dataId}:t)
  if(!s.restriction&&!traits.length&&!Object.keys(fixed).length&&!(w&&id===524))continue
  const key=local.length+extra.length
  stateMap[id]=key
  const o={...s,id:key,twinState:id,twinEffect:{fixed,bonus:{},amps:{},regen:0},traits,note:'',iconIndex:64,overlay:0,message1:'',message2:'',message3:'',message4:''}
  if(w&&id===524)Object.assign(o,{dotAnimation:0,dotFormula:'var value = a ? a.mat * 2 : 0; healing = true;'})
  extra.push(o)
 }

 // Only isolated, actor-local common events. Never run source interpreter commands.
 if(!w){
  for(const event of events.filter(Boolean)){
   if(recipes[event.id])continue
   const list=event.list,seq=list.map(e=>e.code).join(',')
   const flat=seq==='111,111,339,0,412,0,412,0'||seq==='111,111,339,0,411,0,412,0,412,0'
   const roll=seq==='122,111,111,111,339,0,412,0,412,0,412,0'
   if(!flat&&!roll)continue
   const [a,b,c]=list.slice(roll?2:0).map(e=>e.parameters)
   if(a[0]!==4||a[2]!==0||b[0]!==4||b[2]!==3||b[1]!==a[1]||c[0]!==1||c[1]!==a[1]||c[3]!==-2||!skills[c[2]]||![1,2,3,4,5,6].includes(skills[c[2]].scope))continue
   let chance=1
   if(roll){
    const [r,t]=list.map(e=>e.parameters)
    if(r[0]!==r[1]||r[2]!==0||r[3]!==2||r[4]!==1||t[0]!==1||t[1]!==r[0]||t[2]!==0||![1,2].includes(t[4]))continue
    chance=t[4]===2?t[3]/r[5]:(r[5]-t[3]+1)/r[5]
   }
   recipes[event.id]={actor:a[1],requires:b[3],extra:[c[2]],chance,script:event.id}
  }
  for(const id of [279,372,417,515,522,585,590,332,392,440,463,527,327,336,439,361,444,458,491]){
   const s=states[id]
   if(stateMap[id]||!s.removeAtBattleEnd)throw Error('check new status '+id)
   const key=local.length+extra.length,bonus={},fixed={}
   for(const m of s.note.matchAll(/^\s*(mhp|mmp|atk|def|mat|mdf|agi|luk)\s*=\s*([+-]?\d+)\s*$/gim))fixed[['mhp','mmp','atk','def','mat','mdf','agi','luk'].indexOf(m[1].toLowerCase())]=+m[2]
   for(const m of s.note.matchAll(/<(passiveHarmRe\d\d):\s*(\d+)>/g))bonus[m[1]]=+m[2]
   stateMap[id]=key
   const o={...s,id:key,twinState:id,twinEffect:{bonus,fixed,amps:{},regen:0},note:'',iconIndex:64,overlay:0,message1:'',message2:'',message3:'',message4:''}
   const regen=({585:4,458:4,392:2,440:2,527:5})[id]
   if(regen)Object.assign(o,{dotAnimation:0,dotFormula:'var value = a ? a.mat * '+regen+' : 0; healing = true;'})
   extra.push(o)
  }
 }else{
  recipes[118]={weapon:false,needs:[155],extra:[274],script:118,randomTarget:true}
  recipes[164]={requires:551,extra:[476],script:164}
  recipes[426]={requires:541,extra:[389],script:426}
 }

 if(!w){
  for(const id of [143,144,150,171,247,249,257,255,256,254,253,325,449,450,534,563,225,175,187,316,326,386,388,398,401,436,488,490,530,531,11,172,188,190,228,231,239,367,374,461,414,447,519,521,524,523,525,541,542,570,583,584,588,589,445,533,430,446,453,452]){
   const s=states[id]
   if(stateMap[id]||!s.removeAtBattleEnd)throw Error('status '+id)
   const key=local.length+extra.length,bonus={},fixed={}
   const traits=s.traits.map(t=>{
    if(t.code===42&&[1,2].includes(t.dataId))return {...t,dataId:3-t.dataId}
    if(t.code===14&&stateMap[t.dataId])return {...t,dataId:stateMap[t.dataId]}
    if([12,21,22,23,34].includes(t.code))return t
    throw Error('trait '+id+JSON.stringify(t))
   })
   for(const m of s.note.matchAll(/^\s*(mhp|mmp|atk|def|mat|mdf|agi|luk)\s*=\s*([+-]?\d+)\s*$/gim))fixed[['mhp','mmp','atk','def','mat','mdf','agi','luk'].indexOf(m[1].toLowerCase())]=+m[2]
   for(const m of s.note.matchAll(/<(passiveHarmRe\d\d):\s*(\d+)>/g))bonus[m[1]]=+m[2]
   if(!Object.keys(fixed).length&&!Object.keys(bonus).length&&!traits.length)throw Error('empty '+id)
   stateMap[id]=key
   extra.push({...s,id:key,twinState:id,twinEffect:{bonus,fixed,amps:{},regen:0},traits,note:'',iconIndex:64,overlay:0,message1:'',message2:'',message3:'',message4:''})
  }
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

 if(w){
  for(const [id,armor,skill] of [[161,216,470],[290,389,637],[289,388,636],[228,289,570],[207,216,560],[248,316,585],[353,527,830],[332,301,756],[464,749,1110],[462,759,1104]]){
   const check=events[id].list.map(x=>x.parameters.join(' ')).join(' ')
   if(!check.includes('setSkill('+skill+')')||!check.includes('['+armor+']'))throw Error('changed script '+id)
   recipes[id]={weapon:id===332,needs:[armor],extra:[skill],script:id,randomTarget:skills[skill].scope===1}
  }
  recipes[26]={requires:83,extra:[281],script:26}
  recipes[28]={requires:83,extra:[286],script:28}
  for(const [id,source,key,formula] of [[224,439,222,'a.agi*3'],[225,440,287,'a.atk*1.8'],[300,468,447,'2000'],[358,494,547,'725+a.atk*7-b.def*2']]){
   const s=states[source],index=local.length+extra.length
   if(stateMap[source]||!events[id].list.some(x=>String(x.parameters[0]).includes('addState('+source+')')))throw Error('check script '+id)
   extra.push({...s,id:index,twinState:source,twinEffect:{bonus:{},fixed:{},amps:{},regen:0},traits:[],note:'',iconIndex:64,overlay:0,message1:'',message2:'',message3:'',message4:'',dotAnimation:0,dotFormula:'var value = a ? Math.max(0,'+formula+') : 0; healing = false;'})
   recipes[id]={...(id===300?{requires:key}:{weapon:id===224,needs:[key]}),script:id,extra:[],mark:index,markName:s.name}
  }
 }

 if(!w){
  for(const id of [43,60,347]){
   const key=local.length+extra.length,s=states[id]
   if(stateMap[id])throw Error('duplicate '+id)
   stateMap[id]=key
   const o={...s,id:key,twinState:id,twinEffect:{bonus:{},amps:{},fixed:{},regen:0},note:'',iconIndex:64,overlay:0,message1:'',message2:'',message3:'',message4:''}
   if(id===43||id===347)Object.assign(o,{dotAnimation:0,dotFormula:id===43?'var value = a ? Math.max(0,1025+a.atk*7-b.def*2) : 0; healing = false;':'var value=200; healing=false;'})
   extra.push(o)
  }
  for(const [id,weapon,needs,skill] of [[18,true,[196],150],[88,false,[648],447],[72,true,[402],455],[107,false,[932,933],799],[129,false,[1602,1603],1046],[123,false,[1576,1577],994],[128,false,[1597,1598],1043],[390,true,[1418],2633]]){
   const ev=events[id].list.map(x=>x.parameters.join(' ')).join(' ')
   if(!ev.includes('setSkill('+skill+')')||!needs.every(k=>ev.includes('['+k+']')))throw Error('check '+id)
   recipes[id]={weapon,needs,extra:[skill],script:id,randomTarget:skills[skill].scope===1}
  }
  recipes[17]={requires:57,extra:[47],script:17,randomTarget:true}
  recipes[78]={weapon:false,needs:[506],extra:[],script:78,mark:stateMap[43],markName:'猛击之伤'}
  recipes[96]={actor:33,requires:677,extra:[],script:96,mark:stateMap[60],markName:'封禁之术'}
  for(const id of [80,81,82])recipes[id]={actor:6,requires:513,chance:.2,boost:[1239],boostRate:1,extra:[514+id-80],script:id}
  recipes[406]={actor:76,requires:2755,chance:.2,boost:[2763],boostRate:1,extra:[2760],script:406}
  recipes[84]={actor:23,requires:532,extra:[533,534],optional:[[732,733,1],[4487,733,5]],script:84}
  recipes[28]={actor:25,chance:.2,boost:[545],boostRate:.3,extra:[228],script:28}
  recipes[106]={actor:3,chance:.5,boost:[1235,4589],boostRate:1,extra:[748],script:106}
  recipes[151]={actor:3,extra:[],optional:[[1235,1237,1],[4589,1222,1]],script:151}
 }

 cfg.extra=extra

 cfg.stateMap=stateMap
 const report=[],notes={}
 const links=note=>Array.from(note.matchAll(/<Share(?:Learn)?Skill:\s*(\d+)>/ig),m=>+m[1]);const numbers=(note)=>{
  const out={}
  for(let m of note.matchAll(/<(passive(?:PBST[0-7]|[XS]PBST\d|IRUP|HarmRi|CrHarmRi|APLUS|GRUP|PREE|ASUP|ELUP\d\d|HarmRe\d\d)|DepassiveHarmRe\d\d|SkillPass\d{4}(?:-\d{4})?|SkETypeHarmRi\d+|SkillTypesDvup[A-Z]|Element Amplify \d+):\s*([+-]?\d+(?:\.\d+)?%?)\s*>/gi))out[m[1]]=m[2]
  return out
 }
 for(let s of skills){
  if(!s||!s.name.trim())continue
  if((w&&[3,4].includes(s.stypeId)&&/<passive/i.test(s.note))||s.stypeId===(w?5:4)||(!w&&s.stypeId===5&&/^(装备|套装)[:：]/.test(s.name))){
   let obj=numbers(s.note)
   if(/<passivePRETP>/i.test(s.note))obj.passivePRETP='1'
   for(const m of s.note.matchAll(/<(passive(?:EXTTP|WPNM\d\d)):\s*(\d+%?)>/g))obj[m[1]]=m[2]
   for(const m of s.note.matchAll(/<(passive(?:PBSTEX[2-7]|XPBSTEX\d)):\s*([-+]?\d+%?,(?:HP|MP|TP)(?:UP|LW),\d+)>/g))obj[m[1]]=m[2]
   for(let m of s.note.matchAll(/<StartPushState(\d+):\s*(\d+)%>/ig))if(extra.some(x=>x.twinState===+m[1]))obj['StartPushState'+m[1]]=m[2]
   for(let m of s.note.matchAll(/<passiveSTREG(\d+)>/gi)){const id=stateMap[+m[1]];if(id)obj["passiveSTREG"+String(id).padStart(4,"0")]="1"}
   for(const m of s.note.matchAll(/<passiveATKST(\d+):\s*(\d+)%?>/gi)){
    const localId=stateMap[+m[1]]
    if(localId)obj['passiveATKST'+String(localId).padStart(4,'0')]=m[2]
   }
   if(!w)for(const m of s.note.matchAll(/<(RecPushState|PushState|PushsubState)(\d+):\s*(\d+)%>/g)){
    if(!stateMap[+m[2]])continue
    const k=m[1]+m[2]
    let j=0;while(obj[j?k+'_'+j:k]!==undefined)j++
    if(m[1]!=='PushsubState'||j===0)obj[j?k+'_'+j:k]=m[3]
   }
   if(!w)for(const [k,v] of Object.entries(groupTags(s.note)))if(stateMap[+k.match(/\d+/)[0]])obj[k]=v
   if(Object.keys(obj).length)tags[s.id]=obj
   notes[s.id]={name:s.name,links:links(s.note),share:/<Share:ShareSkill>/i.test(s.note)}
   continue
  }
  if(![1,2].includes(s.stypeId))continue
  let reason=''
  const stripped=s.damage.formula.replace(/\b[ab]\.(?:atk|def|mat|mdf|agi|luk|mhp|mmp|hp|mp|tp)\b/g,'1').replace(/Math\.(?:floor|round|ceil|max|min|abs|sqrt)\s*\(/g,'(')
  if(![0,1,2,3,4,5,6].includes(s.damage.type)||s.damage.elementId>10)reason='元素或伤害类型'
  else if(s.damage.type&&(!/^[\d+*/ .()?:<>=!,\s\-]+$/.test(stripped)||/\/[*/]|\+\+|--|[^=<>!]=[^=]/.test(stripped)))reason='自定义公式'
  else if(!s.damage.type&&!s.effects.length)reason='脚本或无基础效果'
  else if(/<(?:custom|passive|hide in battle|limited uses|hp cost|mp cost|tp cost|warmup|skill cost item)/i.test(s.note))reason='特殊条件'
  let effects=[],proc=null
  for(let e of s.effects){
   if(!w&&s.id===623&&e.code===44&&e.dataId===91)continue
   if(e.code===44&&recipes[e.dataId]){proc=recipes[e.dataId];continue}if([21,22].includes(e.code)){
    if(stateMap[e.dataId]===undefined){reason='专属状态'+e.dataId;break}
    effects.push({...e,dataId:stateMap[e.dataId]})
   }else if([11,12,13,31,32,33,34,41].includes(e.code))effects.push(e)
   else {reason=e.code===44?'公共事件'+e.dataId:'特殊效果'+e.code;break}
  }
    if(!w&&s.id===1822){reason='';effects=local.filter(x=>x&&x.name==='中毒').map(x=>({code:22,dataId:x.id,value1:1,value2:0}))}
  if(!reason||dict[s.id]){
   const {name,description,scope,hitType,mpCost,tpCost,occasion,repeats,successRate,speed,tpGain,requiredWtypeId1,requiredWtypeId2}=s
   let cd=Number((s.note.match(/<Cooldown:\s*(\d+)>/i)||[])[1]||0)
   const steal=Number((s.note.match(/<HP Life Steal:\s*(\d+)%>/i)||[])[1]||0)
   if(!dict[s.id])cfg.order.push(String(s.id))
      const seq=(s.note.match(/<target action>([\s\S]*?)<\/target action>/i)||[])[1]||""
   const parts=seq.split(/\r?\n/).map(l=>l.trim()).filter(Boolean)
   let baseHits=0,conditions=[],gates=[]
   for(const line of parts){
    if(/^if /i.test(line)){gates.push(line);continue}
    if(/^end$/i.test(line)){gates.pop();continue}
    if(!/^action effect$/i.test(line))continue
    if(!gates.length)baseHits++
    else if(gates.length===1){const g=gates[0].match(/^if user\.(?:_skills\.includes\((\d+)\)|has(Weapon|Armor)\(\$data(?:Weapons|Armors)\[(\d+)\]\))$/i);if(g)conditions.push(g[1]?{skill:+g[1]}:{weapon:g[2]==="Weapon",id:+g[3]})}
   }
   dict[s.id]={baseHits:Math.max(1,baseHits),conditions,proc,twinTypes:((s.note.match(/<SkillTypes:\s*\[([^\]]+)\]/i)||[])[1]||"").match(/[A-Z]/g)||[],name,description,scope,hitType,mpCost,tpCost,occasion,repeats,successRate,speed,tpGain,requiredWtypeId1,requiredWtypeId2,damage:s.damage,effects,stypeId:3-s.stypeId,twinCD:cd,twinSteal:steal}
   reason=/Action>|<Action Sequence/i.test(s.note)?'基础效果，演出另核':'基础规则'
  }
  report.push([s.id,s.name,reason])
 }
  for(let id of Object.keys(dict)){
  const rule=dict[id]
  if(rule.proc&&rule.proc.extra.concat((rule.proc.optional||[]).map(x=>x[1])).some(x=>!dict[x])){
   const row=report.find(r=>r[0]===Number(id));if(row)row[2]='追击技能未适配'
   delete dict[id]
  }
 }
 cfg.order=cfg.order.filter(id=>dict[id])
 cfg.notes=notes
 cfg.innate={}
 for(const a of require(other+"Actors.json").filter(Boolean)){
  const c=require(other+"Classes.json")[a.classId];cfg.innate[a.id]=[...new Set(a.traits.concat(c?c.traits:[]).filter(t=>t.code===43&&skills[t.dataId]&&!/^(套装|觉醒|羁绊|装备[:：])/.test(skills[t.dataId].name)).map(t=>t.dataId))]
 }
 const suitSkills=new Set()
 const equip={}
 for(const k of ["Weapons","Armors"])for(const e of require(other+k+".json"))if(e&&e.name)equip[(k==="Weapons"?"w":"a")+e.id]={name:e.name,params:e.params,wtype:e.wtypeId||0}
 cfg.equipment=equip
 cfg.items=require(other+"Items.json").map(x=>x&&x.name)
 for(const [file,data] of Object.entries({'rules.json':cfg,'tags.json':tags,'coverage.json':report}))fs.writeFileSync(root+file,JSON.stringify(data))
 const all=Object.values(dict)
 console.log(w,all.length,'effects',all.filter(s=>s.effects.length).length,'cd',all.filter(s=>s.twinCD).length,'steal',all.filter(s=>s.twinSteal).length,'tags',Object.keys(tags).length,'states',Object.keys(stateMap).length)
}





require("./group13.cjs")
