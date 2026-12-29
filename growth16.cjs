const fs=require('fs')
for(const w of [0,1]){
 const db=n=>require('./build/'+(1-w)+'/www/data/'+n+'.json')
 const actors=db('Actors'),classes=db('Classes'),skills=db('Skills')
 const info={actors:actors.map(x=>x&&x.classId),courses:classes.map(c=>c&&c.learnings.filter(l=>l.level>1&&skills[l.skillId]).map(l=>[l.level,l.skillId])),names:{}}
 for(const c of info.courses)for(const [,id] of c||[])info.names[id]=skills[id].name
 fs.writeFileSync('build/'+w+'/growth16.json',JSON.stringify(info))
}
