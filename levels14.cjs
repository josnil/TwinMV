const fs=require('fs')
for(let w of [0,1]){
 const req={}
 for(const k of ['Weapons','Armors'])for(const e of require('./build/'+(1-w)+'/www/data/'+k+'.json')){
 if(!e)continue
 const m=e.note.match(/<req_level:\s*(\d+)>/i)||e.note.match(/等级需求[:：]\s*(\d+)/)
 if(m)req[(k==='Weapons'?'w':'a')+e.id]=+m[1]
 }
 fs.writeFileSync('build/'+w+'/levels.json',JSON.stringify(req))
 console.log(w,Object.keys(req).length)
}
