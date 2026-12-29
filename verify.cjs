'use strict'
const fs=require('fs'),path=require('path'),assert=require('assert/strict')
const root=process.versions.nw?process.env.TWIN_OUTPUT:process.argv[2]
if(!root)throw Error('node verify.cjs 输出目录')
function read(...parts){return fs.readFileSync(path.join(root,...parts),'utf8')}
function json(...parts){return JSON.parse(read(...parts))}
for(const w of ['0','1']){
 const file=name=>json('build',w,name+'.json')
 const rules=file('rules'),n=w==='0'?1573:807
 assert.equal(rules.order.length,n)
 assert.equal(new Set(rules.order.map(Number)).size,n)
 assert.equal(Object.keys(rules.dict).length,n)
 const local=json('build',w,'www','data','States.json')
 const states=new Set(local.filter(Boolean).map(x=>x.id))
 for(const state of rules.extra){
  assert(!states.has(state.id),'重复状态 '+state.id)
  states.add(state.id)
 }
 for(const id of rules.order){
  const skill=rules.dict[id]
  assert(skill&&skill.name,'无效技能 '+id)
  for(const fx of skill.effects){
   assert.notEqual(fx.code,44,'禁止直接调用异世界公共事件')
   if([21,22].includes(fx.code)&&fx.dataId)assert(states.has(fx.dataId),'无效状态 '+fx.dataId)
  }
 }
 for(const fileKey of ['levels','growth16','tags','ui'])assert(Object.keys(file(fileKey)).length)
 const html=read('build',w,'www','index.html')
 assert(html.includes('"start.js"')&&!html.includes('src="js/main.js"'))
 assert(!/<script[^>]+src=["']mod\/(?:perf525|rmmod)/i.test(html))
 assert(read('build',w,'www','js','plugins','JAH_StatusMenuCore.js').includes('SwitchedProfiles[this._actor._actorId] || []'))
 console.log('世界',w,'技能',n,'扩展状态',rules.extra.length)
}
assert.equal(Object.keys(json('build','0','special17.json').gear17).length,199)
assert(read('build','twin.js').includes('t.itemRates17'))
assert(read('build','twin.js').includes('twinPortal'))
assert(read('build','twin.js').includes('DataManager.maxSavefiles=()=>1'))
console.log('结构检查通过。此检查不启动游戏。')
