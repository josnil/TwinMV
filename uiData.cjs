const fs=require('fs')
for(const w of [0,1]){
 const base='build/'+(1-w)+'/www/',data=k=>require('./'+base+'data/'+k+'.json')
 const params=JSON.parse(fs.readFileSync(base+'js/plugins.js','utf8').split('\n').find(l=>l.includes('"ItemQuality"')).trim().replace(/,$/,'')).parameters
 const info={quality:JSON.parse(params.QualitiesName),slots:data('System').equipTypes,skills:{},gear:{}}
 for(const type of ['Skills','Weapons','Armors'])for(const s of data(type)){
  if(!s||!s.name)continue
  const q=s.note.match(/<quality:\s*(\d+)>/i)
  const lines=Array.from(s.note.matchAll(/<pos=\w+\s+text=(.*?)\s+size=/ig),m=>m[1].replace(/\\[a-z]+\[[^\]]*\]/gi,'').trim()).filter(Boolean)
  const meta={icon:s.iconIndex,q:q?+q[1]:null,desc:s.description,lines}
  if(type==='Skills')info.skills[s.id]=meta
  else info.gear[(type==='Weapons'?'w':'a')+s.id]=meta
 }
 fs.writeFileSync('build/'+w+'/ui.json',JSON.stringify(info))
}
