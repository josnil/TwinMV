;(function(J){
'use strict'
const t=J.tw,db=JSON.parse(require('fs').readFileSync(require('path').join(J.base,'growth16.json'),'utf8'))
function course(a){
 const r=a._twinSource,actorId=Number(r.key.split('-').pop())
 return r.course16||db.courses[r.class16||db.actors[actorId]]||[]
}
function sourceLevel(a){
 return Math.min(a._twinSource.max,1+Math.floor(t.returned(a)*(a._twinSource.max-1)+1e-7))
}
function learn(a){
 const r=a._twinSource
 if(!r||!r.max||!a._twinAnchor||a._sync16)return
 const level=sourceLevel(a)
 if(level<=r.level)return
 const ids=new Set(r.learned||[]),have=new Set(r.skills.map(s=>s.id)),extra=[]
 for(const [at,id] of course(a)){
  const name=db.names[id]||(t.notes[id]||t.mapped[id]||{}).name
  if(at<=r.level||at>level||ids.has(id)||!name||/^(觉醒|羁绊|技能树)/.test(name))continue
  ids.add(id)
  if(!have.has(id))extra.push({id,name,type:t.mapped[id]?t.mapped[id].stypeId:0})
  if(J.test)J.log('LEARN16',a.name(),level,id,name)
 }
 if(ids.size===(r.learned||[]).length)return
 a._twinSource=Object.assign({},r,{learned:Array.from(ids),skills:r.skills.concat(extra)})
 a.need_refresh=true
 a.refresh()
}
t.wrap(Game_Actor.prototype,'changeExp',function(orig,xp,show){
 const v=orig(xp,show)
 if(this._twinSource)learn(this)
 return v
})
t.wrap(Game_Actor.prototype,'levelUp',function(orig){
 if(!this._twinSource)return orig()
 this._level++
 if(this.levelUpRecover)this.levelUpRecover()
})
Object.assign(t,{growthName16:id=>db.names[id]||(t.notes[id]||t.mapped[id]||{}).name,course16:course,sourceLevel16:sourceLevel,learn16:learn})
})(Journey)
