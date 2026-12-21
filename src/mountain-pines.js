import * as THREE from 'three';
import { randomStream } from './estate-layout.js';
import { treeColors } from './canopy.js';

// Groups of [x, z, height] follow the rock shelves. Heights start at the ground.
// Keep the notch behind the fox and the approach to the pagoda open.
export const pineGroves = [
  // West of the tower, then down the trail side of the ridge.
  [[-21.66,-28.58,4.95],[-19.7,-29.8,4.65],[-17.7,-27.5,3.35],[-20.37,-26.83,3.1]],
  [[-14.9,-30.3,2.8],[-12.06,-31.34,3.3]],
  [[-8.88,-31.22,2.55],[-6.66,-28.62,2.7]],
  [[-22.41,-13.03,4.85],[-20.4,-11.4,6.7],[-18.8,-13.4,4.2],[-23.2,-9.4,3.1]],
  [[-16.6,-9.2,5.6],[-15.1,-7.5,3.7]],
  [[-21.9,-4.1,4.3],[-20.3,-2.7,6.6],[-22.3,0.2,3.3]],
  [[-15.69,4.35,3.9],[-18.3,5.7,6.1],[-16.1,7.8,4.7],[-19.7,8.5,3.4]],
  [[-23.2,11.7,6.3],[-20.83,14.93,4.1],[-23.8,16.68,3.1]],
  // A lower, broken line behind the great cherry. The east ridge gains height
  // as it turns towards the water, with a gap above the waterfall.
  [[6.94,-28.76,2.9],[9.1,-31.2,2.85],[11.69,-30.96,3.45]],
  [[15.55,-28.6,3.4],[18.6,-27.3,4.55],[19.8,-25.1,4.2],[20.44,-29.52,4.25]],
  [[15.2,-23.1,3.05],[17.45,-20.8,5.15],[19.45,-22.4,4.35],[21.65,-19.25,2.85]],
  [[15.4,-16.4,3.9],[17.2,-17.7,5.8],[20.25,-15.9,6.35],[20.31,-12.68,4.3]],
  [[15.7,-10.3,3.2],[18.3,-10.8,4.9],[20.3,-8.2,6.1],[21.4,-6.2,3.6]],
  [[25.12,-0.47,4.2]],
  // Smaller groups frame the entrance without rising into the rear skyline.
  [[-23.7,46.9,3.2],[-22.92,49.2,5.2],[-20.3,51.2,4.2],[-23.7,53.01,3.1]],
  [[26.06,54.14,4.2],[23.6,53.84,3.2]],
];

// A spreading fan with a shallow underside and a broken lip. Vertices are
// repeated so each triangular plane catches the light independently.
function pineFan() {
  const ring=[],top=[],vertices=[];
  for(let i=0;i<9;i++){
    const a=i*2*Math.PI/9, r=1+0.14*Math.sin(3*a+1.7);
    const x=Math.sin(a)*r,z=Math.cos(a)*r;
    ring.push([x,-0.24+0.19*Math.sin(4*a),z]);
    top.push([0.73*x-0.11,0.47+0.19*Math.cos(3*a-1),0.71*z+0.06]);
  }
  for(let i=0;i<ring.length;i++){
    const n=(i+1)%ring.length;
    vertices.push(...ring[n],...ring[i],0,-0.81,0,
      ...ring[i],...ring[n],...top[i], ...top[i],...ring[n],...top[n],
      ...top[i],...top[n],-0.16,1,0.09);
  }
  const g=new THREE.BufferGeometry();
  g.name='Mountain pine foliage';
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  return g;
}

export function mountainPines({land,local,finish,part,branch,pad}){
  const fan=part(pineFan()),colors=treeColors.cedar;
  const wood='#524047',root='#403040';
  for(const grove of pineGroves)for(const [x,z,h] of grove){
    // Give each tree its own stream so pruning one grove never moves another.
    const rand=randomStream(Math.round(x*73856+z*19349));
    const y=land.heightAt(x,z);
    const dx=land.heightAt(x-0.5,z)-land.heightAt(x+0.5,z);
    const dz=land.heightAt(x,z-0.5)-land.heightAt(x,z+0.5);
    const angle=Math.atan2(-dz,dx)+rand(-0.84,0.84);
    local(x,y,z,h,angle);
    const drift=rand(0.04,0.255),kink=rand(-0.096,0.087);
    const span=rand(0.76,1.23),tone=rand(0.85,1.13);
    const trunk=[[0,-0.12,0],[0.012,0.24,0],[kink,rand(0.39,0.48),0.035],
      [drift*0.62,rand(0.57,0.68),-0.035],[drift*0.73+kink*0.41,0.78,0.02],[drift,0.91,0]];
    for(let i=1;i<trunk.length;i++){
      const r=0.05-0.007*i;
      branch(trunk[i-1],trunk[i],r,wood);
      pad(...trunk[i],r*0.84,r*0.84,r*0.84,wood);
    }
    // A short root flare follows the local slope. Bury the tips into the
    // sampled face, including when the next triangle falls away sharply.
    const slope=Math.hypot(dx,dz),dist=0.143/(1+2*slope);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+0.58;
      const u=dist*Math.cos(a),v=dist*Math.sin(a);
      const ground=land.heightAt(x+h*dist*Math.cos(a-angle),z+h*dist*Math.sin(a-angle));
      const below=Math.min(0.035,(ground-y)/h-0.034);
      const bend=[u*0.56,0.023+0.51*below,v*0.56];
      branch([0.004,0.068,0],bend,0.028,root);
      branch(bend,[u,below,v],0.017,root);
    }
    // A branch carries a single broad, sloping fan with smaller pads breaking
    // its edges. Off-centre tops and unequal side branches leave windows of sky.
    const count=Math.floor(rand(4,8)),phase=rand(0,Math.PI*2);
    for(let j=0;j<=count;j++){
      const tip=j===count,t=j/count;
      const a=phase+j*2.4+rand(-0.49,0.49),u=Math.cos(a),v=Math.sin(a);
      const start=trunk[Math.max(1,Math.ceil(t*4))];
      const reach=rand(0.205,0.337)*span*(1-0.325*t);
      const end=tip?trunk.at(-1):[
        start[0]+reach*u+drift*0.41,0.445+t*0.43+rand(-0.055,0.06),start[2]+reach*v
      ];
      const [tx,ty,tz]=end;
      if(!tip){
        const joint=[(start[0]+tx)*0.5,ty-rand(0.065,0.14),(start[2]+tz)*0.5];
        branch(start,joint,0.023,wood);
        branch(joint,end,0.016,wood);
      }
      const w=span*(tip?0.237:rand(0.145,0.216)),d=w*rand(0.6,0.9);
      const height=w*rand(0.29,0.475),tilt=rand(-0.23,0.2);
      const shade=tip?2:Math.floor(0.42+1.71*t+rand(-0.29,0.55));
      fan(tx,ty,tz,w,height,d,colors[shade],-a,0,tilt,tone);
      for(let k=0;k<3;k++){
        const b=a+k*Math.PI*2/3+rand(-0.48,0.48),scale=rand(0.42,0.8);
        const px=tx+Math.cos(b)*w*0.68,pz=tz+Math.sin(b)*d*0.68;
        const py=ty+height*rand(-0.35,0.55);
        const tint=shade+(py>ty?1:0);
        fan(px,py,pz,w*scale,height*scale,d*scale,colors[tint],-b,0,rand(-0.28,0.22),tone*rand(0.88,1.1));
      }
    }
    finish();
  }
}
