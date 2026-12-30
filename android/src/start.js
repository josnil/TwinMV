;(function(){
 const host=TwinHost, id=location.pathname.split('/')[2], base='/build/'+id
 const join=(...parts)=>{
  const out=[]
  for(const k of parts.join('/').split('/'))if(k==='..')out.pop();else if(k&&k!=='.')out.push(k)
  return '/'+out.join('/')
 }
 const log=(...args)=>console.log('MV21 '+JSON.stringify([id,...args]))
 const error=e=>log('ERROR',String(e?.stack||e).slice(0,1300))
 window.addEventListener('error',e=>error(e.error||e.message||e.target.src),true)
 window.addEventListener('unhandledrejection',e=>error(e.reason))
 const check=e=>{if(e)throw Error(e)}
 const bin=b=>({b,toString(enc){return enc==='base64'?b:atob(b)}})
 const hex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('')
 const ticket=hex(16)
 let route=null
 const fs={
  existsSync:p=>host.exists(p)||/^\/User\/(0|1|shared)\/?$/.test(p),
  mkdirSync:()=>{},
  readFileSync(p,enc){
   const v=host.read(p,!enc)
   if(v==null)throw Error('读取失败 '+p)
   return enc?v:bin(v)
  },
  writeFileSync(p,v){
   if(p==='/build/'+ticket+'.route'&&/^portal[01]$/.test(v)){route=v.slice(-1);return}
   check(host.write(p,typeof v==='string'?v:v.b,typeof v!=='string'))
  },
  unlinkSync:p=>check(host.op('delete',p,'')),
  copyFileSync:(p,q)=>check(host.op('copy',p,q)),
  renameSync:(p,q)=>check(host.op('move',p,q)),
  statSync(p){const [size,mtimeMs]=host.stat(p).split(',').map(Number);return {size,mtimeMs}}
 }
 const modules={fs,path:{join,sep:'/',dirname:p=>p.slice(0,p.lastIndexOf('/')),basename:p=>p.split('/').pop()},
  crypto:{randomBytes:n=>({toString:()=>hex(n)}),createHash:()=>({update:s=>({digest:()=>host.digest(s)})})},
  zlib:{inflateSync:b=>host.inflate(b.b)}}
 window.require=k=>{if(!modules[k])throw Error('模块不可用 '+k);return modules[k]}
 window.Buffer={from:b=>bin(b)}
 window.process={pid:1,mainModule:{filename:base+'/www/index.html'},env:{TWIN_MODE:'portal',TWIN_TICKET:ticket}}
 window.nw={App:{argv:[],quit(){
  log('ROUTE',route)
  location.replace(route===null?'/home.html':'/build/'+route+'/www/index.html')
 }}}
 window.Journey={base,id,log,error,test:false}
 Utils.isNwjs=()=>false
 const script=n=>{
  const el=document.createElement('script')
  Object.defineProperty(el,'src',{value:new URL(n,location.href).href})
  el.text=fs.readFileSync(join(base,'www',n),'utf8')+'\n//# sourceURL='+n
  document.body.appendChild(el)
 }
 log('BOOT')
 $plugins.forEach(a=>{if(a.name==='OrangeGreenworks'||/^TK_(Must|Gameforplayer)/.test(a.name))a.status=false})
 PluginManager.loadScript=file=>script('js/plugins/'+file)
 script('js/main.js')
 const store=window.SaveManager||StorageManager
 store.isLocalMode=()=>true
 AudioManager.audioFileExt=()=>'.ogg'
 script('../../twin.js')
 const t=Journey.tw
 t.wrap(SceneManager,'catchException',function(orig,e){error(e);return orig(e)})
 t.wrap(DataManager,'loadGame',function(orig,n){log('LOAD',n);return orig(n)})
 t.wrap(Scene_Map.prototype,'start',function(orig,...a){
  const v=orig(...a)
  log('MAP',$gameMap.mapId(),$gameParty._actors,$gameSystem._qaSeed,t.guests().map(g=>g.name()),$gameSystem._androidSave21)
  return v
 })
 const bar=document.createElement('div')
 bar.style.cssText='position:fixed;z-index:2147483646;top:3px;right:5px;display:flex;gap:4px;touch-action:none'

 const toast=document.createElement('div')
 toast.style.cssText='position:fixed;z-index:2147483647;top:18%;left:50%;transform:translateX(-50%);color:white;background:#07131be8;border-radius:8px;padding:10px;display:none;pointer-events:none;font:16px sans-serif'
 // MV resets all existing inline z-index values when creating its canvas.
 t.wrap(Graphics,'initialize',function(orig,...args){
  const result=orig(...args)
  document.body.append(bar,toast)
  return result
 })
 let timer,busy=false
 function message(s){toast.textContent=s;toast.style.display='block';clearTimeout(timer);timer=setTimeout(()=>toast.style.display='none',2200)}
 function key(k){
  for(const name of ['keydown','keyup']){
   const e=new KeyboardEvent(name,{keyCode:k,which:k,bubbles:true,cancelable:true})
   if(name==='keydown')document.dispatchEvent(e);else setTimeout(()=>document.dispatchEvent(e),100)
  }
 }
 function onMap(){
  return SceneManager._scene instanceof Scene_Map&&SceneManager._scene.isActive()&&!SceneManager.isSceneChanging()&&$gamePlayer.canMove()&&!$gameMap.isEventRunning()
 }
 async function save(travel){
  if(busy||!onMap()||!$gameSystem.isSaveEnabled())return message('请在可以自由行动的地图上操作')
  busy=true
  try{
   $gameSystem._androidSave21=Date.now()
   $gameSystem.onBeforeSave()
   if(!await DataManager.saveGame(1)||!t.published||!fs.statSync(store.localFilePath(1)).size)throw Error('存档或队伍同步失败')
   log('SAVE',$gameSystem._androidSave21,travel)
   if(travel){route=String(1-Number(id));nw.App.quit()}
   else message('已保存至 1 号档')
  }catch(e){error(e);message('未切换世界，保存失败')}finally{busy=false}
 }
 function button(label,fn){
  const b=document.createElement('button')
  b.style.cssText='font:bold 14px sans-serif;color:#ffeac3;background:#102132db;border:1px solid #f5cf8a99;border-radius:9px;min-width:45px;height:40px;padding:0 8px;touch-action:manipulation'
  b.textContent=label;b.onclick=()=>{log('TOUCH',label);fn()};bar.appendChild(b);return b
 }
 for(const name of ['pointerdown','pointerup','touchstart','touchmove','touchend','mousedown','mouseup','click'])bar.addEventListener(name,e=>e.stopPropagation())
 button('旅伴',()=>onMap()?key(117):message('请先返回地图'))
 button('保存',()=>save(false))
 button('穿越',()=>save(true))
 button('返回',()=>key(27))
 const hide=button('‹',()=>{for(const b of bar.children)if(b!==hide)b.hidden=!b.hidden;hide.textContent=hide.textContent==='‹'?'›':'‹'})
 window.androidBack=()=>key(27)
})()
