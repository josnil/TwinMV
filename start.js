(function(){
const fs=require('fs'),path=require('path'),base=path.dirname(process.execPath),id=path.basename(base),test=process.env.JOURNEY_TEST==='smoke'
function log(...args){fs.appendFileSync(path.join(base,test&&process.env.PATH16?'trip16.log':test&&process.env.TWIN_RELOAD14?'reload14.log':'run.log'),JSON.stringify([Date.now(),...args])+'\n')}
function error(e){log('ERROR',String(e&&e.stack||e).slice(0,1100))}
window.Journey={log,error,base,id,test}
window.addEventListener('error',e=>error(e.error||e.message||'resource'),true)
window.addEventListener('unhandledrejection',e=>error(e.reason))
if(test)window.alert=log
else {
 if(process.env.TWIN_MODE){
  const card=document.createElement('div')
  card.id='twinLoading'
  card.style.cssText='position:fixed;inset:0;display:grid;place-content:center;background:radial-gradient(ellipse at 50% 30%,#243653,#080d17);color:#f1d69f;font:24px SimSun;letter-spacing:5px;z-index:10'
  card.textContent=process.env.TWIN_MODE==='cover'?'双世界  ·  正在载入封面…':'正在前往'+(+id?'再刷一把':'大千世界')+'…'
  document.body.appendChild(card)
 }
 nw.Window.get().show()
}
function script(n){
 const el=document.createElement('script')
 Object.defineProperty(el,'src',{value:new URL(n,location.href).href})
 el.text=fs.readFileSync(path.join(base,'www',n),'utf8')+'\n//# sourceURL='+n
 document.body.appendChild(el)
}
log('boot',id,test)
$plugins.forEach(a=>{if(a.name==='OrangeGreenworks'||/^TK_(Must|Gameforplayer)/.test(a.name))a.status=false})
PluginManager.loadScript=file=>script('js/plugins/'+file)
script('js/main.js')
script('../../twin.js')
if(test)script('../../test.js')
})()
