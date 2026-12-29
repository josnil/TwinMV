(function(J){
'use strict'
const {wrap,read,put,w}=J.tw, fs=require('fs'), p=require('path')
const mode=process.env.TWIN_MODE, ticket=process.env.TWIN_TICKET
const storage=window.SaveManager||StorageManager, slot=()=>storage.localFilePath(1)
let strength=1
try{const n=Number(read('modern',{}).strength);if(n>=0.5&&n<=5)strength=n}catch(e){J.error(e)}
function factor(level){
 const x=Math.max(0,Math.min(99,level)-10)/20
 return (2+6*x*x*x)*strength
}
J.modern={factor,strength}
if(!w){
 const rate=()=>factor($gameActors&&$gameActors._data[1]?$gameActors._data[1].level:1)
 wrap(Game_Enemy.prototype,'dropItemRate',orig=>orig()*rate())
 if(window.DropManager&&DropManager.getConditionalRate)
  wrap(DropManager,'getConditionalRate',(orig,c)=>orig(c)*rate())
 wrap(Game_Troop.prototype,'expTotal',orig=>Math.round(orig()*rate()))
 // Battle rewards have already been scaled for the results window.
 wrap(Game_Actor.prototype,'gainExp',(orig,x)=>orig(x>0&&!$gameParty.inBattle()?Math.round(x*rate()):x))
 wrap(Game_Interpreter.prototype,'command315',function(orig){
  const value=this.operateValue
  this.operateValue=function(...args){const n=value.apply(this,args);return n>0?Math.round(n*rate()):n}
  try{return orig()}finally{this.operateValue=value}
 })
 // Enable the native G switch even after the opening event. Start once on
 // the first playable enemy map. Manual stop and death stay authoritative.
 wrap(Game_Party.prototype,'setHangUpSwitch',orig=>orig(true))
 wrap(Scene_Map.prototype,'start',function(orig){orig();$gameParty.setHangUpSwitch(true)})
 wrap(Game_Party.prototype,'stopHangUp',function(orig){$gameSystem._twinAfkOff=true;return orig()})
 wrap(Game_Party.prototype,'startHangUp',function(orig){$gameSystem._twinAfkOff=false;return orig()})
 wrap(Scene_Map.prototype,'update',function(orig){
  orig()
  if(!$gameSystem._twinAfkOff&&!$gameParty.isHangUp()&&Graphics.frameCount%60===0&&this.isActive()&&!SceneManager.isSceneChanging()&&
    $gamePlayer.canMove()&&!$gameMap.isEventRunning()&&$gameSystem.isMenuEnabled()&&$gameMap.hasEnemy()){
   $gameParty.readyStart()
  }
 })
}
DataManager.maxSavefiles=()=>1
DataManager.latestSavefileId=DataManager.lastAccessedSavefileId=()=>1
if(storage.getCurrentAutosaveSlot)storage.getCurrentAutosaveSlot=()=>1
wrap(Scene_Map.prototype,'start',function(orig){$gamePlayer.SaveGameId=1;return orig()})
wrap(DataManager,'saveGame',orig=>orig(1))
wrap(DataManager,'saveGameWithoutRescue',function(orig,id){
 if(id<=0)return orig(id)
 const file=slot()
 if(fs.existsSync(file)){
  const tmp=file+'.previous.tmp'
  fs.copyFileSync(file,tmp)
  fs.renameSync(tmp,file+'.previous')
 }
 return orig(1)
})
function depart(to,prefix){
 if(!/^[a-f0-9]{32}$/.test(ticket))throw Error('请用双世界启动器进入游戏')
 const f=p.join(J.base,'..',ticket+'.route')
 fs.writeFileSync(f,prefix+to,{flag:'wx'})
 nw.App.quit()
}
wrap(Window_MenuCommand.prototype,'makeCommandList',function(orig){
 orig()
 const i=this._list.findIndex(c=>c.symbol==='gameEnd')
 this.addCommand('前往异界','twinPortal',!!ticket&&$gameSystem.isSaveEnabled())
 if(i>=0)this._list.splice(i,0,this._list.pop())
})
wrap(Scene_Menu.prototype,'createCommandWindow',function(orig){
 orig()
 const menu=this._commandWindow
 let busy=false
 menu.setHandler('twinPortal',async()=>{
  if(busy)return
  busy=true;menu.deactivate()
  try{
   if(!$gameSystem.isSaveEnabled())throw Error('当前不能存档')
   $gameSystem.onBeforeSave()
   if(!await DataManager.saveGame(1)||!fs.statSync(slot()).size)throw Error('保存失败')
   if(!J.tw.published)throw Error('本地已存档，队伍同步失败')
   depart(1-w,'portal')
  }catch(e){J.error(e);alert('未切换世界。'+e.message);busy=false;menu.activate()}
 })
})
wrap(Scene_Boot.prototype,'start',function(orig){
 const loading=document.getElementById('twinLoading')
 if(loading)loading.remove()
 if(mode==='cover'&&w===1){
  Scene_Base.prototype.start.call(this)
  J.cover(strength,n=>{put('modern',{strength:n})},i=>depart(i,'direct'))
  return
 }
 if(mode!=='portal')return orig()
 Scene_Base.prototype.start.call(this)
 SoundManager.preloadImportantSounds()
 document.title=$dataSystem.gameTitle
 DataManager.setupNewGame()
 if(!fs.existsSync(slot()))return SceneManager.goto(Scene_Map)
 Promise.resolve().then(()=>DataManager.loadGame(1)).then(ok=>{
  if(!ok)throw Error('1 号档无效')
  Scene_Load.prototype.reloadMapIfUpdated.call(this)
  $gameSystem.onAfterLoad()
  SceneManager.goto(Scene_Map)
 }).catch(e=>{J.error(e);alert('读取异界 1 号档失败，已停止穿越并保留存档。');nw.App.quit()})
})
})(Journey)
