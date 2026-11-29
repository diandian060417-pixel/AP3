import * as M from './math.js';
export const config={ambient:.24,directional:1.35,point:3.0,ambientOn:true,diffuseOn:true,specularOn:true,shadows:true,normal:true,normalStrength:1,compare:false,blinn:false,shadowSize:2048,extent:10,near:1,far:32,bias:.002,animate:false};
export const light={position:[-4.5,8,5],point:[3.5,4,2]};
function object(name,mesh,position,size,color,material={}) {
  return {name,mesh,position,size,color,specular:.35,shininess:48,reflect:0,alpha:1,texture:'white',textureMix:0,uvScale:1,normalMap:false,casts:true,...material};
}
export const objects=[
  object('石材地面','box',[0,-.16,0],[7,.16,6],'#c6b9a5',{texture:'stone',textureMix:1,uvScale:5,specular:.18,shininess:70,casts:false}),
  object('展厅背景墙','box',[0,2.7,-5.3],[7,2.7,.16],'#b8b4a9',{specular:.03,casts:false}),
  object('左侧墙面','box',[-7,2.7,-.2],[.15,2.7,5.1],'#526568',{specular:.06,casts:false}),
  object('铜球展台','box',[-3.3,.65,.5],[1.05,.65,1.05],'#42494a',{specular:.15}),
  object('铜质球体','sphere',[-3.3,2.3,.5],[1,1,1],'#c48246',{specular:.95,shininess:90,reflect:.16}),
  object('镜面展台','box',[0,.4,-1.1],[1.1,.4,1.1],'#797d76',{specular:.14}),
  object('镜面金属球','sphere',[0,1.9,-1.1],[1.1,1.1,1.1],'#bcc5c9',{specular:.9,shininess:140,reflect:.94}),
  object('环形雕塑展台','box',[3.3,.58,-1.1],[1.15,.58,.85],'#484e4e',{specular:.12}),
  object('釉面环形雕塑','torus',[3.3,2.5,-1.1],[1,1,1],'#75a4a1',{specular:.9,shininess:100,reflect:.15}),
  object('木纹展示方块','box',[2.6,.7,2.5],[.7,.7,.7],'#f0d3ae',{texture:'wood',textureMix:1,specular:.3,shininess:35}),
  object('透明玻璃球','sphere',[-.2,.8,2.5],[.78,.78,.78],'#82b9c5',{specular:1,shininess:160,reflect:.6,alpha:.35,casts:false}),
  object('凹凸纹理样板','box',[-3.7,2.5,-5.04],[1.35,1.35,.07],'#dfd0b7',{texture:'relief',textureMix:1,normalMap:true,specular:.6,shininess:48}),
  object('抽象装饰画','box',[.1,3.95,-5.02],[1.45,.85,.07],'#ffffff',{texture:'art',textureMix:1,specular:.03}),
  object('天花灯带','box',[1,5.15,-3.7],[4,.035,.07],'#ffd89f',{emission:2.5,casts:false}),
];
objects.forEach((o,i)=>o.id=i+1);
export function model(o,extra=1){return M.mul(M.translation(...o.position),M.mul(M.ry(o.rotation||0),M.scale(...o.size.map(v=>v*extra))));}
export function hexRGB(hex){return hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255);}
