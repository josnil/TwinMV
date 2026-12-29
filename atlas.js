;(function(J){
 if(J.test)return
 async function render(){
  const w=+J.id,fs=require('fs'),path=require('path')
  const set=new Set([...$dataWeapons,...$dataArmors,...$dataSkills].filter(x=>x&&x.name&&!x.twinSkill).map(x=>x.iconIndex).filter(x=>x>0&&x<6400))
  const ids=Array.from(set).sort((a,b)=>a-b),pages=w?[1,2,3,4].map(i=>ImageManager.loadSystem('IconSet_'+i)):[ImageManager.loadSystem('IconSet')]
  for(let i=0;i<120&&pages.some(p=>!p.isReady());i++)await new Promise(r=>setTimeout(r,80))
  const out=new Bitmap(1024,32*Math.ceil(ids.length/32))
  ids.forEach((id,i)=>{
   const page=w?Math.floor(id/1600):0,x=id%16*32,y=Math.floor((w?id%1600:id)/16)*32
   if(pages[page]&&y<pages[page].height)out.blt(pages[page],x,y,32,32,i%32*32,Math.floor(i/32)*32)
  })
  const file=path.join(J.base,'..','ui-icons'+w)
  fs.writeFileSync(file+'.json',JSON.stringify(ids))
  fs.writeFileSync(file+'.png',Buffer.from(out.canvas.toDataURL().split(',')[1],'base64'))
  J.log('ICONS11',ids.length,pages.map(p=>[p.width,p.height]))

 }
 let done=false
 J.tw.wrap(Scene_Map.prototype,'start',function(orig){
  const result=orig()
  if(!done){done=true;render().catch(J.error)}
  return result
 })
})(Journey)
