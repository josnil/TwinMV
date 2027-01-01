const db=n=>require('./build/1/www/data/'+n+'.json'),s=db('Skills'),e=db('CommonEvents'),st=db('States'),r=require('./build/0/rules.json')
const ids=[518,73,319,543,521,89,379,692,743,1097,1112,1118,1119,1121,1179,1170,1171,1173,2033,2028,1200,1201,1210,2089,2091,2095,2110,2225,2226,2227,2298,2317,2318,2320,2358,2584,2377,2378,2343,2525,2516,2526,2527,2690,2693,2698,2737,2683,2750,2812,2816,2813,2814,3214,3225,3226,3230,3249,3269,3283,3316,3319,3321,3318,3633,4623,4668,4670,4671,4674]
const fs=require('fs'),cov=require('./build/0/coverage.json'),tags=require('./build/0/tags.json')
const local=require('./build/0/www/data/States.json')
const pick=(obj,keys)=>Object.fromEntries(keys.split(' ').map(k=>[k,obj[k]]))
for(const i of [64,66,110,112,115,117,118,119,120,122,125,191,195,229,230,233,278,288,345,356,358,363,368,371,376,460,586,591,133,313,451,459,493,234,539,116,121,587,412,248,338,389,141,464]){
 if(r.stateMap[i])continue
 const a=st[i],id=r.extra[r.extra.length-1].id+1
 const fx={bonus:{},amps:{},fixed:{},regen:0,group13:true,critical:i===356||i===412,certain:i===591}
 for(let [,key,v] of a.note.matchAll(/<(passive\w+):\s*([+-]?\d+)/gi))fx.bonus[key]=+v
 for(let [,key,v] of a.note.matchAll(/<Element Amplify (\d+):\s*([+-]?\d+)%/gi))fx.amps[key]=+v/100
 for(let [,key,v] of a.note.matchAll(/\b(atk|def|mat|mdf|agi|luk)\s*=\s*([+-]?\d+)/gi))fx.fixed['atk def mat mdf agi luk'.split(' ').indexOf(key)+2]=+v

 if(i===122)fx.fixed[6]=30
 if(i===371)for(let k=2;k<8;k++)fx.fixed[k]=35
 if([115,358].includes(i))for(let k=1;k<=9;k++)fx.bonus['passiveHarmRe0'+k]=i===115?500:750
 const traits=a.traits.filter(t=>[11,14,21,22,23,34,42,61].includes(t.code)).map(t=>({...t,dataId:t.code===14?r.stateMap[t.dataId]:t.code===42?3-t.dataId:t.dataId})).filter(t=>t.dataId!=null)
 r.stateMap[i]=id
 r.extra.push({...a,id,name:i===338?'死亡印记':a.name,traits,twinState:i,twinEffect:fx,note:'',iconIndex:64,overlay:0,message1:'',message2:'',message3:'',message4:'',dotAnimation:0,dotFormula:''})
}
const active=ids.filter(i=>s[i].stypeId!==4&&![2525,2526,2527].includes(i))
const hits={521:5,379:5,2227:5,2358:3,2370:3,3226:5}
const gates={521:[685,685,3556],2225:[3409],2226:[3409],2227:[3409],3226:[3229,3229]}
const cleanses={}
for(const i of [...active,2529,2370,739,1123,1172,1205,2384,2385,2820,3232]){
 const a=s[i],q={...pick(a,'name description scope hitType mpCost tpCost occasion repeats successRate speed tpGain requiredWtypeId1 requiredWtypeId2 damage'),baseHits:hits[i]||1,conditions:(gates[i]||[]).map(skill=>({skill})),proc:null,twinTypes:((a.note.match(/<SkillTypes:\s*\[([^\]]+)\]/i)||[])[1]||'').match(/[A-Z]/g)||[],stypeId:3-a.stypeId,twinCD:+(a.note.match(/<Cooldown:\s*(\d+)/i)||[])[1]||0,twinSteal:0}
 if(i===2529){
  q.proc={actor:71,requires:2534,extra:[2542],chance:1,script:364}
  r.notes[i]={name:a.name,links:[],share:false}
 }
 if(i===2750)q.scope=2
 if(i===2089)q.scope=8
 if(i===543)q.damage={...q.damage,type:0}
 q.effects=a.effects.filter(x=>x.code!==44).map(x=>{
 if(![21,22].includes(x.code))return x
 const dataId=x.dataId===1?1:r.stateMap[x.dataId]
 if(dataId==null)throw Error(i+'/'+x.dataId)
 return {...x,dataId}
 })
 const types=(a.note.match(/<Remove BuffType>([\s\S]*?)<\/Remove BuffType>/i)||[])[1]
 if(types)cleanses[i]=types.trim().split(/\s+/)
 if(!r.dict[i])r.order.push(String(i))
 r.dict[i]=q
 const row=cov.find(x=>+x[0]===i);if(row)row[2]='0.17 职业效果，特殊条件另核'
}
const curses={}
for(const a of [...local,...r.extra].filter(Boolean)){
 const src=a.twinState?st[a.twinState]:a
 if(!src)continue
 const type=(src.note.match(/<BuffType:\s*([^>]+)>/i)||[])[1]
 if(type)curses[a.id]=type.trim()
}
tags[3283]={StartPushState0368:'100%'}
tags[518]={passiveEARM02:'1',passiveEARM03:'1'}
tags[692]={passiveHarmRi:'10'}
r.notes[692]={name:s[692].name,links:[],share:false}
console.log(active.length,r.order.length,cleanses,active.filter(i=>r.dict[i].stypeId<1),r.extra[r.extra.length-1].id)
for(const [key,val] of Object.entries({rules:r,coverage:cov,tags,special17:{cleanses,curses}}))fs.writeFileSync('build/0/'+key+'.json',JSON.stringify(val))
const gear17={},stats=[],bonus20={equipment22:{},tags:{},states:r.stateMap}
for(const [prefix,items] of [['w',db('Weapons')],['a',db('Armors')],['s',s]]){
 for(const a of items.filter(Boolean)){
  const recognized=a.note.match(/<Custom Parameters>[\s\S]*?<\/Custom Parameters>|<BuffTime(?:Add|Reduce)>[\s\S]*?<\/BuffTime(?:Add|Reduce)>|<(?:SkETypeAllT|SkETypeAll:\s*\d+|RemoveWeaponS:\s*\d+|passiveEARM\d{2}|passiveEWPN\d{2}|passiveSTREG\d{4})>/gi)
  if(recognized)bonus20.equipment22[prefix+a.id]=recognized.join('\n')
  const incoming=a.note.match(/<(?:SkillCertainHits|SkillCertainHit|SkillElement\d+|DamageElements|DontEle|StartRec[HMT]p|StartRomEmePushState\d+)(?::\s*[+-]?\d+%?)?>/ig)
  const immunity=a.note.match(/<ImmunityBuff(?:Obbs)?>[\s\S]*?<\/ImmunityBuff(?:Obbs)?>/ig)
  if(incoming||immunity)bonus20.tags[prefix+a.id]=[...(incoming||[]),...(immunity||[])].join('')
  const v={}
  for(const [,key,n] of a.note.matchAll(/<((?:AgainUse|ConsumeReduce|SkillCriPush)(?:All|Mf|Zj|\d+)):\s*([+-]?[\d.]+)%>/g))v[key]=+n
  if(prefix==='s'){
   if(!r.notes[a.id]||/^(羁绊|觉醒|技能树)/.test(a.name))continue
   for(const [,key,n] of a.note.matchAll(/<(RecPushState\d+):\s*(\d+)%>/g))if(r.stateMap[+key.slice(12)])v[key]=+n
  }
  if(!Object.keys(v).length)continue
  if(prefix==='s')tags[a.id]=Object.assign(tags[a.id]||{},v)
  else gear17[prefix+a.id]=v
  stats.push([prefix,a.id,a.name,JSON.stringify(v)])
 }
}
fs.writeFileSync('build/0/bonus20.json',JSON.stringify(bonus20))
Object.assign(tags,{2028:{PushState0191:100},3633:{PushsubState0376:50},3321:{RecPushState0371:65},2814:{curseGuard17:1},2953:{curseGuard17:1,magicGuard17:1}})
fs.writeFileSync('build/0/tags.json',JSON.stringify(tags))
fs.writeFileSync('build/0/special17.json',JSON.stringify({gear17,cleanses,curses,state:r.stateMap}))
