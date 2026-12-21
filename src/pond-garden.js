import * as THREE from 'three';
import { branchGeometry } from './organic-geometry.js';
import { isWater,waterLevel } from './pond.js';
import { treeColors } from './canopy.js';
import { springLedges } from './waterfall.js';

export function plantWaterGarden({world,M,mesh,mat,cylinder,beam,ball,gardenHeight}) {
  const pineColors=treeColors.pine.map(c=>mat(c));
  const lilyPads=['#336b54','#517d50','#65955e'].map(c=>mat(c));
  const irisColors=['#58489e','#9e80d5','#d9c3fa'].map(c=>mat(c));
  const needles=new THREE.IcosahedronGeometry(1,0);
  const disk=new THREE.CylinderGeometry(1,0.9,0.08,10,1,false,0.22,5.86);
  let seed=1571;
  function rand(a,b) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return a+(b-a)*seed/4294967296;
  }
  function stoneSetting(x,z,s,angle) {
    for(const [u,v,w,h,d] of [[0,0,0.59,0.76,0.44],[-0.57,0.09,0.46,0.38,0.48],[0.32,0.29,0.37,0.23,0.31],[0.75,-0.01,0.29,0.29,0.32]]) {
      const px=x+s*(u*Math.cos(angle)+v*Math.sin(angle)),pz=z+s*(v*Math.cos(angle)-u*Math.sin(angle));
      const y=gardenHeight(px,pz)+s*h*0.21;
      const stone=ball(px,y,pz,w*s,h*s,d*s,u===0?M.stoneDark:M.stone);
      stone.rotation.set(0.06,angle+rand(-0.3,0.3),rand(-0.34,0.18));
      if(u>0.4)continue;
      const cap=ball(px,y+0.63*h*s,pz,w*s*0.74,h*s*0.34,d*s*0.79,M.moss);
      cap.rotation.copy(stone.rotation);
    }
  }
  for(const p of [
    [-5.32,3.92,1.03,0.29],[-0.38,3.67,0.67,-0.97],[0.56,-0.58,0.95,1.08],
    [5.93,8.18,0.78,0.86],[2.66,9.98,0.64,0.19],[-4.89,8.57,0.62,0.48],
    [3.96,-7.30,1.03,-0.77],[5.87,-7.63,0.82,0.21],[5.31,-8.23,1.06,1.47],
    [-6.23,-10.75,0.84,-0.53],[-1.96,-11.19,1.04,0.74],[5.25,-10.85,0.99,-0.03],
  ])stoneSetting(...p);

  function pine(x,y,z,size,angle) {
    const g=new THREE.Group();world.add(g);
    g.position.set(x,y,z);g.rotation.y=angle;g.scale.setScalar(size);
    const trunk=[[0,-0.17,0],[0.18,0.57,-0.06],[-0.27,1.22,-0.08],[-0.39,1.71,0.04],[-0.21,2.12,0]];
    mesh(branchGeometry(trunk,[0.18,0.14,0.103,0.071,0.025],12,8),M.bark,g);
    for(const [start,tip,r] of [
      [1,[1.21,1.04,0.42],0.73],[1,[0.42,1.23,-0.78],0.53],
      [2,[-1.23,1.40,0.34],0.78],[2,[-0.84,1.61,-0.61],0.58],
      [3,[0.55,1.85,0.14],0.56],[3,[-0.26,2.13,0],0.80],
    ]) {
      const [tx,ty,tz]=tip;
      const mid=[(tx+trunk[start][0])/2,ty-0.31,tz*0.59];
      mesh(branchGeometry([trunk[start],mid,tip],[0.081,0.06,0.015],5,7),M.bark,g);
      for(let i=0;i<11;i++) {
        const a=i*2.4,t=Math.sqrt(i/11);
        const leaf=mesh(needles,pineColors[Math.floor((1-t)*3.55+rand(0,0.43))],g);
        const radius=r*rand(0.52,0.8);
        leaf.position.set(tx+t*Math.cos(a)*r*0.86,ty+r*(0.28-0.35*t)+rand(0,0.045),tz+t*Math.sin(a)*r*0.6);
        leaf.rotation.set(rand(-0.17,0.14),a,rand(-0.11,0.13));
        leaf.scale.set(radius,radius*rand(0.31,0.48),radius*0.71);
      }
    }
  }
  pine(5.29,gardenHeight(5.29,-8.91),-8.91,1.12,0.30);
  pine(-4.75,0.36,5.55,0.71,2.91);
  pine(-5.65,gardenHeight(-5.65,-10.57),-10.57,0.96,0.47);
  pine(-6.38,gardenHeight(-6.38,-3.95),-3.95,0.82,1.39);

  // Two offset lips give the little spring a break between the falling sheets.
  for(const [x,y,z,r,h,d] of [
    [4.56,0.66,-7.84,0.66,0.78,0.54],[4.75,0.28,-7.31,0.60,0.46,0.55],
    [5.45,0.27,-7.15,0.36,0.34,0.40],[4.41,0.19,-6.76,0.36,0.31,0.24],
  ]) {
    const rock=ball(x,y,z,r,h,d,M.stoneDark);
    rock.rotation.set(0.08,x*1.5,0.02);
  }
  const foam=mat('#b6e0df');
  for(const [x,y,z] of [springLedges[3],springLedges[6]])for(let i=0;i<11;i++){
    const p=ball(x+rand(-0.27,0.27),y+0.02,z+rand(0,0.1),rand(0.05,0.12),rand(0.024,0.067),0.077,foam);
    p.castShadow=false;
  }

  // Low clumps of irises at the shore, set back from the open pond.
  for(const [x,z] of [[0.19,3.38],[5.88,8.65],[1.99,9.98],[-5.77,4.26],[6.34,3.46],[5.75,-6.72],[0.52,-1.72],[-4.6,8.97]]) {
    for(let j=0;j<5;j++) {
      const px=x+rand(-0.32,0.32),pz=z+rand(-0.22,0.22);
      const y=Math.max(waterLevel,gardenHeight(px,pz))-0.05;
      const h=rand(0.36,0.64);
      for(let i=0;i<6;i++) {
        const blade=mesh(needles,M.leaf[(j+i)%3]);
        const a=i*2.39;
        blade.scale.set(0.043,rand(0.2,0.33),0.017);
        blade.rotation.set(0,a,-rand(0.12,0.74),'YXZ');
        blade.position.set(px+0.079*Math.cos(a),y+0.16,pz-0.079*Math.sin(a));
      }
      if(j===4)continue;
      beam([px,y,pz],[px,y+h,pz],0.012,M.moss);
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3,outer=i%2===0,r=outer?0.072:0.035;
        const petal=mesh(needles,irisColors[outer?j%2:2]);
        petal.scale.set(outer?0.103:0.073,0.029,0.049);
        petal.position.set(px+r*Math.cos(a),y+h+(outer?0:0.058),pz-r*Math.sin(a));
        petal.rotation.set(0,a,outer?-0.37:1.01,'YXZ');
      }
      cylinder(px,y+h+0.015,pz,0.024,0.035,0.05,M.goldLight);
    }
  }
  for(const [x,z,s] of [[2.69,4.65,1.08],[-4.1,6.63,0.85],[5.71,6.35,0.84],[1.61,1.13,0.95],[-0.52,9.06,0.76],[3.5,-4.13,0.82]]) {
    const pads=[];
    for(let i=0;i<24&&pads.length<7;i++) {
      const a=rand(0,Math.PI*2),d=i===0?0:rand(0.26,0.68)*s;
      const px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;
      const r=s*(i===0?0.235:rand(0.095,0.194));
      if(!isWater(px,pz,gardenHeight)||pads.some(([u,v,w])=>Math.hypot(px-u,pz-v)<r+w))continue;
      pads.push([px,pz,r]);
      const pad=mesh(disk,lilyPads[i%lilyPads.length]);
      pad.position.set(px,waterLevel+0.019,pz);
      pad.scale.setScalar(r);pad.rotation.y=a;
      if(i>0)continue;
      for(let j=0;j<12;j++) {
        const petal=mesh(needles,j<6?M.foliage[0]:M.paper);
        const angle=j*2.62,t=j<6?0.078:0.04;
        petal.scale.set(0.096,0.026,0.043).multiplyScalar(s);
        petal.rotation.set(0,angle,j<6?0.48:1.03,'YXZ');
        petal.position.set(px+t*Math.cos(angle),0.16+(j<6?0:0.03),pz-t*Math.sin(angle));
      }
      cylinder(px,0.188,pz,0.04,0.027,0.04,M.goldLight);
    }
  }
}
