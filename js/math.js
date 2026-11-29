// Column-major 4×4 matrices; multiplication A*B applies B first.
export const I=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
export const rad=d=>d*Math.PI/180;
export function mul(a,b){const c=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];return c;}
export function translation(x,y,z){const m=I();m[12]=x;m[13]=y;m[14]=z;return m;}
export function scale(x,y=x,z=x){const m=I();m[0]=x;m[5]=y;m[10]=z;return m;}
export function ry(a){let m=I(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m;}
export function rz(a){let m=I(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m;}
export const add=(a,b)=>a.map((v,i)=>v+b[i]);
export const sub=(a,b)=>a.map((v,i)=>v-b[i]);
export const times=(a,s)=>a.map(v=>v*s);
export const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const norm=a=>times(a,1/(Math.hypot(...a)||1));
export const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export function lookAt(eye,target,up=[0,1,0]){const z=norm(sub(eye,target)),x=norm(cross(up,z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);}
export function perspective(fov,aspect,near=.05,far=2000){const f=1/Math.tan(fov/2),m=new Float32Array(16);m[0]=f/aspect;m[5]=f;m[10]=(far+near)/(near-far);m[11]=-1;m[14]=2*far*near/(near-far);return m;}
export function ortho(size,aspect,near=.05,far=2000){const m=I();m[0]=1/(size*aspect);m[5]=1/size;m[10]=-2/(far-near);m[14]=-(far+near)/(far-near);return m;}
export function transform(m,p){return [0,1,2,3].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i]*(p[3]??1));}
export function axisRotation(axis,angle){const [x,y,z]=norm(axis),c=Math.cos(angle),s=Math.sin(angle),t=1-c;return new Float32Array([t*x*x+c,t*x*y+s*z,t*x*z-s*y,0,t*x*y-s*z,t*y*y+c,t*y*z+s*x,0,t*x*z+s*y,t*y*z-s*x,t*z*z+c,0,0,0,0,1]);}
// Shoemake virtual trackball: project pointer to a sphere, cross product is rotation axis.
export function trackballPoint(x,y,w,h){const size=Math.min(w,h);let p=[(2*x-w)/size,(h-2*y)/size,0];const d=p[0]*p[0]+p[1]*p[1];p[2]=d<.5?Math.sqrt(1-d):.5/Math.sqrt(d);return norm(p);}
