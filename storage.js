(function(J){
const fs=require('fs'),path=require('path'),world=+J.id,labels=['大千世界','再刷一把']
const storeDir=(J.test?path.join(J.base,process.env.PATH16?'path16':'qa'):path.join(J.base,'../..','User',J.id))+path.sep
const manager=window.SaveManager||window.StorageManager
 manager.localFileDirectoryPath=function(){return storeDir}

 // Published PlayAgain may have zlib inside its ordinary MV LZString envelope.
 if(world===1){
  const baseRead=manager.loadFromLocalFile
  const cache=new Map()
  manager.loadFromLocalFile=function(slot){
   const f=this.localFilePath(slot)
   if(!fs.existsSync(f))return baseRead.apply(this,arguments)
   const st=fs.statSync(f),sig=st.size+'|'+st.mtimeMs,hit=cache.get(f)
   if(hit&&hit.sig===sig)return hit.text
   let text=baseRead.apply(this,arguments)
   if(typeof text==='string'&&text.length&&!/^\s*[\[{"]/.test(text)){
    const expanded=require('zlib').inflateSync(Buffer.from(text,'base64'),{maxOutputLength:67108864}).toString('utf8')
    if(!/^\s*[\[{]/.test(expanded))throw Error('旧档内容不完整')
    text=expanded
   }
   if(slot<=0||text.length<16000000)cache.set(f,{sig,text})
   return text
  }
 }
 const loadIndex=DataManager.loadGlobalInfo
 DataManager.loadGlobalInfo=function(){
  const list=loadIndex.apply(this,arguments)||[]
  for(let i=1;i<=this.maxSavefiles();i++){
   if(list[i])continue
   const f=manager.localFilePath(i)
   if(fs.existsSync(f)&&fs.statSync(f).size>0){
    list[i]={title:($dataSystem&&$dataSystem.gameTitle)||labels[world],globalId:this._globalId,characters:[],faces:[],playtime:'Steam '+i,timestamp:Math.floor(fs.statSync(f).mtimeMs)}
   }
  }
  return list
 }

})(Journey)
