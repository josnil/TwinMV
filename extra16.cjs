const fs=require('fs'),assert=require('assert')
const r=require('./build/0/rules.json'),cov=require('./build/0/coverage.json'),db=n=>require('./build/1/www/data/'+n+'.json')
const poison=db('States')[33]
assert(poison.note.includes('<DoT Formula: 300>')&&poison.maxTurns===3)
if(!r.stateMap[33]){
 const id=r.extra[r.extra.length-1].id+1
 assert(id===1024)
 r.stateMap[33]=id
 r.extra.push({...poison,id,twinState:33,twinEffect:{bonus:{},amps:{},fixed:{},regen:0},note:'',iconIndex:8,overlay:0,message1:'',message2:'',message3:'',message4:'',dotAnimation:0,dotFormula:'var value = 300; healing = false;',dotElement:0,dotVariance:0})
}
for(const id of [188,323]){
 const s=db('Skills')[id]
 assert(s.damage.formula==='500 + a.atk * 4.3 - b.def * 2'&&s.effects.every(e=>e.code===21&&[0,33].includes(e.dataId)))
 const rule={baseHits:1,conditions:[],proc:null,twinTypes:['A'],stypeId:3-s.stypeId,twinCD:0,twinSteal:0}
 for(const k of ['name','description','scope','hitType','mpCost','tpCost','occasion','repeats','successRate','speed','tpGain','requiredWtypeId1','requiredWtypeId2','damage'])rule[k]=s[k]
 rule.effects=s.effects.map(e=>({...e,dataId:e.dataId?r.stateMap[33]:0}))
 if(!r.dict[id])r.order.push(String(id))
 r.dict[id]=rule
 cov.find(x=>+x[0]===id)[2]='基础效果，演出另核'
}
fs.writeFileSync('build/0/rules.json',JSON.stringify(r))
fs.writeFileSync('build/0/coverage.json',JSON.stringify(cov))
