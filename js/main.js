import * as M from './math.js';
import {Renderer} from './renderer.js';
import {config,objects,light} from './scene.js';
const $=id=>document.getElementById(id),canvas=$('scene');
let renderer,ready=false,angle=.62,elevation=.43,distance=18.5,target=[0,1.8,-.4],drag=null,last=performance.now(),lightTime=0;
const camera={eye:[0,0,0],view:M.I()};
const initialConfig={...config},initialMaterials=objects.map(o=>({...o}));

function syncMaterial(){
  const o=objects.find(o=>o.id===renderer.selected);
  $('object-select').value=o.id;$('selected-id').textContent=`OBJECT ${String(o.id).padStart(2,'0')}`;
  $('color').value=o.color;
  for(const key of ['specular','shininess','reflect','alpha']){$(key).value=o[key];$(key+'-out').textContent=key==='shininess'?o[key]:o[key].toFixed(2);}
  $('status').textContent=`已选中 · ${o.name}`;
}
function select(id){if(!objects.some(o=>o.id===id))return;renderer.selected=id;syncMaterial();setTab('material');}
function setTab(tab){document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));document.querySelectorAll('[data-pane]').forEach(p=>p.hidden=p.dataset.pane!==tab);}
function setView(view){
  document.querySelectorAll('footer nav button').forEach(b=>b.classList.toggle('active',b.id==='view-'+view));
  if(view==='all'){target=[0,1.8,-.4];distance=18.5;angle=.62;elevation=.43;}
  if(view==='metal'){target=[0,1.9,-1.1];distance=7.2;angle=.2;elevation=.2;select(7);setTab('material');}
  if(view==='relief'){target=[-3.7,2.5,-5];distance=4.2;angle=0;elevation=.02;select(12);setTab('material');}
  if(view==='glass'){target=[-.2,.8,2.5];distance=5.8;angle=.6;elevation=.25;select(11);setTab('material');}
}
function preset(name){
  for(const key of ['ambient','diffuse','specular']){config[key+'On']=name==='all'||name===key;$(key+'On').checked=config[key+'On'];}
}
function reset(){
  Object.assign(config,initialConfig);objects.forEach((o,i)=>Object.assign(o,initialMaterials[i]));light.point=[3.5,4,2];lightTime=0;
  for(const key of Object.keys(config)){const input=$(key);if(!input)continue;if(input.type==='checkbox')input.checked=config[key];else input.value=config[key];if($(key+'-out'))$(key+'-out').textContent=config[key].toFixed(key==='bias'?4:2);}
  document.body.classList.remove('compare');$('compare-labels').hidden=true;renderer.createShadow();select(5);setView('all');
}
for(const o of objects){const option=document.createElement('option');option.value=o.id;option.textContent=o.name;$('object-select').append(option);}
$('object-select').onchange=e=>select(+e.target.value);
$('color').oninput=e=>objects.find(o=>o.id===renderer.selected).color=e.target.value;
for(const key of ['specular','shininess','reflect','alpha'])$(key).oninput=e=>{const o=objects.find(o=>o.id===renderer.selected);o[key]=+e.target.value;$(key+'-out').textContent=key==='shininess'?o[key]:o[key].toFixed(2);};
for(const key of Object.keys(config))if($(key)){
  const el=$(key);
  const event=el.type==='range'?'input':'change';
  el.addEventListener(event,()=>{
    config[key]=el.type==='checkbox'?el.checked:+el.value;
    if($(key+'-out'))$(key+'-out').textContent=config[key].toFixed(key==='bias'?4:2);
    if(key==='shadowSize')renderer.createShadow();
    if(key==='compare'){document.body.classList.toggle('compare',config.compare);$('compare-labels').hidden=!config.compare;}
  });
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>preset(b.dataset.preset));
for(const view of ['all','metal','relief','glass'])$('view-'+view).onclick=()=>setView(view);
$('normal-focus').onclick=()=>setView('relief');$('reset').onclick=reset;
$('home').onclick=e=>{e.preventDefault();setView('all');};
$('collapse').onclick=()=>{$('panel').classList.toggle('collapsed');$('collapse').textContent=$('panel').classList.contains('collapsed')?'+':'−';};
if(innerWidth<800){$('panel').classList.add('collapsed');$('collapse').textContent='+';}
$('guide').onclick=()=>$('help').showModal();$('close-help').onclick=()=>$('help').close();
window.addEventListener('keydown',e=>{
  if($('help').open||e.target.matches('input,select'))return;
  if(e.key.toLowerCase()==='r')reset();
  if(e.code==='Space'&&!e.target.matches('button')){e.preventDefault();config.animate=!config.animate;$('animate').checked=config.animate;}
});
canvas.onpointerdown=e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId);};
canvas.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>4)drag.moved=true;if(drag.moved){angle-=dx*.006;elevation=Math.max(.04,Math.min(1.25,elevation+dy*.006));}drag.x=e.clientX;drag.y=e.clientY;};
canvas.onpointerup=e=>{if(drag&&!drag.moved&&ready)select(renderer.pick(e.clientX,e.clientY));drag=null;};canvas.onpointercancel=()=>drag=null;
canvas.addEventListener('wheel',e=>{e.preventDefault();distance=Math.max(3,Math.min(30,distance*Math.exp(e.deltaY*.001)));},{passive:false});
let frames=0,elapsed=0;
function frame(now){
  const dt=Math.min((now-last)/1000,.1);last=now;
  if(config.animate){lightTime+=dt;light.point=[3.5*Math.cos(lightTime*.5),3.5,3.5*Math.sin(lightTime*.5)];}
  camera.eye=M.add(target,[Math.sin(angle)*Math.cos(elevation)*distance,Math.sin(elevation)*distance,Math.cos(angle)*Math.cos(elevation)*distance]);camera.view=M.lookAt(camera.eye,target);
  renderer.render(camera);frames++;elapsed+=dt;if(elapsed>1){$('fps').textContent=`${Math.round(frames/elapsed)} FPS`;frames=0;elapsed=0;}
  requestAnimationFrame(frame);
}
window.atelier={config,objects,camera,select,setView,setTab,preset,reset,get ready(){return ready;},get renderer(){return renderer;}};
try{renderer=new Renderer(canvas);await renderer.load();ready=true;syncMaterial();$('loading').remove();requestAnimationFrame(frame);}catch(error){console.error(error);$('loading').textContent=error.message;}
