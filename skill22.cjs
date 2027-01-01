// 0.22: append only, after extra17, preserving saved state and skill indices.
const fs=require('fs')
function read(file){return JSON.parse(fs.readFileSync(file,'utf8'))}
function write(file,value){fs.writeFileSync(file,JSON.stringify(value))}

// Compile only the actor-marker / learned skill / equipped item / forced action subset.
// No source interpreter, script text or shared game switches are carried over.
const finishAttack=[]
function compileEvent(list,eventId){
 const paths=[],stack=[]
 for(const {code,parameters:p,indent:n} of list){
  if(!code)continue
  if(code===313&&p.join()==='0,0,1,345')continue
  if(code===111){
   if(n!==stack.length||p[0]!==4)return
   if(!n){if(p[2]!==6||p[3]!==345)return}
   else if(p[1]!==stack[0].actor||![3,4,5].includes(p[2]))return
   stack.push({actor:p[1],kind:p[2],id:p[3],yes:true})
  }else if(code===411&&n>0&&stack.length===n+1)stack[n].yes=false
  else if(code===412&&stack.length===n+1)stack.pop()
  else if(code===339&&n===stack.length&&n&&p[0]===1&&p[3]===-2){
   // A few source branches force a different actor. Never redirect a visitor's action to another actor.
   if(p[1]!==stack[0].actor){if([378,620].includes(eventId))continue;return}
   paths.push({actor:p[1],step:p[2],tests:stack.slice(1).map(x=>[x.kind,x.id,x.yes])})
  }else return
 }
 if(paths.length&&!stack.length)return {paths,extra:[]}
}
for(const w of [1,0]){
 const dir='build/'+w+'/',db=name=>read('build/'+(1-w)+'/www/data/'+name+'.json')
 const R=read(dir+'rules.json'),rows=read(dir+'coverage.json'),S=db('Skills'),E=db('CommonEvents'),T=db('States')
 const start=R.order.length
 const spec=w?null:read(dir+'special17.json')
 const ids=w?[495,715,365,379,398,399,428,463,464,469,482,472,473,474,475,530,537,560,586,593,598,603,619,620,625,647,672,727,364,363,462,516,634,671,425,728,377,596,597,599,618,523,522,659,667,684,698,635,721,512,692,548,549,55]:
 [365,57,94,99,104,189,261,288,298,304,324,341,350,426,429,432,448,470,471,473,474,495,499,516,575,82,98,289,290,428,605,606,260,432]
 for(const id of ids){
  if(R.stateMap[id])continue
  const a=T[id],note=a.note
  const confirm=w&&({659:-.2,667:-1,684:.2,698:.35,635:.10})[id]
  if(!confirm&&!(w?[512,692]:[260,432]).includes(id)&&/<(custom|script|DoT Element|DoT Variance)/i.test(note))continue
  const traits=a.traits.map(t=>[13,14,32].includes(t.code)?{...t,dataId:R.stateMap[t.dataId]}:t.code===42?{...t,dataId:3-t.dataId}:t)
  if(traits.some(t=>t.dataId==null||![11,13,14,21,22,23,32,34,42].includes(t.code)))continue
  const fx={drain22:id===(w?692:260),link22:!!w&&id===512,revive22:!w&&id===432,confirm22:confirm||0,group13:true,bonus:{},amps:{},fixed:{},regen:0}
  for(const m of note.matchAll(/^\s*(mhp|mmp|atk|def|mat|mdf|agi|luk)\s*=\s*([+-]?\d+)\s*$/gim))fx.fixed['mhp mmp atk def mat mdf agi luk'.split(' ').indexOf(m[1].toLowerCase())]=+m[2]
  for(const m of note.matchAll(/<Element Amplify (\d+):\s*([+-]?\d+)%>/gi))fx.amps[m[1]]=+m[2]/100
  for(const m of note.matchAll(/<(passiveHarmRe\d\d|passiveHarmRi|passiveCrHarmRi):\s*([+-]?\d+)>/g))fx.bonus[m[1]]=+m[2]
  const key=R.extra[R.extra.length-1].id+1
  const state={...a,id:key,twinState:id,twinEffect:fx,traits,note:'',iconIndex:64,overlay:0,message1:'',message2:'',message3:'',message4:''}
  const dot=note.match(/<(DoT|Regen) Formula:\s*([^>]+)>/i)
  if(dot){
   if(!/^(?:\d+|a\.(?:mat|atk|luk)(?:\s*\*\s*\d+(?:\.\d+)?)?)$/.test(dot[2]))continue
   Object.assign(state,{dotFormula:'var value = '+dot[2]+'; healing = '+(/^regen$/i.test(dot[1]))+';',dotAnimation:0,dotVariance:0,dotElement:0})
  }
  const type=note.match(/<BuffType:\s*([^>]+)>/i)
  if(spec&&type)spec.curses[key]=type[1].trim()
  R.stateMap[id]=key
  R.extra.push(state)
 }
 const pending=new Map()
 function compile(row,attackOnly=false){
  const [id,name,reason]=row,s=S[id]
  if(R.dict[id]||/^[-—=]/.test(name)||/^(觉醒|羁绊|技能树)/.test(name))return
  const stance=w?[1411,1412,1413,1414,1649].includes(id):(id===4736||attackOnly&&id===849)
  if(!stance&&!s.damage.type&&!s.effects.length||s.damage.elementId>(w?10:11)||s.damage.type>6)return
  if(!stance&&/<(?:Item \d+ Cost|MP Cost|TP Cost|Skill Cost Item|limited uses|passive|hide in battle|warmup)/i.test(s.note))return
  const formula=s.damage.formula
  const hpCost22=attackOnly&&/<HP Cost:\s*500>/i.test(s.note)?500:w?({934:1500,1435:3000}[id]||0):id===4574?-1:0
  if(!hpCost22&&/<(?:Custom )?HP Cost/i.test(s.note))return
  const thunder22=!w&&[857,858].includes(id)
  let variable22=false
  if(w&&[449,450].includes(id)&&formula.endsWith(' + v[1] * 10'))variable22=true
  else if(thunder22){if(!s.note.includes('b.gainHp(-3000)')||!s.note.includes('value = Math.ceil(tp * 0.50)'))return}
  else if(s.damage.type&&!/^[\d+*/ .()?:<>=!,\s\-]+$/.test(formula.replace(/\b[ab]\.(?:atk|def|mat|mdf|agi|luk|mhp|mmp|hp|mp|tp|level)\b/g,'1').replace(/Math\.(?:floor|round|ceil|max|min|abs|sqrt)\s*\(/g,'(')))return
  if(!thunder22&&/\/[*/]|\+\+|--|[^=<>!]=[^=]/.test(formula))return
  let distinct22=0,proc=null
  const custom=s.note.match(/<Custom Target Eval>([\s\S]*?)<\/Custom Target Eval>/i)
  if(custom&&!w){
   const m=custom[1].match(/foes.aliveMembers\(\).length>([23])/)
   if(!m||!custom[1].includes('targets.push(tlist[1])'))return
   distinct22=+m[1]
  }
  if(hpCost22!==-1&&/<custom/i.test(s.note.replace(custom?.[0]||'','')))return
  const effects=[]
  const input=stance?[]:s.effects
  if(stance){
   const tp=Number(s.note.match(/Tp \+(\d+): user/i)[1])
   input.push({code:13,dataId:0,value1:tp,value2:0})
   for(const m of s.note.matchAll(/Add State (\d+): user/ig))input.push({code:21,dataId:+m[1],value1:1,value2:0})
  }
  let gold22=false,self22=0
  for(const e of input){
   // Event 17 checks a source-only enemy ID. Never match that ID against the host troop.
   if(attackOnly&&w&&id===251&&e.code===44&&e.dataId===17)continue
   if(attackOnly&&w&&e.code===44&&id===723&&e.dataId===323)continue
   if(attackOnly&&w&&e.code===44&&id===797&&e.dataId===344){proc={requires:798,extra:[799]};continue}
   if(e.code===44&&e.dataId===(w?324:46)){gold22=true;continue}
   if(!w&&e.code===44&&e.dataId===325){proc={weapon:true,needs:[472],extra:[2291],randomTarget:true,bonusRoll22:true};continue}
   if(e.code===44&&e.dataId===91&&id===(w?1993:2579))continue // no source crafting event
   if(!w&&e.code===44&&[134,576].includes(e.dataId)){
    const [a,b,c]=E[e.dataId].list.map(x=>x.parameters)
    proc={actor:a[1],requires:b[3],extra:[c[2]]};continue
   }
   if(w&&e.code===44&&e.dataId===77){self22=R.stateMap[377];continue}
   if(w&&id===358&&e.code===21&&e.dataId===345)continue
   if(e.code===44&&w&&!proc){
    if(e.dataId===55)proc={extra:[],mark:R.stateMap[364],markName:T[364].name,needsState22:R.stateMap[363]}
    else if(e.dataId===155)proc={weapon:false,needs:[209],randomTarget:true,extra:[1]}
    else if(e.dataId===487)proc={weapon:true,needs:[540],randomTarget:true,extra:[1282,1283],snake22:true}
    else if(e.dataId===165)proc={extra:[],requires:550,mark:R.stateMap[425],markName:T[425].name}
    else if(e.dataId===100)proc={random:true,randomTarget:true,extra:[352,353,354]}
    else if(e.dataId===101)proc={weapon:true,needs:[133],randomTarget:true,extra:[351]}
    else if(e.dataId===265)proc={weapon:true,needs:[260],extra:[622],randomFriend22:true}
    else if(e.dataId===354)proc={weapon:false,needs:[531],random:true,randomTarget:true,extra:[831,832,833]}
    else if(e.dataId===335)proc={chance:.2,randomTarget:true,extra:[761]}
    else if(e.dataId===417)proc={weapon:true,needs:[410],randomTarget:true,extra:[986,987,988,989],weights22:[49,79,94,100]}
    else if(e.dataId===419)proc={weapon:false,needs:[666],randomTarget:true,extra:[1011,1010],weights22:[30,100]}
    else if(e.dataId===201)proc={extra:[],randomTarget:true,paths:[253,254,255].map((k,j)=>({actor:0,step:536+j,tests:[[5,k,true]]}))}
    else if([379,451].includes(e.dataId))proc={extra:[],requires:e.dataId===379?900:1077,tp22:e.dataId===379?55:30}
    else if(e.dataId===603)proc={extra:[],paths:[{actor:0,tests:[[3,1496,true]],step:1495}],tp22:50,tpSkill22:1497}
    else proc=compileEvent(E[e.dataId].list,e.dataId)
    if(!proc)return
   }else if([21,22].includes(e.code)){
    if(R.stateMap[e.dataId]==null)return
    effects.push({...e,dataId:R.stateMap[e.dataId]})
   }else if([11,12,13,31,32,33,34,41].includes(e.code))effects.push(e)
   else return
  }
  let splash22=0,mark22=null
  let seq=(s.note.match(/<target action>([\s\S]*?)<\/target action>/i)||[])[1]||''
  if(attackOnly){
   // Ignore only an animation branch with no game effects in either arm.
   seq=seq.replace(/if user\.attackMotion\(\) !== 'missile'([\s\S]*?)^end\s*$/gim,(line,body)=>/action effect|state |\beval\b|\bif\b/i.test(body)?line:'')
   if(/<custom |<before eval>|<after eval>/i.test(s.note))return
   seq=seq.replace(/^action effect: target\s*$/gim,'action effect')
   splash22=(seq.match(/^action effect: enemies\s*$/gim)||[]).length
   if(id===(w?1379:811)||w&&[1284,1324].includes(id)){
    mark22=id===1324?[553,554,555]:[w?(id===1284?550:587):74]
    seq=seq.split(/^if /im)[0]
   }
  }
  let baseHits=0,gate=null
  const conditions=[]
  for(const line of seq.split(/\r?\n/).map(x=>x.trim())){
   if(/^if /i.test(line)){
    const m=line.match(/^if user\._skills.includes\((\d+)\)$/i)
    const gear=line.match(/^if user\.has(Armor|Weapon)\(\$data(?:Armors|Weapons)\[(\d+)\]\)$/i)
    if(w&&id===1)continue
    if(gate||(!m&&!gear))return
    gate=m?{skill:+m[1]}:{weapon:gear[1]==='Weapon',id:+gear[2]}
   }else if(/^end$/i.test(line))gate=null
   else if(/^action effect$/i.test(line)){if(gate)conditions.push(gate);else baseHits++}
  }
  const rule={noBase22:!!w&&id===965,internal22:s.stypeId===0,stance22:stance,hpCost22,thunder22,gold22,self22,baseHits:Math.max(1,baseHits),conditions,proc,distinct22,variable22,twinTypes:((s.note.match(/<SkillTypes:\s*\[([^\]]+)\]/i)||[])[1]||'').match(/[A-Z]/g)||[],effects,stypeId:s.stypeId?3-s.stypeId:2,twinCD:+(s.note.match(/<Cooldown:\s*(\d+)>/i)||[0,0])[1],twinSteal:+(s.note.match(/<HP Life Steal:\s*(\d+)%>/i)||[0,0])[1]/100}
  for(const k of 'name description scope hitType mpCost tpCost occasion repeats successRate speed tpGain requiredWtypeId1 requiredWtypeId2 damage'.split(' '))rule[k]=s[k]
  if(attackOnly){
   if(splash22){
    if(baseHits)rule.splash22=splash22
    else {rule.scope=2;rule.baseHits=splash22}
   }
   if(mark22)rule.mark22=mark22.map(k=>R.stateMap[k])
   if(w&&id===723)rule.quake22=2000
   if(w&&[1016,1593,1646].includes(id))rule.teamHeal22=({1016:.2,1593:.3,1646:.05})[id]
  }
  pending.set(id,{row,rule})
 }
 rows.forEach(row=>compile(row))
 if(w)for(const id of [1,831,832,833,1282,1283])compile([id,S[id].name,'内部追击'])
 let changed
 do{
  changed=false
  for(const [id,{rule}] of pending)if(rule.proc&&[...rule.proc.extra,...(rule.proc.paths||[]).map(x=>x.step)].some(k=>!R.dict[k]&&!pending.has(k))){pending.delete(id);changed=true}
 }while(changed)
 for(const [id,{row,rule}] of pending){
  R.dict[id]=rule;R.order.push(String(id));row[2]='0.22 '+row[2]
 }
 // Only actions referenced by named equipment. Reuse the restricted formula/event compiler.
 // Keep these separate from the learnable list so existing skill IDs remain stable.
 finishAttack[w]=finalRules=>{
 Object.assign(R,finalRules)
 R.equipAttack22={}
 R.attackRules22={}
 pending.clear()
 if(w)compile([799,S[799].name,'破法一击'],true)
 for(const [prefix,kind] of [['w','Weapons'],['a','Armors']])for(const e of db(kind)){
  if(!e?.name)continue
  // YEP_WeaponUnleash assigns attackReplace on each line, including duplicate tags.
  const refs=[...e.note.matchAll(/<(?:Attack Replace|Replace Attack):\s*(\d+)>/ig)]
  const id=Number(refs[refs.length-1]?.[1])
  if(!id||!S[id])continue
  const s=S[id]
  if(/<(?:item|weapon|armor) \d+ cost:/i.test(s.note))continue
  R.equipAttack22[prefix+e.id]=id
  if(!R.dict[id]&&!pending.has(id))compile([id,s.name,'装备普攻'],true)
 }
 for(const [id,{rule}] of pending){
  if(rule.proc&&[...rule.proc.extra,...(rule.proc.paths||[]).map(x=>x.step)].some(k=>!R.dict[k]&&!pending.has(k)))continue
  R.attackRules22[id]={...rule,internal22:true}
 }

 Object.assign(finalRules,{equipAttack22:R.equipAttack22,attackRules22:R.attackRules22})
 }
 if(spec){spec.state=R.stateMap;write(dir+'special17.json',spec)}
 write(dir+'rules.json',R);write(dir+'coverage.json',rows)
 console.log('0.22',w,R.order.length-start,R.order.length,R.extra.length)
}

// Final 0.22 batch. Append after previous results to keep all save IDs stable.
for(const w of [1,0]){
 const dir='build/'+w+'/',db=n=>read('build/'+(1-w)+'/www/data/'+n+'.json')
 const r=read(dir+'rules.json'),rows=read(dir+'coverage.json'),S=db('Skills'),T=db('States')
 const tags=read(dir+'tags.json'),spec=w?null:read(dir+'special17.json')
 const status=(k,v)=>{const row=rows.find(x=>x[0]===k);if(row)row[2]=v}
 r.disabled22=S.filter(x=>x&&[1,2].includes(x.stypeId)&&/<(?:item|weapon|armor) \d+ cost:/i.test(x.note)).map(x=>x.id)
 for(const k of r.disabled22)status(k,'跨界禁用：需要消耗品')
 for(const k of w?[266,1018]:[4310])status(k,'内部或敌方专用')
 if(!w)status(2784,'排除觉醒')
 function appendState(id,fx={},overrides={}){
  if(r.stateMap[id])throw Error('duplicate state '+id)
  const s=T[id],key=r.extra[r.extra.length-1].id+1
  const traits=s.traits.map(t=>t.code===14?{...t,dataId:r.stateMap[t.dataId]}:t)
  if(traits.some(t=>t.dataId==null))throw Error('unresolved trait '+id)
  r.stateMap[id]=key
  r.extra.push({...s,id:key,traits,twinState:id,twinEffect:{fixed:{},amps:{},regen:0,bonus:{},group13:true,confirm22:0,...fx},
    note:'',message1:'',message2:'',message3:'',message4:'',iconIndex:64,overlay:0,...overrides})
 }
 if(w){
  appendState(72,{amps:{7:.2},fixed:{4:40}})
  // The referenced state 116 is blank. Use the stated one-turn ATK/MAT bonus.
  appendState(116,{fixed:{2:18,4:18}},{name:'赞歌',autoRemovalTiming:2,minTurns:1,maxTurns:1,removeAtBattleEnd:true})
  for(const k of [731,732])appendState(k,{confirm22:.2},{autoRemovalTiming:2,minTurns:5,maxTurns:5})
  appendState(617,{}, {dotFormula:'var value = 1750+a.luk*4+a.atk*8-b.def*2; healing=false;',dotAnimation:0,dotVariance:0,dotElement:0})
 }else{
  appendState(370,{bonus:{passiveHarmRi:10}})
  appendState(494)
  appendState(566)
  appendState(609)
  spec.state=r.stateMap
  spec.cleanses[1821]=['毒']
  write(dir+'special17.json',spec)
  for(const k of [4946,4947,4948,4949]){
   const s=S[k]
   tags[k]=Object.fromEntries(Array.from(s.note.matchAll(/<(SkillPass\d+|passive(?:ELUP\d+|PBST\d|HarmRi)|StartPushState\d+):\s*([+-]?\d+%?)>/g),m=>[m[1],m[2]]))
   r.notes[k]={name:s.name,links:[],share:false}
   status(k,'0.22 被动')
  }
  write(dir+'tags.json',tags)
 }
 const ids=w?[9,12,13,248,249,337,590,693,730,909,1200,1503,1510,339,340,341]:[141,552,1821,4404,4470,4587,4667]
 for(const id of ids){
  const s=S[id]
  if(r.disabled22.includes(id)||r.dict[id])throw Error('invalid addition '+id)
  const effects=[]
  for(const e of s.effects){
   if(e.code===44)continue
   if([21,22].includes(e.code)){
    if(!w&&id===552&&e.dataId===369)continue // blank source-only state
    if(r.stateMap[e.dataId]==null)throw Error('missing state '+e.dataId)
    effects.push({...e,dataId:r.stateMap[e.dataId]})
   }else if([11,12,13].includes(e.code))effects.push(e)
   else throw Error('unexpected effect '+e.code)
  }
  const seq=s.note.match(/<target action>([\s\S]*?)<\/target action>/i)?.[1]||''
  const rule={effects,conditions:[],baseHits:id===1503?5:Math.max(1,(seq.match(/^\s*action effect\s*$/gim)||[]).length),
   proc:null,twinTypes:((s.note.match(/<SkillTypes:\s*\[([^\]]+)\]/i)||[])[1]||'').match(/[A-Z]/g)||[],
   stypeId:s.stypeId?3-s.stypeId:2,twinCD:+(s.note.match(/<Cooldown:\s*(\d+)>/i)||[0,0])[1],twinSteal:0,internal22:w&&[339,340,341].includes(id)}
  for(const k of 'name description scope hitType mpCost tpCost occasion repeats successRate speed tpGain requiredWtypeId1 requiredWtypeId2 damage'.split(' '))rule[k]=s[k]
  if(w){
   if(id===337)rule.proc={extra:[339,340,341],weights22:[25,75,100]}
   if(id===693||id===730)rule.proc={extra:[],paths:[false,true].map(yes=>({actor:0,tests:[[5,421,yes]],step:yes?698:697}))}
   if(id===1200)rule.proc=compileEvent(db('CommonEvents')[398].list,398)
   if(id===1503){
    rule.conditions=Array.from({length:3},()=>({weapon:true,id:582}))
    rule.proc={extra:[1504],requires:1506}
   }
   if(id===1510)rule.proc={extra:[1511,1512,1513,1514,1515,1516],mantra22:true}
  }
  r.dict[id]=rule;r.order.push(String(id));status(id,'0.22 专项')
 }
 // Append after all previously released indices. Only parse the known equipment effects.
 const equipmentStates=w?[395,420,431,438,447,457,458,478,480,518,484,487,489,504,508,510,532,542,543,545,621,459,526,539,544,663]:[35,37,54,68,81,95,126]
 for(const id of equipmentStates){
  if(r.stateMap[id])continue
  const s=T[id],fixed={},amps={},overrides={}
  if(s.traits.some(t=>![11,21,22,23].includes(t.code)))throw Error('unexpected equipment trait '+id)
  for(const m of s.note.matchAll(/^\s*(mhp|mmp|atk|def|mat|mdf|agi|luk)\s*=\s*([+-]?\d+)\s*$/gim))fixed['mhp mmp atk def mat mdf agi luk'.split(' ').indexOf(m[1].toLowerCase())]=+m[2]
  for(const m of s.note.matchAll(/<Element Amplify (\d+):\s*([+-]?\d+)%>/gi))amps[m[1]]=+m[2]/100
  const dot=s.note.match(/<DoT Formula:\s*([^>]+)>/i)
  if(dot){
   const formula=dot[1].replace(/\s/g,'')
   if(!/^(?:\d+|a\.(?:atk|agi)\*\d+|a\.atk\+a\.mat|b\.mhp\*0\.03)$/.test(formula))throw Error('unknown equipment formula '+id)
   Object.assign(overrides,{dotFormula:'var value = '+formula+'; healing = false;',dotAnimation:0,dotVariance:20,dotElement:0})
  }
  appendState(id,{fixed,amps,group13:false},overrides)
  const type=s.note.match(/<BuffType:\s*([^>]+)>/i)
  if(spec&&type)spec.curses[r.stateMap[id]]=type[1].trim()
 }
 if(!w){
  // Keep the previous state IDs stable, including immunity dependencies.
  for(const id of [128,134,75,140,148,151,153,154,158,159,169,178,221,242,273,308,310,330,395,396,397,415,422,424,425,441,505,454,507,466,475,477,529,543,564,226,287,129,184,222,269,268,271,284,536,535,594,557,599,319,317,320,328,329,339,383,387,394,390,399,402,427,433,435,455,457,469,480,482,492,526,558,381,391]){
   if(r.stateMap[id])continue
   const s=T[id],fixed={},amps={},bonus={}
   for(const m of s.note.matchAll(/^\s*(mhp|mmp|atk|def|mat|mdf|agi|luk)\s*=\s*([+-]?\d+)\s*$/gim))fixed['mhp mmp atk def mat mdf agi luk'.split(' ').indexOf(m[1].toLowerCase())]=+m[2]
   for(const m of s.note.matchAll(/<Element Amplify (\d+):\s*([+-]?\d+)%>/gi))amps[m[1]]=+m[2]/100
   for(const m of s.note.matchAll(/<(De?passiveHarmRe\d\d|passiveHarmRe\d\d|passiveHarmRi|passiveCrHarmRi|SkillTypesDvup[A-Z]):\s*([+-]?\d+)%?>/g))bonus[m[1]]=+m[2]
   appendState(id,{fixed,amps,bonus,certain:id===402})
   const type=s.note.match(/<BuffType:\s*([^>]+)>/i)
   if(type)spec.curses[r.stateMap[id]]=type[1].trim()
  }
  for(const [id,mods] of Object.entries({4881:{StartPushState0391:100},4897:{StartPushState0391:100,StartPushState0427:100},4928:{PushState0268:100},4929:{PushState0358:10},4397:{PushState0381:30}})){
   tags[id]=Object.assign(tags[id]||{},mods)
  }
  write(dir+'tags.json',tags)
 }


 if(w){
  for(const k of [550,553,554,555,587,639])if(!r.stateMap[k])appendState(k)
  if(!r.stateMap[393])appendState(393,{}, {dotFormula:'var value = 200; healing=false;',dotAnimation:0,dotVariance:0,dotElement:0})
  if(!r.stateMap[627])appendState(627,{fixed:{6:-50}})
  if(!r.stateMap[707])appendState(707,{confirm22:.05,amps:Object.fromEntries(Array.from({length:9},(_,i)=>[i+1,.18]))})
 }else{
  for(const [k,fx] of [[74,{}],[78,{amps:{1:.25}}],[86,{}],[265,{fixed:{2:75}}]]){
   if(!r.stateMap[k])appendState(k,fx)
   const type=T[k].note.match(/<BuffType:\s*([^>]+)>/i)
   if(type)spec.curses[r.stateMap[k]]=type[1].trim()
  }
 }
 finishAttack[w](r)
 if(spec){spec.state=r.stateMap;write(dir+'special17.json',spec)}

 write(dir+'rules.json',r);write(dir+'coverage.json',rows)
 console.log('final22',w,r.order.length,r.extra.length,r.disabled22.length)
}
