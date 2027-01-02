(function(J){
const tw=J.tw
function guests(){return tw.guests()}
function toggle(a,i){
 const e=a._twinSource.gear.find(g=>g&&g.i===i);if(!e||tw.disabledGear(e)||tw.required(e,a)>a.level)return;i=tw.keyFor(a._twinSource,e);let off=a._twinOff=tw.migrateOff(a,a._twinSource)
 if(off.includes(i))off.splice(off.indexOf(i),1);else off.push(i)
 a.need_refresh=true;a.refresh()
}
tw.toggle=toggle
function Panel(){this.initialize.apply(this,arguments)}
Panel.prototype=Object.create(Window_Command.prototype)
Panel.prototype.constructor=Panel
Panel.prototype.windowWidth=function(){return Graphics.boxWidth}
Panel.prototype.windowHeight=function(){return Graphics.boxHeight}
Panel.prototype.makeCommandList=function(){
 if(this.detail){this.detail.forEach((s,i)=>this.addCommand(s,'back'));this.addCommand(this.view?'返回角色详情':'返回旅伴名单','back');return} const all=guests(),a=all[this.page||0]
  const cap=tw.highest(),inside=all.filter(tw.joined).length
  if(!this.view){
   this.addCommand('异界旅伴    ·    '+(tw.w?'大千世界':'再刷一把')+'       已入队 '+inside+' / '+all.length+'       当前队伍最高等级  Lv.'+cap,'heading',false)
   this.addCommand('选择角色查看装备与技能，确认入队或离队。待命角色不占队伍位置。','heading',false)
   for(const m of all){
    const on=tw.joined(m),lv=Math.min(cap,m.level)
    const count=m._twinSource.gear.filter(e=>e&&!tw.disabledGear(e)&&!tw.isOff(m,e)&&tw.required(e,m)>lv).length
    const text=on?'已入队':m.level>cap?'入队后 Lv.'+lv:'待命'
    this.addCommand(m.name(),'visitor',true,{id:m.actorId(),level:m.level,on,text,count:on?0:count})
   }
   if(!all.length)this.addCommand('在另一个世界正常存档，再回本世界读档即可同步。','heading',false)
   this.addCommand('跨界装备说明    ·    查看禁用装备与缺件套装','gearLimits')
   this.addCommand('返回地图','cancel')
   return
  }
 if(a){
  const r=a._twinSource,enabled=tw.gear(a)
  this.addCommand('‹  '+a.name()+'   Lv.'+a.level+'     '+((this.page||0)+1)+' / '+all.length+'      左右切换队员  ›','next')
  const on=tw.joined(a),lv=Math.min(a.level,cap),blocked=r.gear.filter(e=>e&&!tw.disabledGear(e)&&!tw.isOff(a,e)&&tw.required(e,a)>lv).length
  this.addCommand(on?($gameParty._actors.length>1?'离开队伍    ·    保留进度与装备，返回待命名单':'队伍至少需要一人'):'加入队伍    ·    入队等级 Lv.'+lv+'    ·    将卸下 '+blocked+' 件等级不足的装备','membership',!on||$gameParty._actors.length>1)
  const form=tw.formation20(a)
  if(form){
   const title=form.tier===4?tw.notes[2535+form.index].name:'五行之术 · '+form.name
   this.addCommand('五行移位    '+title+'    确认切换至「'+form.next+'」','rotate20')
  }
  for(const e of r.gear.filter(Boolean)){
   if(tw.disabledGear(e)){
    this.addCommand('[跨界禁用]  '+e.name+'    缺少随机词条模板','gear',false,e.i)
    continue
   }
   const off=tw.isOff(a,e),min=tw.required(e,a),locked=min>a.level
   this.addCommand((locked?'[需 Lv.'+min+']  ':off?'[已卸下]  ':enabled.includes(e)?'[生效中]  ':'[未适配或占用]  ')+e.name+(tw.drinkGlove(e)?'    跨界不提供击杀回魔':min?'    Lv.'+min:''),'gear',!locked&&(off||enabled.includes(e)),e.i)
  }
  this.addCommand('原世界升级技能    ·    换算 Lv.'+tw.sourceLevel16(a)+'    查看学习进度 ›','growth')
  this.addCommand('可用主动技 '+a.skills().filter(s=>s.twinSkill).length+'    被动 '+tw.passives(a).length+'    确认查看套装与被动 ›','summary')
  for(const s of a.skills().filter(s=>s.twinSkill))this.addCommand('    '+s.name+'      MP '+s.mpCost+(s.twinCD?'    冷却 '+s.twinCD:'')+'    ›','skill',true,s.id)
 }else this.addCommand('另一世界存档后，在这里重新读档即可接收队员','info',false)
 this.addCommand('返回旅伴名单    ·    装备按确认键穿脱，Shift 查看词条','cancel')
}
const draw14=Panel.prototype.drawItem
Panel.prototype.drawItem=function(i){
 const row=this._list[i]
 if(!row||!['visitor','heading','membership'].includes(row.symbol))return draw14.call(this,i)
 const r=this.itemRectForText(i),b=this.contents,font=b.fontSize
 this.changePaintOpacity(true)
 if(row.symbol==='visitor'){
  const e=row.ext
  this.changeTextColor(e.on?'#8de0c0':'#d9e4f2')
  this.drawText(row.name,r.x+12,r.y,330)
  this.changeTextColor('#b4c9ec');this.drawText('Lv.'+e.level,r.x+360,r.y,150)
  this.changeTextColor(e.on?'#92eccb':'#ffd594');this.drawText(e.text,r.x+532,r.y,260)
  b.fontSize=21
  this.changeTextColor('#efb399');if(e.count)this.drawText(e.count+' 件装备等级不足',r.x+788,r.y,240)
  this.changeTextColor('#a7c9e8');this.drawText('查看  ›',r.x+r.width-130,r.y,112,'right')
 }else{
  b.fontSize=row.symbol==='heading'&&i!==0?21:26
  this.changeTextColor(row.symbol==='membership'?'#ffe1a1':i===0?'#92e7d3':'#a7c9e8')
  this.drawText(row.name,r.x+12,r.y,r.width-22)
 }
 b.fontSize=font;this.resetTextColor()
}
Panel.prototype.openVisitor=function(id){
 this.page=guests().findIndex(m=>m.actorId()===id)
 this.view=true;this.refresh();this.setTopRow(0);this.select(1);this.activate()
}
Panel.prototype.overview=function(){
 this.view=false;this.refresh();this.select(2+(this.page||0));this.activate()
}

Panel.prototype.flip=function(d){
 if(!this.view)return
 if(this.detail)return;const len=guests().length
 if(len){this.page=((this.page||0)+len+d)%len;this.refresh();this.select(0);this.setTopRow(0)}
 this.activate()
}
Panel.prototype.cursorRight=function(){this.flip(1)}
Panel.prototype.cursorLeft=function(){this.flip(-1)}
function skillTag(k,v){
 const rx17=/^(AgainUse|ConsumeReduce|SkillCriPush)(All|Mf|Zj|\d+)$/.exec(k)
 if(rx17){
  const action=({AgainUse:'再次施放',ConsumeReduce:'消耗降低',SkillCriPush:'暴击增加'})[rx17[1]]
  const who=({All:'全部技能',Mf:'魔法',Zj:'战技'})[rx17[2]]||(tw.mapped[+rx17[2]]||{}).name||('来源技能 '+rx17[2])
  return who+'   '+action+' '+parseFloat(v)+'%'
 }
 const m=/^SkillPass(\d{4})(?:-(\d{4}))?$/.exec(k)
 if(m){const skill=tw.mapped[+m[1]];return (m[2]?m[1]+' 至 '+(+m[2]-1):skill?skill.name:'来源技能 '+m[1])+'   '+(parseFloat(v)>=0?'+':'')+v}
 const type=/^SkillTypesDvup([A-Z])$/.exec(k)
 if(type)return type[1]+' 类伤害    '+parseFloat(v)+'%'
 return null
}
function showStep(v){
 const labels={xparam:['命中','闪避','暴击','抗暴','魔法闪避','魔法反射','反击'],bResult:['经验','金币','物品掉落']}
 return (v.adds||[]).map(t=>(t.kind==='param'?TextManager.param(t.index):labels[t.kind][t.index])+' '+(t.amount>=0?'+':'')+t.amount+(t.kind==='param'?'':'%')).join(' · ')
}
function triggerLine(v){
 if(v.mode)return (v.critical?'暴击':'开战')+' · '+v.mode+'   '+v.name+' '+v.chance+'%'
 return (v.heal?'治疗附加':v.self?'命中时自身获得':'命中附加')+'   '+v.name+' '+v.chance+'%'
}
function showRolls(d){
 const lines=[]
 for(const roll of d.rolls||[]){
  const changes=roll.delta.map((v,i)=>v?TextManager.param(i)+(v>0?'+':'')+v:'').filter(Boolean)
  for(const t of roll.traits||[]){
   if(t.code===22)changes.push(['命中','闪避','暴击','抗暴','魔法回避','反射','反击','生命回复','魔法回复','怒气回复'][t.dataId]+' '+Math.round(t.value*10000)/100+'%')
   if(t.code===21)changes.push(TextManager.param(t.dataId)+' '+Math.round((t.value-1)*10000)/100+'%')
  }
  lines.push((roll.kind==='prefix'?'前缀':roll.kind==='suffix'?'后缀':'词条')+'    '+roll.name+'    #'+roll.id)
  for(const [k,v] of Object.entries(roll.triggers||{})){const b=tw.triggerTag(k,v)||tw.eventTag(k,v);if(b)lines.push('    '+triggerLine(b))}
  for(let i=0;i<changes.length;i+=4)lines.push('    '+changes.slice(i,i+4).join(' · '))
 }
 return lines
}
tw.showRolls=showRolls

function details(a,e){
 const d=e.detail||{},lines=[e.name]
 const clean=s=>String(s).replace(/\\[iIcC]\[\d+\]/g,'').replace(/^符石[:：]/,'')
 lines.push('来源装备    '+(d.baseName||e.name)+'     实例 #'+e.id)
 if(tw.disabledGear(e))return lines.concat('缺少随机词条模板，跨界时整件禁用。返回原世界后仍可使用。')
 if(tw.drinkGlove(e))lines.push('跨界不提供击杀回魔。')
 if(d.random)lines.push('随机装备    保留来源实例的最终数值')
 lines.push(...showRolls(d))
 if(d.upgrades&&d.upgrades.length)lines.push('强化 +'+d.upgrades.length+'    '+d.upgrades.map(clean).join(' · '))
 if(d.gems&&d.gems.length)lines.push('镶嵌    '+d.gems.map(clean).join(' · '))
 lines.push('属性    来源最终值（相对基础装备的总变化）')
 for(let j=0;j<8;j+=2){
  const values=[j,j+1].map(k=>{
   let delta=d.baseParams?e.params[k]-d.baseParams[k]:0
   return TextManager.param(k)+'  '+e.params[k]+(delta?' ('+(delta>0?'+':'')+delta+')':'')
  })
  lines.push(values.join('          '))
 }
 const x=tw.derive(a),active=x.gear.includes(e)
 const pct=n=>(n>0?'+':'')+Math.round(n*10000)/100+'%'
 for(const t of e.traits||[]){
  const stat=t.code===21?TextManager.param(t.dataId):t.code===22?['命中','闪避','暴击','抗暴','魔法回避','反射','反击','生命回复','魔法回复','怒气回复'][t.dataId]:null
  if(stat)lines.push('实例特性    '+stat+' '+pct(t.value-(t.code===21?1:0)))
  if(t.code===43&&(tw.mapped[t.dataId]||tw.tags[t.dataId]))lines.push('附带技能    '+(tw.mapped[t.dataId]||tw.notes[t.dataId]).name)
 }
 for(const id of new Set(e.suits||[])){
  const count=x.gear.filter(g=>g.suits.includes(id)).length
  for(const step of a._twinSource.suits[id]||[]){
   if(tw.missingTier(id,step.min)){
    lines.push(step.min+' 件档    缺少可用部件，无法凑齐')
    continue
   }
   const after=count+(active?-1:1)
   if((count>=step.min)!==(after>=step.min))lines.push((active?'卸下将失去':'穿上将激活')+'    '+step.min+' 件套    '+step.skills.map(k=>(tw.notes[k]||tw.mapped[k]||{}).name).filter(Boolean).join('、'))
  }
 }

 const rates=[]
 for(let [key,obj] of [['%',d.amp],['',d.flat]])for(let [k,v] of Object.entries(obj||{})){
  if(!v||!$dataSystem.elements[k])continue
  rates.push($dataSystem.elements[k]+' '+(v>0?'+':'')+(key?Math.round(v*10000)/100:v)+key)
 }
 for(let j=0;j<rates.length;j+=4)lines.push(rates.slice(j,j+4).join('     '))
 const attrs={passiveHarmRi:'最终伤害',passiveCrHarmRi:'暴击伤害',passiveAPLUS:'额外行动'}
 for(let k of Object.keys(attrs))if((d.meta||{})[k])lines.push(attrs[k]+'    '+parseFloat(d.meta[k])+'%')
 if(tw.itemRates17)for(const [k,v] of Object.entries(tw.itemRates17(e)))lines.push(skillTag(k,v))
 for(const [k,v] of Object.entries(d.meta||{})){const hit=tw.triggerTag(k,v)||tw.eventTag(k,v);if(hit)lines.push(triggerLine(hit));const str=skillTag(k,v);if(str)lines.push(str)}
 for(let v of tw.derive(a).thresholds)if(!tw.missingTier(v.id,v.min)&&(e.suits.includes(+v.id)||e.suits.includes(v.id)))lines.push((v.count>=v.min?'已达成    ':'未达成    ')+v.name+'    '+v.count+'/'+v.min+' 件    '+showStep(v))
 return lines
}
Panel.prototype.showDetail=function(){
 const a=guests()[this.page||0],e=a&&a._twinSource.gear.find(g=>g&&g.i===this.currentExt())
 if(this.currentSymbol()!=='gear'||!e)return
 this.previous=this.index();this.detail=details(a,e);this.refresh();this.select(0);this.setTopRow(0);this.activate()
}
Panel.prototype.hideDetail=function(){
 this.detail=null;this.refresh();this.select(this.previous||0);this.activate()
}
const updatePanel=Panel.prototype.update
Panel.prototype.update=function(){
 updatePanel.call(this)
 if(this.active&&Input.isTriggered('shift'))this.detail?this.hideDetail():this.showDetail()
}

tw.passiveValues=function(id){
 const names={passiveEXTTP:'怒气上限',passiveHarmRi:'最终伤害',passiveCrHarmRi:'暴击伤害',passiveAPLUS:'额外行动',passiveGRUP:'金钱获取',passiveIRUP:'物品掉落',passivePREE:'先制',passiveASUP:'防偷袭'}
 const pct=['passiveHarmRi','passiveCrHarmRi','passiveAPLUS','passiveIRUP','passiveGRUP']
  const vals=[]
  for(const [k,v] of Object.entries(tw.tags[id])){
   if(k==='passivePRETP'){vals.push('保留怒气');continue}
   if(k.startsWith('passiveWPNM')){vals.push('原世界武器类型 '+Number(k.slice(-2))+' 精通 +'+v);continue}
   const cond=/^passive(X?)PBSTEX(\d)$/.exec(k)
   if(cond){
    const [n,gate,threshold]=v.split(',')
    const stat=cond[1]?['命中','闪避','暴击','抗暴','魔法回避','反射','反击','生命回复','魔法回复','怒气回复'][+cond[2]]:TextManager.param(+cond[2])
    vals.push(gate.slice(0,2)+(gate.endsWith('UP')?'≥':'≤')+threshold+'% '+stat+' '+n+(cond[1]?'%':''));continue
   }
   let name=names[k],m;const info=skillTag(k,v);if(info){vals.push(info);continue}
   if(m=/^passivePBST(\d)$/.exec(k))name=TextManager.param(+m[1])
   if(m=/^passiveXPBST(\d)$/.exec(k))name=['命中','闪避','暴击','抗暴','魔法回避','反射','反击','生命回复','魔法回复','怒气回复'][+m[1]]
   if(m=/^passiveSPBST(\d)$/.exec(k))name=['受击率','防御效果','回复效果','药物效果','魔耗率','怒气获得','物理承伤','魔法承伤','地形伤害','经验获取'][+m[1]]
   if(m=/^passiveATKST(\d+)$/.exec(k)){vals.push('攻击附加 '+$dataStates[+m[1]].name+' '+v+'%');continue}
   if(m=/^passiveSTREG(\d+)$/.exec(k)){vals.push('免疫'+$dataStates[+m[1]].name);continue}
   if(m=/^passiveELUP(\d+)$/.exec(k))name=$dataSystem.elements[+m[1]]+'伤害'
   if(m=/^SkillTypesDvup([A-Z])$/.exec(k))name=m[1]+'类技能'
   if(m=/^(De)?passiveHarmRe(\d+)$/.exec(k))name=$dataSystem.elements[+m[2]]+(m[1]?'穿透':'减伤')
   if(k.startsWith('Element Amplify '))name=$dataSystem.elements[+k.split(' ')[2]]+'增幅'
   if(name)vals.push(name+' '+v+(pct.includes(k)&&!v.endsWith('%')?'%':''))
  }
 return vals
}
function summary(a){
 const x=tw.derive(a)
 const rows=[a.name()+'    异界效果明细','套装门槛    按实际穿戴件数计算']
 for(const id of x.special)rows.push('    [套装脚本] '+tw.specialNames[id])
 for(const b of tw.blessings(a))rows.push('    [治疗附加] '+b.name+'   '+b.chance+'%')
 for(const hit of tw.hitStates(a))rows.push('    '+triggerLine(hit))
 for(const event of tw.eventsFor(a,false).concat(tw.eventsFor(a,true)))rows.push('    '+triggerLine(event))
 if(!x.thresholds.length)rows.push('    暂无套装')
 for(const v of x.thresholds)rows.push(tw.missingTier(v.id,v.min)?v.name+'    '+v.min+' 件档    缺少可用部件，无法凑齐':(v.count>=v.min?'    已达成    ':'    未达成    ')+v.name+'    '+v.count+'/'+v.min+' 件    '+showStep(v))
 for(const v of tw.starting(a))rows.push('战斗开始    '+v.name+'    '+v.chance+'%')
 rows.push('已接入的被动数值    同一技能只计一次')
 for(const id of x.passives.concat(tw.aura(a))){
  const vals=tw.passiveValues(id)
  if(!vals.length)continue
  rows.push((x.passives.includes(id)?'    ':'    [队友] ')+tw.notes[id].name+'    '+vals.slice(0,2).join(' · '))
  for(let j=2;j<vals.length;j+=3)rows.push('        '+vals.slice(j,j+3).join(' · '))
 }
 return rows
}
function skillInfo(s,a){
 const rows=[s.name+'    MP '+s.mpCost+'    TP '+s.tpCost+'    冷却 '+s.twinCD+' 回合']
 const b=tw.passBonus(a,s),v=tw.derive(a)
 const additions=tw.stateHits(a,s)+s.conditions.filter(c=>c.skill?a._twinSource.learned.includes(c.skill):v.gear.some(e=>e.weapon===c.weapon&&e.detail&&e.detail.original===c.id)).length
 rows.push('每个目标的段数    '+(s.baseHits+additions)*s.repeats+'    基础 '+s.baseHits+'    条件追加 '+additions)
 if(b.pct||b.fixed)rows.push('指定技能加成    '+b.pct+'%    固定值 '+b.fixed)
 if(s.proc){
  const p=s.proc,info=tw.chainInfo(a,s),name=k=>(tw.notes[k]||tw.mapped[k]||{}).name||('来源技能 #'+k)
  const label=p.random?'随机追击':p.mark?'命中后全体附加':'条件追击'
  rows.push(label+'    '+(info.ready?'条件已满足':'条件未满足')+'    '+Math.round(info.chance*100)+'%    每次行动至多触发一次')
  if(p.mark)rows.push('附加状态    '+p.markName)
  if(p.actor)rows.push('指定来源角色    #'+p.actor)
  if(p.requires)rows.push('需要技能    '+name(p.requires))
  if(p.needs)for(const id of p.needs){
   const ok=v.gear.some(e=>e.weapon===p.weapon&&(e.detail?e.detail.original:e.base)===id)
   rows.push((ok?'已装备    ':'未装备    ')+tw.itemName(p.weapon,id)+'    #'+id)
  }
  if(p.paths&&info.ids.length)rows.push('追加动作    '+info.ids.map(name).join(' · '))
  if(p.extra.length)rows.push('追加动作    '+p.extra.map(name).join(' · '))
  for(const [key,step,n] of p.optional||[])rows.push(name(key)+'    追加 '+name(step)+' × '+n)
  if(p.boost)rows.push(p.boost.map(name).join(' 或 ')+'    触发率提高至 '+Math.round(p.boostRate*100)+'%')
 }

 if(s.description)rows.push(...s.description.split('\n'))
 if(s.damage.type)rows.push('结算公式    '+s.damage.formula)
 if(s.twinSteal)rows.push('生命吸取    '+s.twinSteal+'%')
 for(const e of s.effects){
  if([21,22].includes(e.code))rows.push((e.code===21?'施加    ':'解除    ')+(e.dataId?$dataStates[e.dataId].name:'普通攻击状态')+'    '+Math.round(e.value1*100)+'%')
  if([11,12].includes(e.code))rows.push((e.code===11?'生命回复    ':'魔法回复    ')+Math.round(e.value1*100)+'% + '+e.value2)
  if(e.code===13)rows.push('TP 变化    '+e.value1)
 }
 rows.push('以上为已转换的基础效果，原游戏专属演出和脚本可能不同。')
 return rows
}

function growthInfo(a){
 const r=a._twinSource,level=tw.sourceLevel16(a),hero=tw.w?'大千世界':'再刷一把'
 const active=new Set(a.skills().filter(x=>x.twinSkill).map(x=>x.twinSkill)),passive=new Set(tw.passives(a))
 const lines=[a.name()+'    ·    '+hero+'职业升级技能','当地 Lv.'+a.level+'    来源换算 Lv.'+level+'    来源存档 Lv.'+r.level]
 for(const [at,id] of tw.course16(a).slice().sort((a,b)=>a[0]-b[0])){
  const name=tw.growthName16(id)
  if(!name||/^(觉醒|羁绊|技能树)/.test(name))continue
  const known=r.learned.includes(id)
  const text=active.has(id)?'主动可用':passive.has(id)?'被动已接入':known&&tw.condition17&&tw.condition17.has(id)?'已学 · 条件生效':known?'已学 · 仅原世界结算':at>level?'尚未达到':'原世界确认'
  lines.push('Lv.'+at+'    '+name+'    ·    '+text)
 }
 if(lines.length===2)lines.push('没有可显示的固定升级技能')
 lines.push('按来源等级学习。随机领悟和剧情技能由原世界判定。')
 lines.push('在这里存档，再回原世界读档。回传只提升进度。')
 return lines
}

function TwinScene(){this.initialize.apply(this,arguments)}
TwinScene.prototype=Object.create(Scene_MenuBase.prototype)
TwinScene.prototype.constructor=TwinScene
TwinScene.prototype.create=function(){
 Scene_MenuBase.prototype.create.call(this)
 const panel=new Panel(0,0)
 const detail=lines=>{panel.previous=panel.index();panel.detail=lines;panel.refresh();panel.select(0);panel.setTopRow(0);panel.activate()}
 panel.setHandler('visitor',()=>panel.openVisitor(panel.currentExt().id))
 panel.setHandler('membership',()=>{
  const a=guests()[panel.page||0]
  const ok=tw.joined(a)?tw.removeGuest(a):tw.enlist(a)
  if(!ok)SoundManager.playBuzzer()
  panel.overview()
 })
 panel.select(2)
 panel.setHandler('rotate20',()=>{
  if(!tw.rotate20(guests()[panel.page||0]))SoundManager.playBuzzer()
  panel.refresh();panel.selectSymbol('rotate20');panel.activate()
 })
 panel.setHandler('gearLimits',()=>detail(tw.gearLimits()))
 panel.setHandler('growth',()=>detail(growthInfo(guests()[panel.page||0])))
 panel.setHandler('summary',()=>detail(summary(guests()[panel.page||0])))
 panel.setHandler('skill',()=>detail(skillInfo($dataSkills[panel.currentExt()],guests()[panel.page||0])))
 panel.setHandler('next',()=>panel.flip(1))
 panel.setHandler('back',()=>panel.hideDetail());panel.setHandler('cancel',()=>panel.detail?panel.hideDetail():panel.view?panel.overview():this.popScene())
 panel.setHandler('gear',()=>{
  const a=guests()[panel.page||0]
  toggle(a,panel.currentExt());panel.refresh();panel.activate()
 })
 this.addWindow(panel);this.panel=panel
}
tw.panel=TwinScene
document.addEventListener('keydown',e=>{
 if(e.keyCode!==117||e.repeat)return
 const scene=SceneManager._scene
 if(scene instanceof Scene_Map&&scene.isActive()&&!SceneManager.isSceneChanging()&&$gamePlayer.canMove()&&!$gameMap.isEventRunning()){
  e.preventDefault();SceneManager.push(TwinScene)
 }
})
})(Journey)
