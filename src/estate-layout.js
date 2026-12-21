import * as THREE from 'three';
import { gardenHeight } from './garden-layout.js';

export const site = { width:57.4, depth:97.2, centerZ:11.6, bottom:-4.3, lake:0 };
export const precinct = { x:-1, y:8.2, z:-8, scale:1.5 };
export const courtPoint = (x,y,z) => new THREE.Vector3(
  precinct.x+x*precinct.scale,precinct.y+y*precinct.scale,precinct.z+z*precinct.scale);
export const eastWater = courtPoint(0,0.095,0).y;
export const portalX=-10;
export const bridgeX=-3.5;
export const stairX=precinct.x-2.075*precinct.scale;
export const stairHead=8.34, stairFoot=21.94;
export const shoreWalk=1.12;
export const stairHeight=precinct.y+0.115*precinct.scale;
export const archStart=39.6,archEnd=28.4;

export function randomStream(seed) {
  return (a=0,b=1)=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return a+(b-a)*seed/4294967296;
  };
}
export const fade=THREE.MathUtils.smoothstep;
export const mix=THREE.MathUtils.lerp;
const clamp=THREE.MathUtils.clamp;
export const hump=(x,z,cx,cz,w,d)=>Math.exp(-(((x-cx)/w)**2+((z-cz)/d)**2));
const oval=(x,z,cx,cz,rx,rz)=>(1-Math.hypot((x-cx)/rx,(z-cz)/rz))*Math.min(rx,rz);
export function lineDistance(x,z,a,b) {
  const dx=b[0]-a[0],dz=b[1]-a[1];
  const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);
  return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);
}
export function pathDistance(x,z,path) {
  let distance=Infinity;
  for(let i=1;i<path.length;i++)distance=Math.min(distance,lineDistance(x,z,path[i-1],path[i]));
  return distance;
}

export function pathThrough(points,spacing=0.5) {
  const curve=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,0,z)));
  const path=curve.getSpacedPoints(Math.ceil(curve.getLength()/spacing)).map(v=>[v.x,v.z]);
  // Keep the exact coordinates where a curved path meets a straight bridge.
  path[0]=points[0];path[path.length-1]=points.at(-1);
  return path;
}
// Stone promenades meet the bridges exactly at their springing points.
export const entrance=pathThrough([[-10,59.65],[-10.5,56.3],[-10,52],[-9.7,49.4],
  [-8,46.55],[-5.4,44.86],[-3.69,42.9],[bridgeX,41.3],[bridgeX,archStart]]);
export const lowerCourt=pathThrough([[bridgeX,archEnd],[-3.68,27.2],[-4.58,25.8],[stairX,23.45],[stairX,stairFoot]]);
export const westTrail=pathThrough([[-9.36,48.55],[-14.4,46.8],[-17.55,44],[-18,40.6]]);
export const teaTrail=pathThrough([[-18,27.4],[-17.68,26.61],[-16.38,26.76],[-14.1,27.42],
  [-11.69,27.3],[-9.8,26.68],[-6.92,26.6],[-4.54,25.72]]);
export const eastTrail=pathThrough([[-5.47,44.92],[-2.3,44.45],[1.3,45.9],[4.25,46.4]]);
export const lakeside=pathThrough([[20.45,26.25],[22.6,24.16],[23.26,20.4],[21.57,16.2],[21.57,12.5]]);
export const gardenPaths=[entrance,lowerCourt,westTrail,teaTrail,eastTrail,lakeside];
export const zigzag=[[4.25,46.4],[7.62,46.4],[7.62,41.55],[13.44,41.55],
  [13.44,35.35],[17.55,35.35],[17.55,30.3],[20.45,30.3],[20.45,26.25]];
export const westGallery=[[-18,40.6],[-18,36.65],[-21.55,36.65],[-21.55,30.5],[-18,30.5],[-18,27.4]];
export const pagoda=[-18.8,-20.3];
export const hillWalk=pathThrough([[-7.86,-19.65],[-10.3,-18.84],[-12.93,-16.07],[-15.36,-15.44],
  [-17.87,-16.01],[-18.8,-17.93]]);
export function hillTrailY(index) {
  return 9.93+3.81*fade(index/(hillWalk.length-1),0.13,0.96);
}
export function nearestPath(x,z,paths=gardenPaths) {
  let nearest=Infinity;
  for(const path of paths) nearest=Math.min(nearest,pathDistance(x,z,path));
  return nearest;
}

export function stoneBridgeTop(z) {
  const t=clamp((archStart-z)/(archStart-archEnd),0,1);
  return shoreWalk+1.96*Math.sin(Math.PI*t);
}
export function stairSurface(z) {
  const t=clamp((stairFoot-z)/(stairFoot-stairHead),0,1);
  // A level landing separates the two flights.
  const progress=(Math.min(t,0.445)+Math.max(t-0.555,0))/0.89;
  return mix(shoreWalk,stairHeight,progress);
}
export function routeHeight(x,z) {
  if(z>=archEnd&&z<=archStart)return stoneBridgeTop(z);
  if(z>=stairFoot)return shoreWalk;
  if(z>=stairHead)return stairSurface(z);
  const p=precinct,lx=(x-p.x)/p.scale,lz=(z-p.z)/p.scale;
  let h=gardenHeight(lx,lz)+0.05;
  if(lz>=9.1)h=mix(0.25,0.115,fade(lz,9.1,9.54));
  else if(lz>4.9)h=0.25+0.39*Math.sin((lz-4.9)/4.2*Math.PI);
  else if(lz>3.18&&lz<=4.9)h=mix(1.125,0.21,(lz-3.18)/1.72);
  return p.y+p.scale*h;
}

// A lobed lake runs under the stone bridge and contracts into the western inlet.
// The signed margin is positive inside. Islands and peninsulas lift the same mesh.
export function lakeMargin(x,z) {
  const u=x+0.6*Math.cos(z*0.91)+0.37*Math.sin(z*1.7+x*0.14);
  const v=z+0.56*Math.sin(x*0.78)+0.2*Math.cos(z*1.34);
  const shore=Math.max(
    oval(u,v,9.5,32.9,14.1,13.2),oval(u,v,-1.7,34.16,12.1,5.43),
    oval(u,v,-16.5,34,8.2,6.3),oval(u,v,11.9,22.6,9.4,13.8),
    oval(u,v,13.9,10.23,6.5,11.1),oval(u,v,17.9,4.65,5.6,5.85),
    oval(u,v,15,44.1,9.76,7.63),oval(u,v,8.2,48.6,4.27,4.3),
    oval(u,v,-3.4,33.95,5.85,5.95)
  );
  const islands=Math.max(
    oval(x,z,6.3,31.6,3.2,2.22),oval(x,z,7.95,30.75,2.35,1.72),
    oval(x,z,15.73,19.93,1.96,3.4),oval(x,z,11.43,48.47,1.45,0.99),
    oval(x,z,-14,33.06,1.77,1.29),oval(x,z,15,8.35,1.5,1.15)
  );
  return Math.min(shore,-islands);
}

export function terrainHeight(x,z) {
  // The headland is continuous with the old upper garden. Its shoulders
  // neck in around the stair and swing out under the great cherry.
  const u=(x-precinct.x)/precinct.scale,v=(z-precinct.z)/precinct.scale;
  const cove=Math.hypot(Math.max(0,Math.abs(u)-6.1),Math.max(0,Math.abs(v+1)-10.8));
  const court=precinct.y+precinct.scale*gardenHeight(u,v);
  if(cove<0.77&&x>-9.8)return court;
  const lakeshore=lakeMargin(x,z);
  const crags=0.3*Math.sin(x*0.52+z*0.31)+0.29*Math.cos(z*0.62-x*0.18)+0.14*Math.sin(1.3*x+0.72*z);
  let y=0.98+0.42*crags+0.15*Math.cos(x*0.28-z*0.33);
  const mound=(cx,cz,rx,rz,h)=>h*hump(x,z,cx,cz,rx,rz);
  y+=mound(-20.5,52,7.1,6.8,2.8)+mound(23.6,49,4.9,7,3.25)
    +mound(-22.7,19,6.8,7.2,3.8)+mound(24.8,19,4,7,3.34)
    +mound(1.1,21,6.1,5,1.9)+mound(-13,14,6,6.5,3.23)
    +mound(4.4,55,5.17,3.5,1.34);
  const rear=1-fade(z,2,22);
  const high=5.85+crags*1.1+mound(-18,-22.5,11,12,7.2)+mound(-7,-31,12.5,6.4,9.1)
    +mound(8.5,-29.6,9.7,6.1,7.7)+mound(16.5,-22,6.8,7.9,8.45)
    +mound(-15,-3.3,9,13,4.15)+mound(21.5,-10.5,6.4,8.3,4.7);
  y=mix(y,high,rear*(1-fade(x,19,30)));
  const terraceDistance=Math.hypot(Math.max(0,Math.abs(x+1)-10.6),Math.max(0,Math.abs(z+9.5)-17.82));
  y=mix(y,court,1-fade(terraceDistance,0.28,5.88));
  // The two clearings for the tower and tea rooms sit within the slopes.
  for(const [cx,cz,rx,rz,h] of [[...pagoda,3.7,3.4,13.62],[-18,25.15,4.9,2.86,1.025],[21.57,12,3.1,2.3,1.04],[-10,51.9,7,1.5,1.01]]) {
    const d=Math.hypot(Math.max(0,Math.abs(x-cx)-rx),Math.max(0,Math.abs(z-cz)-rz));
    y=mix(y,h,1-fade(d,0,2.5));
  }
  y=mix(y,-1.2,fade(lakeshore,-1.85,1.44));
  if(z>10) {
    const d=nearestPath(x,z);
    y=mix(y,1.01,1-fade(d,1.69,3.23));
  }
  const stairBand=(1-fade(Math.abs(x-stairX),1.96,5.48))*fade(z,7.5,8.45)*(1-fade(z,22.1,23.65));
  y=mix(y,stairSurface(z)-0.24,stairBand);
  // Settle the margins into the lip of the lacquer stand.
  const edge=Math.min(site.width/2-Math.abs(x),site.depth/2-Math.abs(z-site.centerZ));
  y=mix(0.54,y,fade(edge,0,z<10?5.98:2.82));
  y=mix(court,y,fade(cove,0.77,1.98));
  if(x< -9.8&&z< -12&&z> -23){
    let distance=Infinity,top=0;
    for(let i=1;i<hillWalk.length;i++){
      const a=hillWalk[i-1],b=hillWalk[i],dx=b[0]-a[0],dz=b[1]-a[1];
      const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);
      const d=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
      if(d<distance){distance=d;top=hillTrailY(i-1+t);}
    }
    y=mix(y,top-0.18,(1-fade(distance,1.07,2.54))*fade(-x,9.8,11.1));
  }
  return y;
}
