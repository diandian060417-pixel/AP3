import * as M from './math.js';
import * as G from './geometry.js';
import * as S from './shaders.js';
import {config,objects,light,model,hexRGB} from './scene.js';

export class Renderer {
  constructor(canvas) {
    this.canvas=canvas;
    this.gl=canvas.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true});
    if(!this.gl)throw Error('需要 WebGL 2.0，请使用新版 Chrome 或 Edge 并开启硬件加速');
    this.program=this.compile(S.vertex,S.fragment);
    this.depthProgram=this.compile(S.depthVertex,S.depthFragment);
    this.idProgram=this.compile(S.idVertex,S.idFragment);
    this.meshes={box:this.mesh(G.box()),sphere:this.mesh(G.sphere()),torus:this.mesh(G.torus())};
    this.textures={};this.selected=5;
    this.gl.enable(this.gl.DEPTH_TEST);
    this.createShadow();
  }
  compile(vs,fs) {
    const gl=this.gl,p=gl.createProgram();
    for(const [type,source]of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);
    }
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    return {p,locations:new Map()};
  }
  use(program,values) {
    const gl=this.gl;gl.useProgram(program.p);
    for(const [key,value]of Object.entries(values)){
      if(!program.locations.has(key))program.locations.set(key,gl.getUniformLocation(program.p,key));
      const loc=program.locations.get(key);if(loc===null)continue;
      if(typeof value==='number')gl.uniform1f(loc,value);
      else if(value.length===16)gl.uniformMatrix4fv(loc,false,value);
      else if(value.length===4)gl.uniform4fv(loc,value);
      else gl.uniform3fv(loc,value);
    }
  }
  mesh(data) {
    const gl=this.gl,vao=gl.createVertexArray();gl.bindVertexArray(vao);
    for(const [loc,key,size]of [[0,'p',3],[1,'n',3],[2,'uv',2]]){
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data[key]),gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,0,0);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(data.idx),gl.STATIC_DRAW);
    return {vao,count:data.idx.length};
  }
  async load() {
    const gl=this.gl;
    for(const name of ['stone','wood','relief','normal','art']){
      const image=new Image();image.src=`assets/${name}.png`;await image.decode();
      const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      this.textures[name]=t;
    }
    this.textures.white=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.textures.white);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    this.cubemap=gl.createTexture();gl.bindTexture(gl.TEXTURE_CUBE_MAP,this.cubemap);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    for(let face=0;face<6;face++){
      const image=new Image();image.src=`assets/env-${face}.png`;await image.decode();
      gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+face,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    }
    gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_CUBE_MAP,k,gl.CLAMP_TO_EDGE);
  }
  createShadow() {
    this.shadowKey=null;
    const gl=this.gl;if(this.shadow){gl.deleteTexture(this.shadow);gl.deleteFramebuffer(this.shadowFBO);}
    this.shadow=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.shadow);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,config.shadowSize,config.shadowSize,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    this.shadowFBO=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.shadowFBO);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.shadow,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('阴影帧缓冲不完整');
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  drawMesh(o){const gl=this.gl,m=this.meshes[o.mesh];gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0);}
  resize(){
    const gl=this.gl,dpr=Math.min(devicePixelRatio,1.5),w=Math.round(innerWidth*dpr),h=Math.round(innerHeight*dpr);
    if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;this.createPick(w,h);}
    gl.viewport(0,0,w,h);
  }
  createPick(w,h){
    const gl=this.gl;if(this.pickFBO){gl.deleteFramebuffer(this.pickFBO);gl.deleteTexture(this.pickColor);gl.deleteRenderbuffer(this.pickDepth);}
    this.pickFBO=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.pickFBO);
    this.pickColor=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.pickColor);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.pickColor,0);
    this.pickDepth=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,this.pickDepth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,this.pickDepth);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('拾取帧缓冲不完整');
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  lightMatrix(){
    // Textbook MV.js: orthographic light camera, flattened for WebGL upload.
    return flatten(mult(ortho(-config.extent,config.extent,-config.extent,config.extent,config.near,config.far),
      lookAt(vec3(...light.position),vec3(0,0,0),vec3(0,1,0))));
  }
  shadowPass(){
    const gl=this.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,this.shadowFBO);gl.viewport(0,0,config.shadowSize,config.shadowSize);gl.clear(gl.DEPTH_BUFFER_BIT);
    for(const o of objects)if(o.casts){this.use(this.depthProgram,{uLightVP:this.lightVP,uModel:model(o)});this.drawMesh(o);}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  texture(texture,slot,name,target=this.gl.TEXTURE_2D){
    const gl=this.gl;gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(target,texture);gl.uniform1i(gl.getUniformLocation(this.program.p,name),slot);
  }
  drawObject(o,camera,projection,variant){
    const gl=this.gl;
    this.use(this.program,{uModel:model(o),uView:camera.view,uProjection:projection,uLightVP:this.lightVP,
      uEye:camera.eye,uColor:hexRGB(o.color),uDirection:light.position,uPointPosition:light.point,uPointColor:[.62,.82,1.],
      uAmbient:config.ambient,uSpecular:o.specular,uShininess:o.shininess,uReflect:o.reflect,uAlpha:o.alpha,
      uTextureMix:o.textureMix,uUVScale:o.uvScale,uAmbientOn:+config.ambientOn,uDiffuseOn:+config.diffuseOn,uSpecularOn:+config.specularOn,
      uNormalOn:+(config.normal&&o.normalMap),uNormalStrength:config.normalStrength,uShadowOn:+config.shadows,
      uDirectionalPower:config.directional,uPointPower:config.point,uBias:config.bias,uModelType:variant,uEmission:o.emission||0});
    this.texture(this.textures[o.texture],0,'uTexture');this.texture(this.textures.normal,1,'uNormal');
    this.texture(this.shadow,2,'uShadow');this.texture(this.cubemap,3,'uEnvironment',gl.TEXTURE_CUBE_MAP);
    this.drawMesh(o);
  }
  render(camera){
    this.resize();this.camera=camera;const gl=this.gl;this.lightVP=this.lightMatrix();
    gl.disable(gl.BLEND);gl.depthMask(true);
    const key=JSON.stringify([config.shadowSize,config.extent,config.near,config.far,light.position]);
    if(key!==this.shadowKey){this.shadowPass();this.shadowKey=key;}
    gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clearColor(.045,.058,.065,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const views=config.compare?2:1;
    for(let i=0;i<views;i++){
      const width=Math.floor(this.canvas.width/views);gl.viewport(i*width,0,width,this.canvas.height);
      const projection=M.perspective(M.rad(46),width/this.canvas.height,.1,80);
      const selected=objects.find(o=>o.id===this.selected);
      const opaque=objects.filter(o=>o.alpha>=.999),transparent=objects.filter(o=>o.alpha<.999).sort((a,b)=>Math.hypot(...M.sub(b.position,camera.eye))-Math.hypot(...M.sub(a.position,camera.eye)));
      for(const o of opaque)this.drawObject(o,camera,projection,config.compare?i:+config.blinn);
      if(selected&&selected.id>3){
        gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);gl.depthMask(false);
        this.use(this.idProgram,{uView:camera.view,uProjection:projection,uModel:model(selected,1.035),uId:[.96,.71,.35,1]});this.drawMesh(selected);
        gl.depthMask(true);gl.disable(gl.CULL_FACE);
      }
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
      for(const o of transparent)this.drawObject(o,camera,projection,config.compare?i:+config.blinn);
      gl.depthMask(true);gl.disable(gl.BLEND);
    }
  }
  pick(x,y){
    const gl=this.gl,c=this.camera,views=config.compare?2:1,w=Math.floor(this.canvas.width/views);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.pickFBO);gl.viewport(0,0,w,this.canvas.height);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.BLEND);gl.disable(gl.DITHER);
    const projection=M.perspective(M.rad(46),w/this.canvas.height,.1,80);
    for(const o of objects){this.use(this.idProgram,{uModel:model(o),uView:c.view,uProjection:projection,uId:[o.id/255,0,0,1]});this.drawMesh(o);}
    const pixel=new Uint8Array(4),ratio=this.canvas.width/innerWidth;
    gl.readPixels(Math.min(w-1,Math.floor(x*ratio)%w),Math.min(this.canvas.height-1,Math.floor((innerHeight-y)*ratio)),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    gl.enable(gl.DITHER);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return pixel[0];
  }
}
