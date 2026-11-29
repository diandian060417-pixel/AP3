export function sphere(lon=64,lat=40) {
  const p=[],n=[],uv=[],idx=[];
  for(let j=0;j<=lat;j++) for(let i=0;i<=lon;i++) {
    const u=i/lon,v=j/lat,a=u*Math.PI*2,b=v*Math.PI;
    const point=[Math.cos(a)*Math.sin(b),Math.cos(b),Math.sin(a)*Math.sin(b)];
    p.push(...point);n.push(...point);uv.push(u,1-v);
  }
  for(let j=0;j<lat;j++)for(let i=0;i<lon;i++) {
    const a=j*(lon+1)+i,b=a+lon+1;idx.push(a,a+1,b,a+1,b+1,b);
  }
  return {p,n,uv,idx};
}
export function box() {
  const p=[],n=[],uv=[],idx=[];
  const faces=[[[1,0,0],[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]],
    [[-1,0,0],[-1,-1,1],[-1,1,1],[-1,1,-1],[-1,-1,-1]],
    [[0,1,0],[-1,1,-1],[-1,1,1],[1,1,1],[1,1,-1]],
    [[0,-1,0],[-1,-1,1],[-1,-1,-1],[1,-1,-1],[1,-1,1]],
    [[0,0,1],[1,-1,1],[1,1,1],[-1,1,1],[-1,-1,1]],
    [[0,0,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1],[1,-1,-1]]];
  for(const face of faces) {
    const offset=p.length/3;for(let i=1;i<5;i++){p.push(...face[i]);n.push(...face[0]);}
    uv.push(0,0,0,1,1,1,1,0);idx.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
  }
  return {p,n,uv,idx};
}
export function torus() {
  const p=[],n=[],uv=[],idx=[],N=96,K=32;
  for(let j=0;j<=K;j++)for(let i=0;i<=N;i++) {
    const a=i/N*Math.PI*2,b=j/K*Math.PI*2,r=1+.33*Math.cos(b);
    p.push(r*Math.cos(a),r*Math.sin(a),.33*Math.sin(b));
    n.push(Math.cos(b)*Math.cos(a),Math.cos(b)*Math.sin(a),Math.sin(b));uv.push(i/N,j/K);
  }
  for(let j=0;j<K;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+N+1;idx.push(a,a+1,b,a+1,b+1,b);}
  return {p,n,uv,idx};
}
