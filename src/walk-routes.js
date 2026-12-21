import * as THREE from 'three';
import { entrance,lowerCourt,westTrail,eastTrail,teaTrail,lakeside,zigzag,westGallery,
  courtPoint,stairX,stairHead,stairFoot,shoreWalk,routeHeight,mix,fade } from './estate-layout.js';

// Reference the same stones, plank centres and stair elevations as the geometry.
export const gardenTrail=[[-1.04,-1.41],[-0.50,-1.84],[-0.18,-2.46],[0.015,-3.14],
  [0.04,-3.79],[0.02,-4.39],[0.065,-5.06],[0.24,-5.6],[0.38,-6.08]];
const upper=[[-2.11,10.76],[-2.2,9.6],[-2.21,9.09],[-1.79,4.91],
  [-2.07,3.2],[-1.76,1.45],[-1.93,-0.22],[-2.12,-1.25],[-1.65,-1.28],...gardenTrail]
  .map(([x,z])=>{const p=courtPoint(x,0,z);return [p.x,p.z];});

function rounded(route) {
  const path=new THREE.CurvePath();
  let prev=new THREE.Vector2(...route[0]);
  for(let i=1;i<route.length-1;i++){
    const a=new THREE.Vector2(...route[i-1]);
    const b=new THREE.Vector2(...route[i]);
    const c=new THREE.Vector2(...route[i+1]);
    const r=Math.min(1.04,b.distanceTo(a)*0.43,b.distanceTo(c)*0.43);
    const from=b.clone().lerp(a,r/b.distanceTo(a));
    const to=b.clone().lerp(c,r/b.distanceTo(c));
    path.add(new THREE.LineCurve(prev,from));
    path.add(new THREE.QuadraticBezierCurve(from,b,to));
    prev=to;
  }
  path.add(new THREE.LineCurve(prev,new THREE.Vector2(...route.at(-1))));
  return path;
}

// The view turns a little ahead of each change of direction. Angles are
// interpolated over walking distance and never depend on the frame rate.
function makeWalk(name,route,views,height) {
  const path=rounded(route);
  const length=path.getLength();
  const n=Math.ceil(length*10);
  const steps=Array.from({length:n+1},(_,i)=>{
    const {x,y:z}=path.getPoint(i/n);
    return new THREE.Vector3(x,height(x,z)+1.83,z);
  });
  const poses=steps.map((p,i)=>{
    const position=p.clone();
    let y=0;
    for(let k=-4;k<=4;k++)y+=steps[THREE.MathUtils.clamp(i+k,0,n)].y*(5-Math.abs(k));
    position.y=y/25;
    return position;
  });
  const stops=views.map(([x,z,yaw,pitch])=>{
    let index=0,best=Infinity;
    for(let i=0;i<=n;i++) {
      const d=(poses[i].x-x)**2+(poses[i].z-z)**2;
      if(d<best){index=i;best=d;}
    }
    return {index,yaw,pitch};
  });
  stops[0].index=0;
  stops.at(-1).index=n;
  for(let i=1;i<stops.length;i++){
    if(stops[i].index<=stops[i-1].index)throw new Error('Non-monotonic viewpoint in '+name+' at '+i);
  }
  const rad=Math.PI/180;
  // Blend each sight line over the surrounding steps. Estimate the turn rate
  // a few footfalls ahead so the walker slows down before looking round a bend.
  const keys=poses.map((_,index)=>{
    const i=stops.findIndex((k,i)=>i&&k.index>=index);
    const a=stops[i-1],b=stops[i],t=fade(index,a.index,b.index);
    return {yaw:mix(a.yaw,b.yaw,t),pitch:mix(a.pitch,b.pitch,t)};
  });
  const sight=keys.map((_,i)=>{
    let yaw=0,pitch=0;
    for(let j=-11;j<=11;j++){
      const p=keys[THREE.MathUtils.clamp(i+j,0,n)],weight=(12-Math.abs(j))/144;
      yaw+=p.yaw*weight;pitch+=p.pitch*weight;
    }
    return {yaw:yaw*rad,pitch:pitch*rad};
  });
  const pace=sight.map((_,i)=>{
    const a=sight[Math.max(0,i-1)],b=sight[Math.min(n,i+1)];
    const turn=Math.hypot(b.yaw-a.yaw,b.pitch-a.pitch)*n/length*0.5;
    const straight=mix(2.36,1.41,fade(i/n,0.7,0.98));
    return 1/Math.hypot(1/straight,turn/0.546);
  });
  function speedAt(progress) {
    const i=Math.round(progress*n);
    return Math.min(pace[i],pace[Math.min(n,i+3)]*1.08,pace[Math.min(n,i+6)]*1.23);
  }
  function pose(progress) {
    const f=THREE.MathUtils.clamp(progress,0,1)*n;
    const j=Math.min(Math.floor(f),n-1);
    const position=poses[j].clone().lerp(poses[j+1],f-j);
    const a=sight[j],b=sight[j+1];
    return {position,yaw:mix(a.yaw,b.yaw,f-j),pitch:mix(a.pitch,b.pitch,f-j)};
  }
  return {name,length,pose,speedAt};
}

export function walkRoutes(){
  const main=makeWalk('参道',[...entrance,...lowerCourt,[stairX,stairHead],...upper],[
    [-10,59.65,0,3],[-10,53,6,0],[-9.5,48.6,34,3],[-6.8,45.85,38,4],
    [-3.7,42.9,5,5],[-3.5,39.2,-1,8],[-3.5,35.7,29,6],[-3.5,33.6,76,3],
    [-3.5,28.44,-3,8],[-4.46,25.77,-3,16],[stairX,stairFoot,0,26],
    [stairX,16.68,1,24],[stairX,12.3,0,22],[stairX,8.6,2,8],[-4.3,5.4,0,7],
    [-4.07,2.6,29,5],[-3.85,0.4,3,14],[-4.1,-3.2,-4,11],
    [-3.82,-6.86,-9,13],[-4.18,-9.32,3,18],[-2.48,-10.1,42,9],
    [-1.27,-11.69,21,14],[-0.94,-14.06,15,31],[-0.43,-17.12,14,52],
  ],routeHeight);
  const east=makeWalk('曲桥',[...eastTrail,...zigzag.slice(1),...lakeside.slice(1),[21.57,12]],[
    [-5.47,44.92,73,1],[-2.3,44.45,98,0],[3.88,46.4,64,1],[7.62,46.4,12,3],
    [7.62,44.47,13,1],[7.62,41.55,66,6],[10.35,41.55,52,6],[13.44,41.55,4,11],
    [13.44,38.46,-16,5],[13.44,36.24,-46,7],[16.42,35.35,41,1],
    [17.55,35.35,18,3],[17.55,32,18,4],[18.82,30.3,47,1],
    [20.45,29.67,3,2],[20.45,26.25,28,1],[23.25,21.07,-13,5],
    [21.57,16.2,-27,2],[21.57,12,-48,4],
  ],()=>shoreWalk);
  const west=makeWalk('茶廊',[...westTrail,...westGallery.slice(1),...teaTrail.slice(1),[stairX,stairFoot]],[
    [-9.36,48.55,-66,2],[-14.4,46.8,-49,4],[-17.55,44,-7,6],
    [-18,40.6,2,3],[-18,39.72,9,2],[-18.8,36.65,-53,1],
    [-20.32,36.65,-52,1],[-21.55,35.42,3,1],[-21.55,33.12,74,4],
    [-20.64,30.5,66,0],[-18,30.5,4,7],[-18,27.4,6,8],
    [-16.38,26.76,84,4],[-14.1,27.42,111,0],[-9.8,26.68,90,2],
    [-6.92,26.6,47,11],[-4.54,25.72,3,18],[stairX,stairFoot,0,24],
  ],()=>shoreWalk);
  return [main,east,west];
}
