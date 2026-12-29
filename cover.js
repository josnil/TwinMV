(function(J){
J.cover=function(strength,save,go){
 document.title='双世界  ·  TwinMV'
 const layer=document.createElement('main')
 layer.id='twin'
 layer.innerHTML='<style>'+
 '#twin{position:fixed;inset:0;z-index:2147483646;background:#0a0c12;color:#fff5dc;display:flex;font-family:"Microsoft YaHei",sans-serif;user-select:none;cursor:default}'+
 '#twin section{width:50%;position:relative;overflow:hidden;background:#121522}'+
 '#twin section+section{border-left:1px solid #ffdf9e99}'+
 '#twin .art{position:absolute;inset:0;background:center / cover no-repeat;transition:transform 1.2s ease}'+
 '#twin section:hover .art{transform:scale(1.035)}'+
 '#twin section:after{content:"";position:absolute;inset:0;background:linear-gradient(#06091788,transparent 32%,#080b1644 54%,#090e1de8 81%,#090e1d);pointer-events:none}'+
 '#twin header,#twin aside,#twin button,#twin footer{position:absolute;z-index:2}'+
 '#twin header{top:0;left:50%;transform:translateX(-50%);letter-spacing:5px;font:bold 20px SimSun;padding:15px 38px;background:#101523ee;border:1px solid #d9b67988;border-top:0;border-radius:0 0 40px 40px}'+
 '#twin button{font-family:inherit;cursor:pointer;border:1px solid #ffe3a7;color:#ffeac2;background:#121724dd}'+
 '#twin .world{bottom:22%;left:50%;transform:translateX(-50%);font:bold 27px SimSun;letter-spacing:4px;padding:16px 0;width:48%;border-radius:6px;color:#422709;background:linear-gradient(#ffe3a0,#e9a64d);box-shadow:0 5px 23px #0008}'+
 '#twin button:hover,#twin button:focus-visible{filter:brightness(1.17);box-shadow:0 0 24px #e7a45088}'+
 '#twin aside,#twin footer{width:72%;bottom:5%;height:12%;left:14%;text-align:center;font-size:15px;line-height:1.7;color:#e8d2ac}'+
 '#twin footer{display:grid;align-content:center;letter-spacing:2px}'+
 '#twin input{width:100%;accent-color:#ffcd78;cursor:pointer;margin:7px 0}'+
 '#twin #music{top:22px;right:24px;border-radius:20px;padding:7px 16px;font-size:14px}'+
 '#twin small{font-size:13px;color:#c1c7d4}'+
 '</style><header>双世界</header>'+
 '<section><div class="art"></div><button class="world">大千世界</button><aside><label for="power">现代化强度　<b></b></label><input id="power" type="range" min="0.5" max="5" step="0.5"><small></small></aside></section>'+
 '<section><div class="art"></div><button class="world">再刷一把</button><footer>独立存档　·　双向穿越<br><small>地图按 F6 管理异界旅伴</small></footer></section><button id="music">♫　音乐开</button>'
 document.body.appendChild(layer)
 const arts=layer.querySelectorAll('.art'),slider=layer.querySelector('input')
 const left=require('path').join(J.base,'../0/www/img/titles1/login.png')
 arts[0].style.backgroundImage='url(data:image/png;base64,'+require('fs').readFileSync(left).toString('base64')+')'
 arts[0].style.backgroundPosition='left center'
 const img=ImageManager.loadTitle1($dataSystem.title1Name)
 img.addLoadListener(()=>{arts[1].style.backgroundImage='url('+img.canvas.toDataURL()+')'})
 for(const key of ['keydown','keyup','mousedown','mouseup','touchstart','touchend','wheel'])layer.addEventListener(key,e=>e.stopPropagation())
 slider.value=strength
 function refresh(){
  const n=+slider.value
  layer.querySelector('b').textContent='× '+n.toFixed(1)
  layer.querySelector('small').textContent='掉率与经验　初期 '+2*n+' 倍　/　小明 30 级 '+8*n+' 倍'
 }
 slider.oninput=refresh;refresh()
 slider.onchange=()=>save(+slider.value)
 const music=layer.querySelector('#music')
 let on=true
 function play(){AudioManager.playBgm($dataSystem.titleBgm)}
 play()
 music.onclick=()=>{on=!on;if(on)play();else AudioManager.stopBgm();music.textContent=on?'♫　音乐开':'♫　音乐关'}
 let leaving=false
 layer.querySelectorAll('.world').forEach((button,i)=>button.onclick=()=>{
  if(leaving)return
  try{leaving=true;save(+slider.value);go(i)}
  catch(e){leaving=false;J.error(e);alert('启动失败 '+e.message)}
 })
}
})(Journey)
