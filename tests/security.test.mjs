import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
for(const path of ['index.html','app.js']){
 const src=read(path);
 const part=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)+1));
 test(path+' rejects external images and malformed shared scenes',()=>{
  const ctx={};vm.createContext(ctx);
  vm.runInContext(part('function validateSharedScene','function openData'),ctx);
  const scene={imageDataUrl:'data:image/jpeg;base64,YQ==',overlays:[{kind:'text',value:'hello',x:.5,y:.5,size:30}]};
  assert.equal(ctx.validateSharedScene(scene),scene);
  for(const url of ['https://example.test/track.png','//example.test/image','data:image/svg+xml;base64,YQ==','javascript:alert(1)'])assert.throws(()=>ctx.validateSharedScene({...scene,imageDataUrl:url}));
  assert.throws(()=>ctx.validateSharedScene({...scene,overlays:[{kind:'text',value:'x',x:Infinity,y:0,size:20}]}));
 });
 test(path+' releases late camera permissions',async()=>{
  let resolve,stopped=0;
  const ctx={state:{stream:null,mode:'capture'},els:{video:{srcObject:null,play:async()=>{}}},navigator:{mediaDevices:{getUserMedia:()=>new Promise(r=>resolve=r)}},document:{hidden:false},setMessage(){},renderPreview(){}};
  vm.createContext(ctx);vm.runInContext(part('let cameraEpoch=0','function openCamera'),ctx);
  const p=ctx.startVideoCamera();ctx.stopVideoCamera();resolve({getTracks:()=>[{stop(){stopped++}}]});await p;
  assert.equal(stopped,1);assert.equal(ctx.state.stream,null);assert.equal(ctx.els.video.srcObject,null);
  assert.match(src,/window.addEventListener\('pagehide',stopVideoCamera\)/);
 });
}
test('worker excludes nonpublic requests and limits deletion to its cache',()=>{
 const scope='https://example.test/hokago/',handlers={};
 const ctx={self:{registration:{scope},addEventListener:(n,f)=>handlers[n]=f},URL,Set};
 vm.runInNewContext(read('sw.js'),ctx);
 for(const [path,mode,auth] of [['private','navigate',false],['private','cors',false],['icon-192.png','cors',true],['icon-192.png?x=1','cors',false]]){
  let hit=false;handlers.fetch({request:{url:new URL(path,scope).href,method:'GET',mode,headers:new Headers(auth?{Authorization:'test'}:{})},respondWith:()=>hit=true});assert.equal(hit,false);
 }
 assert.match(read('sw.js'),/key.startsWith\('hokago-camera-'\)/);
});
