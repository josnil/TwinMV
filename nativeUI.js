;(function(J){
'use strict'
const t=J.tw,{w,wrap}=t,fs=require('fs'),path=require('path')
const data=JSON.parse(fs.readFileSync(path.join(J.base,'ui.json'),'utf8'))
const world=w?'大千世界':'再刷一把',prefix=path.join(J.base,'..','ui-icons'+(1-w))
const shades=['#c3c6ce','#ffffff','#9fec7f','#73ceff','#c0a3ff','#ff8cec','#ffb659','#ffe169','#ffe0ae','#ffa182','#f9d46f','#ff897e','#ffb4e2']
const shade=n=>shades[n]||'#e2ecfa'
const clean=x=>String(x||'').replace(/\\[a-z]+\[[^\]]*\]/ig,'').replace(/\\[{}.!|^]/g,'').trim()
let atlas=null,ids=[]
if(fs.existsSync(prefix+'.png')&&fs.existsSync(prefix+'.json')){
 ids=JSON.parse(fs.readFileSync(prefix+'.json','utf8'))
 const im=new Image()
 im.onload=()=>{atlas=new Bitmap(im.width,im.height);atlas.context.drawImage(im,0,0);atlas._setDirty()}
 im.src='data:image/png;base64,'+fs.readFileSync(prefix+'.png').toString('base64')
}
function icon(b,id,x,y,n){
 const index=ids.indexOf(+id)
 if(atlas&&index>=0)b.blt(atlas,index%32*32,Math.floor(index/32)*32,32,32,x,y,n,n)
 else{b.fillRect(x+3,y+3,n-6,n-6,'#284760');b.drawText('异',x,y,n,n,'center')}
}
function eqData(e){
 const d=e.detail||{},meta=data.gear[(e.weapon?'w':'a')+(d.original||e.base)]||{}
 return Object.assign({},meta,{icon:d.icon||meta.icon,q:d.quality==null?meta.q:+d.quality})
}
function layout(a){
 const slots=a.equipSlots(),used=new Set(),list=slots.map(()=>null)
 for(const e of t.gear(a)){
  const k=slots.findIndex((v,i)=>v===e.slot&&!used.has(i)&&!(a._equips[i]&&a._equips[i].object()))
  if(k>=0){list[k]=e;used.add(k)}else list.push(e)
 }
 return list
}
const equip=Window_EquipSlot.prototype
wrap(equip,'maxItems',function(orig){
 if(!this._actor||!this._actor._twinSource)return orig()
 return layout(this._actor).length
})
wrap(equip,'isEnabled',function(orig,k){
 if(this._actor&&this._actor._twinSource&&k>=this._actor.equipSlots().length)return false
 return orig(k)
})
function row(win,k){
 const a=win._actor
 if(!a||!a._twinSource||k<0)return null
 return layout(a)[k]
}
wrap(equip,'drawItem',function(orig,k){
 const e=row(this,k)
 if(!e)return orig(k)
 const r=this.itemRectForText(k),d=eqData(e),b=this.contents,ww=Math.max(this._nameWidth||0,76)
 this.changePaintOpacity(true);this.changeTextColor(this.systemColor())
 this.drawText(data.slots[e.slot]||'异界',r.x,r.y,ww)
 icon(b,d.icon,r.x+ww,r.y+2,32)
 this.changeTextColor(shade(d.q))
 this.drawText(clean(e.name),r.x+ww+39,r.y,r.width-ww-105)
 const font=b.fontSize;b.fontSize=18;this.changeTextColor('#8bdcca')
 this.drawText('异界',r.x+r.width-55,r.y,52,'right');b.fontSize=font;this.resetTextColor()
})
wrap(Window_SkillList.prototype,'drawItemName',function(orig,s,x,y,width){
 if(!s||!s.twinSkill)return orig(s,x,y,width)
 const d=data.skills[s.twinSkill]||{}
 icon(this.contents,d.icon,x+2,y+2,32)
 this.changeTextColor(shade(d.q))
 this.drawText(s.name,x+38,y,(width||312)-38)
 this.resetTextColor()
})
wrap(Window_BattleSkill.prototype,'drawItemName',function(orig,item,x,y,width){
 if(!item||!item.twinSkill)return orig(item,x,y,width)
 const size=Math.min(this.lineHeight()-2,Math.round(32*(this.scaleRate?this.scaleRate():1)))
 const d=data.skills[item.twinSkill]||{}
 icon(this.contents,d.icon,x+2,y+Math.floor((this.lineHeight()-size)/2),size)
 this.changeTextColor(shade(d.q))
 this.drawText(item.name,x+size+5,y,(width||312)-size-5)
 this.resetTextColor()
})
const scopes=['无','敌方单体','敌方全体','随机 1 次','随机 2 次','随机 3 次','随机 4 次','我方单体','我方全体','倒下的队友','倒下的全体队友','自身']
const skillList=Window_SkillList.prototype
wrap(skillList,'makeItemList',function(orig){
 orig()
 const a=this._actor
 if(!(SceneManager._scene instanceof Scene_Skill)||!a||!a._twinSource||this._stypeId!==(w?4:5))return
 const own=t.derive(a).passives
 for(const id of new Set(own.concat(t.aura(a)))){
  const name=(t.notes[id]||{}).name
  if(!name)continue
  this._data.push({name,twinSkill:id,twinPassive:true,fromParty:!own.includes(id),stypeId:this._stypeId})
 }
})
wrap(skillList,'isEnabled',function(orig,item){
 return item&&item.twinPassive?false:orig(item)
})
wrap(skillList,'drawItem',function(orig,k){
 const item=this._data[k]
 if(!item||!item.twinPassive)return orig(k)
 const r=this.itemRectForText(k)
 this.changePaintOpacity(true)
 this.drawItemName(item,r.x,r.y,r.width-85)
 const b=this.contents,font=b.fontSize
 b.fontSize=18;this.changeTextColor('#8bdcca')
 this.drawText(item.fromParty?'队友光环':'被动',r.x+r.width-84,r.y,82,'right')
 b.fontSize=font;this.resetTextColor()
})
function skillRows(s,a){
 if(s.twinPassive){
  const d=data.skills[s.twinSkill]||{},rows=[[s.fromParty?'队友光环':'被动技能    ·    无需施放','#97e6d8']]
  for(const value of t.passiveValues(s.twinSkill))rows.push([value,'#f6e4b2'])
  if(d.desc||d.lines&&d.lines.length){
   rows.push(['原作说明','#a4b9d5'])
   for(const x of new Set([d.desc].concat(d.lines||[]).filter(Boolean)))rows.push([clean(x).replace(/\n/g,' '),'#dbe4f0'])
  }
  return [d,rows]
 }

 const d=data.skills[s.twinSkill]||{},list=[]
 const type=s.stypeId===1?(w?'战技':'魔法'):(w?'魔法':'战技')
 const costs=[s.mpCost?'MP '+s.mpCost:'',s.tpCost?'TP '+s.tpCost:'',s.twinCD?'冷却 '+s.twinCD+' 回合':''].filter(Boolean)
 list.push([type+'   ·   '+scopes[s.scope]+'   ·   '+(costs.join('    ')||'无消耗'),'#9bd7f6'])
 if(a&&a._twinSource&&s.twinSkill===4629){const probe=new Game_Action(a);probe.setSkill(s.id);list.push(['当前 '+probe.numRepeats()+' 段    盛比破'+(t.stateHits(a,s)?'已触发 +2':'未触发'),'#ffd38d'])}
 const desc=clean(d.desc).split(/\r?\n/).filter(x=>x&&x!==type)
 if(desc.length)list.push([desc.join('  '),'#dbe4f0'])
 const notes=(d.lines||[]).map(clean)
 const req=notes.find(x=>/^武器限制/.test(x))
 if(req)list.push([req+(a&&a.isSkillWtypeOk&&a.isSkillWtypeOk(s)?'    已满足':''),'#ffd38d'])
 if(s.damage.type){
  const changes=t.context20&&t.context20(a,s)
  const el=$dataSystem.elements[changes&&changes.element||s.damage.elementId]||'普通'
  list.push([el+'属性    '+['必中','物理命中','魔法命中'][changes&&changes.sure?0:s.hitType]+'    '+(s.damage.critical?'可暴击':'不可暴击'),'#99d7cf'])
 }
 for(const line of notes.filter(x=>/^(效果|特殊效果|附加|被动效果|特效|技能效果)/.test(x)))list.push([line,'#f6e4b2'])
 if(s.damage.type&&s.damage.formula){
  const formula=s.damage.formula.replace(/\b([ab])\.(atk|mat|def|mdf|agi|luk|mhp|mmp|hp|mp|tp)\b/g,(_,unit,k)=>(unit==='a'?'己方':'目标')+({atk:'攻击',mat:'魔攻',def:'防御',mdf:'魔防',agi:'敏捷',luk:'幸运',mhp:'生命上限',mmp:'魔法上限',hp:'生命',mp:'魔法',tp:'怒气'})[k]).replace(/\*/g,'×')
  list.push(['结算    '+formula,'#bce7ff'])
 }
 for(const fx of s.effects||[])if([21,22].includes(fx.code)&&fx.dataId&&$dataStates[fx.dataId])list.push([(fx.code===21?'附加':'解除')+'    '+$dataStates[fx.dataId].name+'   '+Math.round(fx.value1*100)+'%','#b6e6bf'])
 if(s.proc&&a&&a._twinSource){const c=t.chainInfo(a,s);list.push(['追击    '+(c.ready?'已满足条件':'条件未满足')+'   '+Math.round(c.chance*100)+'%','#ffc47d'])}
 return [d,list]
}
function gearRows(e,a){
 const d=eqData(e),v=e.detail||{},list=[]
 list.push([[data.slots[e.slot],t.required(e,a)?'需 Lv.'+t.required(e,a):'',v.random?'随机装备':'',v.upgrades&&v.upgrades.length?'强化 +'+v.upgrades.length:'','已生效'].filter(Boolean).join('   ·   '),'#97e6d8'])
 if(t.drinkGlove(e))list.push(['跨界不提供击杀回魔。','#ffd38d'])
 const params=e.params.map((n,i)=>n?['生命','魔法','攻击','防御','魔攻','魔防','敏捷','幸运'][i]+' '+(n>0?'+':'')+n:'').filter(Boolean)
 for(let i=0;i<params.length;i+=3)list.push([params.slice(i,i+3).join('      '),'#e4eafa'])
 if(v.gems&&v.gems.length){
  const gems=new Map()
  for(const x of v.gems){const key=clean(x).replace(/^宝珠[:：]/,'');gems.set(key,(gems.get(key)||0)+1)}
  list.push(['镶嵌    '+Array.from(gems,([name,n])=>name+(n>1?' ×'+n:'')).join(' · '),'#c9bfff'])
 }
 for(const line of t.showRolls(v))list.push([line,'#9adfe1'])
 for(const item of t.derive(a).thresholds)if(e.suits.some(id=>+id===+item.id))list.push([item.name+'    '+item.count+'/'+item.min+'件    '+(t.missingTier(item.id,item.min)?'缺少部件，无法凑齐':item.count>=item.min?'已激活':'未激活'),'#f9d282'])
 if(d.desc||(d.lines||[]).some(x=>/^(效果|特效|被动|装备效果)/.test(x)))list.push(["原作说明    ·    特效适配情况见 F6","#a4b9d5"])
 for(const s of (d.lines||[]).filter(x=>/^(效果|特效|被动|装备效果)/.test(x)))list.push([s,'#e3decd'])
 if(d.desc)list.push([clean(d.desc).replace(/\n/g,' '),'#c6d2e5'])
 return [d,list]
}
function display(h,win,obj,isGear,page=0){
 const a=win&&win._actor
 const [d,lines]=isGear?gearRows(obj,a):skillRows(obj,a)
 const width=Math.min(484,Graphics.boxWidth-24),max=Math.min(15,Math.floor((Graphics.boxHeight-122)/27))
 const rows=[],measure=new Bitmap(1,1)
 measure.fontSize=20
 for(const [text,color] of lines){
  let current=''
  for(const ch of clean(text).match(/[+\-]?\d+(?:\.\d+)?%?[）)]?|[a-zA-Z]+|./gu)||[]){
   if(current&&measure.measureTextWidth(current+ch)>width-49&&!/^[。，！、）)]$/.test(ch)){rows.push([current,color]);current=''}
   current+=ch
  }
  if(current)rows.push([current,color])
 }
 const pages=Math.max(1,Math.ceil(rows.length/max))
 page=page%pages
 h._twinNext=pages>1?()=>display(h,win,obj,isGear,page+1):null
 h._twinPage=page+1
 rows.splice(0,page*max);rows.length=Math.min(rows.length,max)
 const height=99+rows.length*27,b=new Bitmap(width,height),tone=shade(d.q)
 b.fillRect(0,0,width,height,'#596f89');b.fillRect(2,2,width-4,height-4,'rgba(14,22,36,0.98)')
 b.fillRect(2,2,5,height-4,tone)
 b.fontSize=24;b.textColor=tone
 icon(b,d.icon,18,11,32);b.drawText(clean(obj.name),60,8,width-218,38)
 b.fontSize=18;b.textColor='#a4b9d5';b.drawText(world+(data.quality[d.q]?' · '+data.quality[d.q]:''),width-174,10,158,34,'right')
 b.fillRect(18,52,width-34,1,'#41546b')
 b.fontSize=20
 rows.forEach(([text,c],i)=>{b.textColor=c;b.drawText(text,19,59+i*27,width-36,27)})
 b.fontSize=16;b.textColor='#9eb4cb'
 b.drawText(pages>1?'Tab 翻页    '+(page+1)+' / '+pages+'      ·      地图按 F6 查看详情':obj.twinPassive?'异界被动    仅供查看':(isGear?'只读副本    地图按 F6 查看词条或穿脱':'异界技能    地图按 F6 查看完整结算'),19,height-34,width-36,26)
 if(!h._twinWidth)h._twinWidth=h.width
 h.item=obj;h.bitmap=b;h.width=width;h.height=height;h.setFrame(0,0,width,height)
 const r=win&&win.index()>=0?win.itemRect(win.index()):null
 const left=r?win.x+win.padding+r.x:0,top=r?win.y+win.padding+r.y:60
 h.x=left>=width+10?Math.max(8,left-width-10):Math.min(Graphics.boxWidth-width-8,left+(r?r.width:0)+8)
 h.y=Math.max(8,Math.min(top,Graphics.boxHeight-height-8))
 const scene=SceneManager._scene
 if(scene instanceof Scene_Battle&&win===scene._skillWindow&&!h.parent){
  scene.addChild(h);h._twinBattleParent=scene
 }
 h.visible=true
 if(J.test)h._twinReport=[obj.name,data.quality[d.q],rows.map(x=>x[0]),h.x,h.y,width,height,!!atlas]
}
function detachBattle(h){
 if(h._twinBattleParent&&h.parent===h._twinBattleParent)h.parent.removeChild(h)
 h._twinBattleParent=null
}
wrap(Sprite_ItemHelp.prototype,'hide',function(orig){
 detachBattle(this)
 return orig()
})
let context=null
wrap(Window_SkillList.prototype,'updateHelp',function(orig){
 context=this
 try{return orig()}finally{context=null}
})
wrap(Sprite_ItemHelp.prototype,'setItem',function(orig,item){
 detachBattle(this)
 this._twinNext=null
 if(this._twinWidth){
  this.width=this._twinWidth;this._twinWidth=null;this.height=1;this.bitmap=new Bitmap(this.width,1)
  if(J.test)this._twinReport=null
 }
 if(item&&item.twinSkill){this.hide();return display(this,context,item,false)}
 return orig(item)
})
wrap(equip,'updateHelp',function(orig){
 const result=orig(),e=row(this,this.index())
 if(e&&this._helpWindow instanceof Sprite_ItemHelp)display(this._helpWindow,this,e,true)
 return result
})
wrap(Sprite_ItemHelp.prototype,'update',function(orig){
 orig()
 if(this.visible&&this._twinNext&&Input.isTriggered('tab')){this._twinNext();SoundManager.playCursor()}
})
if(J.test)t.uiTestDisplay=display
t.uiLayout=layout
})(Journey)
