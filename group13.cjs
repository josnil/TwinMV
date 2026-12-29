const fs=require('fs'),assert=require('assert')
const r=require('./build/0/rules.json'),tags=require('./build/0/tags.json'),states=require('./build/1/www/data/States.json')
const ids=[479,275,251,331,238,240,380,537,483,484,487,145,146,147,462,468,478,113,189,194,232,276,359,360,364,366,578,443,520,577,596,476,465,163,252,185,237,540,608,555,556,528,576,270]
const records=new Map()
for(const sk of require('./build/1/www/data/Skills.json').filter(Boolean)){
 for(const x of sk.note.matchAll(/<(StartWTPushState|StartAEPushState)(\d+):\s*(\d+)%>|<(CriticalPushStateTa|CriticalPushStateSu):\s*(\d+)>/g)){
  const n=+(x[2]||x[5]),key=x[1]||x[4]
  if(!records.has(n))records.set(n,[])
  records.get(n).push({kind:'Skills',id:sk.id,key,chance:+(x[3]||100)})
 }
}
for(const id of ids){
 const s=states[id],bonus={},fixed={},amps={}
 assert(s.removeAtBattleEnd&&(!/Custom|Eval/i.test(s.note)||[163,252,555,270].includes(id)))
 assert(s.traits.every(t=>[11,22,23].includes(t.code)||t.code===14&&r.stateMap[t.dataId]))
 for(const m of s.note.matchAll(/<(DepassiveHarmRe[0-9]{2}|SkETypeHarmRi2|passiveHarmRe\d\d|passiveHarmRi|passiveCrHarmRi|SkillTypesDvup[ABC]):\s*([+-]?\d+)%?>/g))bonus[m[1]]=+m[2]
 for(const m of s.note.matchAll(/<Element Amplify (\d+):\s*([+-]?\d+)%>/g))amps[m[1]]=+m[2]/100
 for(const m of s.note.matchAll(/^\s*(atk|def|mat|mdf|agi|luk)\s*=\s*([+-]?\d+)\s*$/gim))fixed[['mhp','mmp','atk','def','mat','mdf','agi','luk'].indexOf(m[1].toLowerCase())]=+m[2]
 const key=980+ids.indexOf(id)
 assert(!r.stateMap[id]||r.stateMap[id]===key)
 const twinEffect={bonus,fixed,amps,regen:0,group13:true,certain:s.note.includes('<SkillCertainHits>'),critical:s.note.includes('<HitDamageMustCritical>')}
 assert([163,555,556,576].includes(id)||Object.keys({...fixed,...bonus,...amps}).length||s.traits.length||twinEffect.certain||twinEffect.critical,id)
 const traits=s.traits.map(t=>t.code===14?{...t,dataId:r.stateMap[t.dataId]}:t)
 const entry={...s,traits,id:key,twinState:id,twinEffect,note:'',iconIndex:64,overlay:0,message1:'',message2:'',message3:'',message4:''}
 if(r.stateMap[id])assert.deepStrictEqual(r.extra.find(x=>x.id===key),entry)
 else{assert(!r.extra.some(x=>x.id===key));r.stateMap[id]=key;r.extra.push(entry)}
 const group={sources:records.get(id)||[]}
 if(id===556)continue
 for(const src of group.sources)if(src.kind==='Skills'){
  assert(r.notes[src.id],src.id)
  const tag=tags[src.id]||(tags[src.id]={})
  delete tag[src.key+id]
  const raw=Array.from(require('./build/1/www/data/Skills.json')[src.id].note.matchAll(/<(StartWTPushState|StartAEPushState)(\d+):|<(CriticalPushStateSu|CriticalPushStateTa):\s*(\d+)>/g)).find(m=>(m[1]||m[3])===src.key&&+(m[2]||m[4])===id)
  assert(raw)
  tag[src.key+(raw[2]||raw[4])]=String(src.chance)
 }
}
fs.writeFileSync('build/0/rules.json',JSON.stringify(r))
fs.writeFileSync('build/0/tags.json',JSON.stringify(tags))
