const fs=require('fs')
for(let i of [0,1]){
 const src='./build/'+(1-i)+'/www/data/'
 const skills=require(src+'Skills.json'),classes=require(src+'Classes.json')
 const dict={}
 for(const s of skills){
  if(!s||!s.name||![1,2].includes(s.stypeId)||![1,2,3,4].includes(s.damage.type)||s.damage.elementId>10||s.effects.length||s.requiredWtypeId1||s.requiredWtypeId2)continue
  if(/<custom|<cooldown|<passive|<hide in battle|<limited uses/i.test(s.note))continue
  const v=s.damage.formula.replace(/\b[ab]\.(?:atk|def|mat|mdf|agi|luk|mhp|mmp|hp|mp)\b/g,'1')
  if(!/^[\d+*/ .()\-]+$/.test(v)||/\/[*/]|\+\+|--/.test(v))continue
  const {id,name,description,scope,damage,hitType,mpCost,tpCost,occasion,repeats,successRate,speed,tpGain}=s
  dict[id]={name,description,scope,damage,hitType,mpCost,tpCost,occasion,repeats,successRate,speed,tpGain,stypeId:3-s.stypeId}
 }
 const medians=classes[1].params.map((v,k)=>v.map((_,l)=>{
  const vs=classes.filter(c=>c&&c.params[k][l]>0).map(c=>c.params[k][l]).sort((a,b)=>a-b)
  return vs[Math.floor(vs.length/2)]||1
 }))
 fs.writeFileSync('./build/'+i+'/rules.json',JSON.stringify({dict,medians}))
 console.log(i,Object.keys(dict).length)
}

for(let i of [0,1]){
 const d=require('./build/'+(1-i)+'/www/data/Skills.json')
 const tags={}
 for(let s of d){
  if(!s||s.stypeId!==(i?5:4))continue
  const obj={}
  for(const m of s.note.matchAll(/<(passive(?:PBST[0-7]|[XS]PBST\d|IRUP)):\s*([+-]?\d+(?:\.\d+)?%?)>/g))obj[m[1]]=m[2]
  if(Object.keys(obj).length)tags[s.id]=obj
 }
 console.log('tag rules',i,Object.keys(tags).length)
 fs.writeFileSync('./build/'+i+'/tags.json',JSON.stringify(tags))
}
