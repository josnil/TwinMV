// Standalone checks. No game, network or save files needed.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
function make(w,strength){
 const ctx={Game_System:class{},Input:{keyMapper:{}},require,process:{env:{}},$gameActors:{_data:[null,{level:30}]},$gameSystem:{},Graphics:{frameCount:60},
  $gamePlayer:{canMove:()=>true},$gameMap:{hasEnemy:()=>true,isEventRunning:()=>false},
  SceneManager:{isSceneChanging:()=>false},DropManager:{getConditionalRate:()=>0.01},
  DataManager:{saveGame:x=>x},StorageManager:{getCurrentAutosaveSlot:()=>4}}
 for(const k of ['Game_Player','Game_Enemy','Game_Troop','Game_Actor','Game_Interpreter','Game_Party','Scene_Map','Scene_Menu','Scene_Boot','Window_MenuCommand'])ctx[k]=class{}
 ctx.Game_Enemy.prototype.dropItemRate=()=>1.5
 ctx.Game_Troop.prototype.expTotal=()=>100
 ctx.Game_Actor.prototype.gainExp=x=>x
 ctx.Game_Interpreter.prototype.command315=function(){return this.operateValue()}
 ctx.Scene_Map.prototype.update=function(){}
 ctx.Game_Player.prototype.moveStraight=function(d){this.facing=d;return 42}
 ctx.Scene_Boot.prototype.start=function(){return 'direct'}
 ctx.document={getElementById:()=>null}
 ctx.jQuery={toaster:()=>1}
 ctx.Game_Party.prototype.startHangUp=function(){this.active=true}
 ctx.Game_Party.prototype.stopHangUp=function(){this.active=false}
 ctx.$gameParty=Object.assign(new ctx.Game_Party(),{readyStart(){this.startHangUp()},isHangUp(){return !!this.active},inBattle:()=>false})
 ctx.$gameSystem.isMenuEnabled=()=>true
 ctx.Journey={tw:{w,read:()=>({strength}),wrap(o,k,f){const base=o[k];o[k]=function(...args){return f.call(this,base.bind(this),...args)}}}}
 ctx.window=ctx
 vm.runInNewContext(fs.readFileSync(__dirname+'/modern.js','utf8'),ctx)
 return ctx
}
for(const w of [0,1]){
 const c=make(w,2),a=new c.Game_Actor()
 assert.equal(c.DataManager.maxSavefiles(),1)
 assert.equal(c.StorageManager.getCurrentAutosaveSlot(),1)
 assert.equal(c.DataManager.saveGame(8),1)
 assert.equal(new c.Game_Enemy().dropItemRate(),w?1.5:24)
 assert.equal(c.DropManager.getConditionalRate([]),w?0.01:0.16)
 assert.equal(new c.Game_Troop().expTotal(),w?100:1600)
 assert.equal(a.gainExp(100),w?100:1600)
 assert.equal(a.gainExp(-100),-100)
 c.$gameParty.inBattle=()=>true
 assert.equal(a.gainExp(1600),1600)
 const event=new c.Game_Interpreter()
 event.operateValue=()=>100
 assert.equal(event.command315(),w?100:1600)
 assert.equal(event.operateValue(),100)
 const map=new c.Scene_Map()
 map.isActive=()=>true
 map.update()
 assert.equal(c.$gameParty.isHangUp(),false)
 c.$gameParty.readyStart()
 map.update()
 assert.equal(c.$gameParty.isHangUp(),true)
 c.$gameParty.stopHangUp()
 map.update()
 assert.equal(c.$gameParty.isHangUp(),false)
}
assert.deepEqual([1,10,20,30,40].map(make(0,1).Journey.modern.factor),[2,2,2.75,8,22.25])
for(const w of [0,1]){
 const c=make(w,1),boot=new c.Scene_Boot()
 c.$={}
 assert.equal(boot.start(),'direct')
 assert.equal(c.$.toaster,w?undefined:c.jQuery.toaster)
 c.$.toaster=()=>2
 boot.start()
 assert.equal(c.$.toaster(),2)
 const player=Object.assign(new c.Game_Player(),{x:17,y:29,direction(){return this.facing},
  isMovementSucceeded:()=>false,canMove:()=>true,isTransferring:()=>false,
  checkEventTriggerHere(k){assert.equal(k.join(','),'1');this.checks++},checks:0})
 c.$gameMap.mapId=()=>24
 assert.equal(player.moveStraight(2),42)
 assert.equal(player.checks,w?0:1)
 player.moveStraight(4)
 player.x=19;player.moveStraight(2)
 player.x=17;player.y=28;player.moveStraight(2)
 player.y=29;c.$gameMap.mapId=()=>25;player.moveStraight(2)
 c.$gameMap.mapId=()=>24;c.$gameMap.isEventRunning=()=>true;player.moveStraight(2)
 c.$gameMap.isEventRunning=()=>false;player.isMovementSucceeded=()=>true;player.moveStraight(2)
 assert.equal(player.checks,w?0:1)
}
console.log('TwinMV 0.22.7 OK')
