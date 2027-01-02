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
 // Keep G available, but never start a session on entering an enemy map.
 wrap(Game_Party.prototype,'setHangUpSwitch',orig=>orig(true))
 wrap(Scene_Map.prototype,'start',function(orig){orig();$gameParty.setHangUpSwitch(true)})
 // The south edge of the hall has three player-touch exits gated on facing down.
 // Turning at the boundary fails movement, so MV normally skips the tile event.
 wrap(Game_Player.prototype,'moveStraight',function(orig,d){
  const result=orig(d)
  if(d===2&&!this.isMovementSucceeded()&&this.direction()===2&&$gameMap.mapId()===24&&
     this.y===29&&this.x>=16&&this.x<=18&&this.canMove()&&!this.isTransferring()&&!$gameMap.isEventRunning()){
   this.checkEventTriggerHere([1])
  }
  return result
 })
}
// The original HTML loads another jQuery after start.js. Retain the native
// AXY handler installed by the synchronous plugin loader on the first copy.
const nativeToast=window.jQuery&&window.jQuery.toaster
// Single-save rewards use the original reward commands, including independent equipment.
function redeemAll(){
 const ev=$dataCommonEvents[w?8:6]
 if(!ev||ev.name!=='兑换码')return
 const groups=new Map()
 let id=0
 for(const row of ev.list){
  const p=row.parameters
  if(row.code===111&&p[0]===0&&(w?[3,4]:[1]).includes(row.indent)){
   id=p[1];if(!groups.has(id))groups.set(id,[])
  }else if(id&&([125,126,127,128].includes(row.code)||row.code===355&&/^ConfigManager\.DesignationN\[30\] = true;/.test(p[0]))){
   groups.get(id).push({...row,indent:1})
  }else if(row.code===121&&id){if(p[0]!==id||p[1]!==id||p[2]!==0)return;id=0}
 }
 if(id||groups.size!==(w?8:20)||[...groups.values()].some(x=>!x.length))return
 const list=[],add=(code,parameters=[],indent=0)=>list.push({code,parameters,indent})
 const message=text=>{add(101,['',0,0,2],1);add(401,[text],1)}
 add(111,[12,'!!$gameSystem._twinRedeemed24'])
 message('本存档已领取本世界全部兑换码奖励。')
 add(0,[],1);add(411)
 for(const [flag,rewards] of groups){
  add(111,[0,flag,1],1)
  // The PC and mobile branches share switch 206. Keep both rewards under one guard.
  for(const row of rewards){
   if(row.code===355)add(355,['ConfigManager.DesignationN = ConfigManager.DesignationN || []; ConfigManager.DesignationN[30] = true;'],2)
   else list.push({...row,indent:2})
  }
  add(121,[flag,flag,0],2);add(0,[],2);add(412,[],1)
 }
 add(355,['$gameSystem._twinRedeemed24 = true;'],1)
 message('本世界兑换码奖励已全部领取。已领礼包不会重复发放。')
 add(0,[],1);add(412);add(0)
 ev.list=list
}
let rewardsReady=false
wrap(DataManager,'isDatabaseLoaded',function(orig){
 const ok=orig()
 if(ok&&!rewardsReady){redeemAll();rewardsReady=true}
 return ok
})
if(!w){
 if(!window.TwinHost){
  const bind=()=>Object.assign(Input.keyMapper,{87:'up',65:'left',83:'down',68:'right'})
  wrap(Scene_Map.prototype,'start',function(orig,...args){const result=orig(...args);bind();return result})
  if(Input._revertButton)wrap(Input,'_revertButton',function(orig,...args){const v=orig(...args);bind();return v})
 }
 wrap(Game_Party.prototype,'maxItems',function(orig,item){
  return item&&DataManager.isItem(item)&&item.itypeId===1?999:orig(item)
 })
 // The map events keep their rod/bait checks, loot tables and respawn timers.
 wrap(Game_System.prototype,'gauge',function(orig,id){
  const g=orig(id)
  if(id==='fishing'&&!g._twinInstant){
   g._twinInstant=true
   g.start=function(){this.__result=1;return this}
  }
  return g
 })
}else if(window.Star?.Achievement?.Manager){
 wrap(Star.Achievement.Manager,'data',function(orig,id){
  if(!Array.isArray(this._items))this.init()
  return orig(id)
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
 if(!w&&window.$&&typeof window.$.toaster!=='function'&&typeof nativeToast==='function')window.$.toaster=nativeToast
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
 // Portal entry bypasses both the boot splash and the title scene. Restore
 // plugin registrations without displaying the title or running its commands.
 if(w&&window.Star){
  const ac=Star.Achievement
  if(ac&&ac.Manager&&!Array.isArray(ac.Manager._items)){
   ac.Manager.init()
   if(ac.settings.usePopup&&Star.Tween)ac.PopupManager.init()
  }
 }
 DataManager.setupNewGame()
 if(w&&window.Star&&((Star.DropShield&&!Star.DropShield.ComLen)||
    (Star.MOG_TrPopUpBattle&&!Star.MOG_TrPopUpBattle.ComLen)))new Scene_Title()
 if(!fs.existsSync(slot()))return SceneManager.goto(Scene_Map)
 Promise.resolve().then(()=>DataManager.loadGame(1)).then(ok=>{
  if(!ok)throw Error('1 号档无效')
  Scene_Load.prototype.reloadMapIfUpdated.call(this)
  $gameSystem.onAfterLoad()
  SceneManager.goto(Scene_Map)
 }).catch(e=>{J.error(e);alert('读取异界 1 号档失败，已停止穿越并保留存档。');nw.App.quit()})
})
})(Journey)
