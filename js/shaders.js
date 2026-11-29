export const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUV;
uniform mat4 uModel,uView,uProjection,uLightVP;
out vec3 worldPosition,worldNormal;
out vec2 uv;
out vec4 lightPosition;
void main(){
  vec4 world=uModel*vec4(aPosition,1.);
  worldPosition=world.xyz;
  worldNormal=transpose(inverse(mat3(uModel)))*aNormal;
  uv=aUV;lightPosition=uLightVP*world;
  gl_Position=uProjection*uView*world;
}`;
export const fragment=`#version 300 es
precision highp float;
in vec3 worldPosition,worldNormal;
in vec2 uv;
in vec4 lightPosition;
out vec4 outColor;
uniform vec3 uEye,uColor,uDirection,uPointPosition,uPointColor;
uniform float uAmbient,uSpecular,uShininess,uReflect,uAlpha,uTextureMix,uUVScale;
uniform float uAmbientOn,uDiffuseOn,uSpecularOn,uNormalOn,uShadowOn;
uniform float uDirectionalPower,uPointPower,uBias,uModelType,uNormalStrength,uEmission;
uniform sampler2D uTexture,uNormal,uShadow;
uniform samplerCube uEnvironment;
vec3 mappedNormal(){
  vec3 N=normalize(worldNormal);
  if(uNormalOn<.5)return N;
  // Cotangent frame reconstructed from position and UV derivatives (no engine).
  vec3 dp1=dFdx(worldPosition),dp2=dFdy(worldPosition);
  vec2 duv1=dFdx(uv),duv2=dFdy(uv);
  vec3 T=dp1*duv2.y-dp2*duv1.y;
  T=normalize(T-N*dot(N,T));
  float handedness=sign(duv1.x*duv2.y-duv1.y*duv2.x);
  vec3 B=normalize(cross(N,T))*handedness;
  vec3 map=texture(uNormal,uv*uUVScale).xyz*2.-1.;
  map.xy*=uNormalStrength;
  return normalize(mat3(T,B,N)*map);
}
float visibility(vec3 N,vec3 L){
  if(uShadowOn<.5)return 1.;
  vec3 q=lightPosition.xyz/lightPosition.w*.5+.5;
  if(q.z>1.||q.z<0.||any(lessThan(q.xy,vec2(0.)))||any(greaterThan(q.xy,vec2(1.))))return 1.;
  float bias=max(uBias*(1.-dot(N,L)),uBias*.25),sum=0.;
  vec2 texel=1./vec2(textureSize(uShadow,0));
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    float depth=texture(uShadow,q.xy+vec2(x,y)*texel).r;
    sum+=q.z-bias<=depth?1.:0.;
  }
  return sum/9.;
}
vec3 illuminate(vec3 N,vec3 V,vec3 L,vec3 radiance,vec3 albedo,float shadow){
  float diffuse=max(dot(N,L),0.);
  float spec=0.;
  if(diffuse>0.) {
    if(uModelType<.5)spec=pow(max(dot(reflect(-L,N),V),0.),uShininess);
    else spec=pow(max(dot(N,normalize(L+V)),0.),uShininess*4.);
  }
  return (uDiffuseOn*albedo*diffuse+uSpecularOn*uSpecular*spec)*radiance*shadow;
}
void main(){
  vec3 N=mappedNormal(),V=normalize(uEye-worldPosition);
  vec3 bitmap=pow(texture(uTexture,uv*uUVScale).rgb,vec3(2.2));
  vec3 albedo=pow(uColor,vec3(2.2))*mix(vec3(1.),bitmap,uTextureMix);
  vec3 L=normalize(uDirection);
  vec3 color=uAmbientOn*uAmbient*albedo;
  color+=illuminate(N,V,L,vec3(1.,.91,.76)*uDirectionalPower,albedo,visibility(N,L));
  vec3 delta=uPointPosition-worldPosition;float d=length(delta);
  color+=illuminate(N,V,normalize(delta),uPointColor*uPointPower/(1.+.09*d+.032*d*d),albedo,1.);
  vec3 env=pow(texture(uEnvironment,reflect(-V,N)).rgb,vec3(2.2));
  float fresnel=.3+.7*pow(1.-max(dot(N,V),0.),5.);
  color=mix(color,color*(1.-uReflect*.6)+env*uReflect*(.7+fresnel*.5),uSpecularOn);
  color+=albedo*uEmission;
  color=pow(vec3(1.)-exp(-color*1.15),vec3(1./2.2));
  outColor=vec4(color,uAlpha);
}`;
export const depthVertex=`#version 300 es
layout(location=0) in vec3 aPosition;
uniform mat4 uModel,uLightVP;
void main(){gl_Position=uLightVP*uModel*vec4(aPosition,1.);}`;
export const depthFragment=`#version 300 es
precision highp float;void main(){}`;
export const idVertex=`#version 300 es
layout(location=0) in vec3 aPosition;
uniform mat4 uModel,uView,uProjection;
void main(){gl_Position=uProjection*uView*uModel*vec4(aPosition,1.);}`;
export const idFragment=`#version 300 es
precision highp float;uniform vec4 uId;out vec4 outColor;void main(){outColor=uId;}`;
