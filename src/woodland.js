import * as THREE from 'three';
import { randomStream,nearestPath } from './estate-layout.js';
import { mountainPines } from './mountain-pines.js';
import { plantInstances } from './plant-instances.js';
import { treeColors } from './canopy.js';

export function woodland(kit,floweringLedges=[]) {
  const {land}=kit;
  const tau=2*Math.PI;
  // Keep the established seed for the garden trees, independent of the ridge.
  const rng=randomStream(3090110703);
  const {local,finish,part,leaf,build}=plantInstances(kit);
  const branch=part(new THREE.CylinderGeometry(0.674,1,1,7)).line;
  const pad=part(new THREE.IcosahedronGeometry(1,0));
  const bloom=part(new THREE.IcosahedronGeometry(1,1));
  const bark='#53404a',twig='#653f3b',root='#403040';
  function trunk(points,rs,x,y,z,size,angle) {
    for(let i=1;i<points.length;i++){
      branch(points[i-1],points[i],rs[i-1],bark);
      const r=rs[i-1]*0.757;
      pad(...points[i],r,r,r,bark);
    }
    for(let i=0;i<5;i++){
      const a=i*tau/5;
      const u=Math.cos(a)*0.461,v=Math.sin(a)*0.46;
      const foot=land.heightAt(x+size*Math.cos(a-angle)*0.46,z+size*Math.sin(a-angle)*0.46);
      const depth=Math.min(-0.155,(foot-y)/size-0.151);
      branch([0,0.289,0],[u,depth,v],0.128,root);
    }
  }
  function limb(p,q,h,r) {
    const mid=[p[0]*0.462+q[0]*0.538,h,p[2]*0.555+q[2]*0.445];
    branch(p,mid,r,bark);branch(mid,q,r*0.706,twig);
    pad(...mid,r*0.746,r*0.776,r*0.747,bark);
  }
  // A few horizontal, uneven tiers give the pines a windswept silhouette.
  function pine(x,z,size,angle,y=land.heightAt(x,z)) {
    local(x,y,z,size,angle);
    const lean=rng(-0.486,0.039),p=[[0,-0.335,0],[0.188,0.609,-0.061],[-0.162,1.112,-0.068],
      [lean,1.642,0.074],[lean+0.216,2.098,0.071]];
    trunk(p,[0.171,0.137,0.112,0.078],x,y,z,size,angle);
    const colors=treeColors.pine;
    for(const [j,tx,ty,tz,r] of [
      [1,1.185,1.079,0.274,0.711],[1,0.38,1.27,-0.84,0.61],[2,-1.11,1.393,0.346,0.765],
      [2,-0.782,1.641,-0.61,0.639],[3,0.67,1.789,0.167,0.558],[3,lean+0.216,2.14,0,0.773],
    ]) {
      const dx=tx+rng(-0.157,0.157),dy=ty+rng(-0.07,0.07);
      limb(p[j],[dx,dy,tz],ty-0.309,0.078);
      const w=r*rng(0.87,1.12);
      for(let m=0;m<7;m++) {
        const a=m*2.4,t=Math.sqrt(m/7);
        const radius=w*rng(0.5,0.835);
        const px=dx+Math.cos(a)*t*w*1.06,pz=tz+Math.sin(a)*t*w*0.772;
        const h=dy+w*(0.257-0.375*t);
        pad(px,h,pz,radius,radius*rng(0.345,0.509),radius*0.724,colors[Math.floor((1-t)*3.31+rng(0.2,0.612))],a,rng(-0.161,0.131),rng(-0.172,0.122),rng(0.86,1.21));
      }
    }
    finish();
  }

  function flowering(x,z,size,angle,type='cherry'){
    const y=land.heightAt(x,z);
    local(x,y,z,size,angle);
    const p=[[0,-0.47,0],[-0.113,0.677,-0.069],[0.089,1.343,0.094],[0.428,1.755,0.174],[0.226,2.407,0.074]];
    trunk(p,[0.169,0.127,0.097,0.072],x,y,z,size,angle);
    const flat=type==='spring'||type==='maple',colors=treeColors[type];
    for(const [j,tx,ty,tz,w] of [
      [1,-1.188,1.521,-0.707,0.753],[1,-1.276,1.509,0.685,0.676],[1,-1.672,1.357,0.042,0.507],
      [2,-0.682,1.95,0.117,0.885],[2,0.141,1.725,-1.263,0.674],[2,0.046,1.723,1.076,0.764],
      [3,1.14,1.942,0.767,0.721],[3,1.408,1.762,-0.167,0.561],[3,0.881,2.112,-0.708,0.753],
      [3,-0.441,2.411,-0.575,0.744],[4,0.366,2.524,0.167,0.829],
    ]) {
      const dy=ty+rng(-0.147,0.114);
      limb(p[j],[tx,dy,tz],dy-0.367,0.077);
      const r=w*rng(0.689,0.886);
      for(let m=0;m<7;m++){
        const a=2.4*m,t=Math.sqrt(m/7);
        const h=dy+(0.348-t*0.414)*r;
        const color=colors[Math.min(4,Math.floor(3.51-t*2.79+rng(-0.28,1.382)))];
        const px=tx+Math.sin(a)*r*t*0.976,pz=tz+Math.cos(a)*r*t*0.843;
        const s=r*rng(0.536,0.848);
        const clump=m===0&&!flat?bloom:pad;
        clump(px,h,pz,s,s*rng(0.533,0.83)*(flat?0.648:1),s*0.861,color,a,rng(-0.201,0.227),rng(-0.191,0.162),rng(0.89,1.149));
        if(m%2===0&&!flat){
          const dx=Math.sin(a),dz=Math.cos(a);
          for(let k=0;k<3;k++){
            const u=s*rng(0.083,0.213);
            pad(px+s*dx*0.739+rng(-0.08,0.08),h+rng(-0.177,0.136),pz+s*dz*0.717+rng(-0.08,0.08),u,u*0.79,u,colors[k+2],a);
          }
        }
      }
    }
    finish();
  }

  // Each azalea has a compact mass of colour and small, five-lobed corollas.
  // Tip the flowers outwards on the sides of the mound.
  const petals=[],tints=[],petalGeometry=new THREE.BufferGeometry();
  for(let i=0;i<5;i++){
    const a=tau*i/5;
    const tip=(t,r,h)=>[r*Math.sin(a+t),h,r*Math.cos(a+t)];
    const l=tip(-tau/10,0.68,0.37),r=tip(tau/10,0.68,0.37);
    const a1=tip(-0.32,0.95,0.54),a2=tip(0.36,1,0.49);
    for(const [p,q] of [[l,a1],[a1,a2],[a2,r]]){
      petals.push(0,0,0,...p,...q);
      tints.push(0.56,0.07,0.22,1,0.92,0.94,1,1,1);
    }
  }
  petalGeometry.name='Azalea blossoms';
  petalGeometry.setAttribute('position',new THREE.Float32BufferAttribute(petals,3));
  petalGeometry.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  const flower=part(petalGeometry,{material:kit.mat('#ffffff',{vertexColors:true,side:THREE.DoubleSide}),shadow:false,mirror:false});
  const shrubRng=randomStream(13653);
  function azaleas(cx,cz,w,d,radius,count,level) {
    const color=treeColors.azalea;
    const start=shrubRng(0,tau);
    for(let i=0;i<count;i++){
      const a=start+i*2.4,t=Math.sqrt(i/count);
      const x=cx+w*Math.sin(a)*t,z=cz+d*Math.cos(a)*t;
      const r=radius*shrubRng(0.78,1.07)*(1-0.44*t),y=level??land.heightAt(x,z);
      if(y<0.55||nearestPath(x,z)<1.34+r)continue;
      const h=r*shrubRng(0.65,0.94),cy=y+0.41*h;
      pad(x,cy,z,r,h,r*0.93,color[0],a);
      const tint=shrubRng()<0.37?2:1;
      for(let j=0;j<8;j++){
        const theta=a+2.4*j,u=Math.sqrt(j/8);
        const dx=Math.sin(theta)*u,dz=Math.cos(theta)*u;
        const px=x+0.71*r*dx,py=cy+h*(0.81-0.66*u*u),pz=z+0.68*r*dz;
        const s=shrubRng(0.4,0.56)*r;
        pad(px,py,pz,s,s*0.78,s*0.88,color[tint+(j<3?1:0)],theta,0.24*u,0,shrubRng(0.84,1.11));
        for(let k=-1;k<=1;k++){
          const b=theta+k*0.94,tilt=0.15+u*0.92+shrubRng(-0.13,0.14);
          const reach=s*0.72*Math.sin(tilt);
          const size=shrubRng(0.109,0.208)*r;
          flower(px+reach*Math.sin(b),py+s*0.61*Math.cos(tilt),pz+reach*Math.cos(b),
            size,size,size,color[shrubRng()<0.32?4:3],b,tilt,0.17*Math.sin(b*6.4));
        }
      }
    }
  }

  // A hanging spray has a bent midrib and alternating narrow, folded blades.
  // Sharing it keeps the fine willow silhouettes to a single instanced draw.
  function willowSpray(){
    const verts=[];
    const stem=t=>[0.195*t+0.164*Math.sin(3.11*t),-t,0.056*Math.sin(t*4.39)];
    for(let i=0;i<11;i++){
      const t=i/11,a=stem(t),b=stem((i+1)/11);
      const l=[a[0],a[1],a[2]-0.014],r=[b[0],b[1],b[2]-0.014];
      verts.push(...a,...b,...l,...l,...b,...r);
      const side=i%2?1:-1,dx=0.115+0.121*Math.sin(3.31*t),dz=0.097*side;
      const tip=[a[0]+dx,a[1]-0.197,a[2]+dz*1.635];
      const mid=[a[0]+dx*0.738,a[1]-0.073,a[2]+dz];
      const p=[mid[0]-0.061,mid[1]-0.029,mid[2]+0.047*side];
      const q=[mid[0]+0.053,mid[1]-0.003,mid[2]-0.052*side];
      verts.push(...a,...p,...mid,...a,...mid,...q,...p,...tip,...mid,...q,...mid,...tip);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    return part(g,{material:leaf,shadow:false});
  }
  const tendril=willowSpray();
  const willowRng=randomStream(4069064788);
  function willow(x,z,size,angle) {
    const rng=willowRng;
    const y=land.heightAt(x,z);
    local(x,y,z,size,angle);
    const p=[[0,-0.284,0],[-0.129,0.646,-0.088],[0.205,1.126,0.022],
      [0.382,1.701,0.114],[0.232,2.194,0.078]];
    trunk(p,[0.174,0.142,0.113,0.076],x,y,z,size,angle);
    const colors=treeColors.willow;
    for(let i=0;i<11;i++){
      const a=i*2.4,r=rng(1.121,1.48)*(1-0.58*i/10),u=Math.cos(a),v=Math.sin(a);
      const tx=0.383+u*r,tz=0.051+v*r,ty=1.76+i*0.083+rng(-0.18,0.117);
      const top=i<4?2:i<8?3:4;
      limb(p[top],[tx,ty,tz],ty+0.004,0.057);
      for(let j=0;j<5;j++){
        const t=j*2.4,b=tx+0.294*Math.sin(t),c=tz+0.311*Math.cos(t);
        pad(b,ty+rng(-0.049,0.113),c,0.443,0.26,0.396,colors[1+Math.round(i*0.188)],t,0.16,0.15,rng(0.855,1.13));
        const h=ty*rng(0.39,0.94);
        const color=colors[Math.floor(rng(0.554,4.563))];
        tendril(b,ty,c,1.031,h,0.993,color,-t+Math.PI/2,0,rng(-0.12,0.059));
        tendril(b,ty+0.037,c,0.937,h*0.853,0.791,color,-t+0.883,0.076,0.105,1.118);
      }
    }
    finish();
  }

  mountainPines({land,local,finish,part,branch,pad});
  for(const tree of [
    [-23.01,-21.21,1.77,0.35],[-22.13,-15.94,1.94,-0.513],[-14.5,-22.27,1.695,2.742],
    [-11.71,-22.86,1.59,1.893],[9.587,-24.091,1.634,1.417],[13.302,-19.17,2.585,0.63],
    [17.961,-14.328,1.963,0.691],[20.85,-10.52,1.64,0.405],[19.119,-5.092,1.794,-2.295],
    [-13.094,-11.62,2.432,0.163],[-17.587,0.629,2.34,0.816],[-11.973,4.493,1.836,1.073],
    [12.171,-9.34,1.352,-0.279],[13.639,-2.582,1.708,0.982],[15.94,-2.94,1.132,0.456],
    [9.28,0.283,1.109,-0.332],[8.054,7.566,1.415,0.795],[15.041,8.412,0.772,-0.611],
    [-14.725,10.397,1.727,-0.664],[-8.672,14.754,1.697,1.059],[1.535,10.812,1.245,1.731],
    [-18.893,16.126,1.746,-2.282],[-13.168,20.474,2.056,0.757],[-24.347,23.416,1.885,1.711],
    [2.454,17.503,1.724,0.187],[0.09,22.57,1.166,0.63],[15.791,19.984,1.247,0.205],
    [-14.187,33.14,1.263,0.382],[-24.562,27.519,1.676,-1.315],[-24.471,39.174,1.648,-0.332],
    [6.611,31.48,1.562,0.27],[25.488,5.537,1.985,1.364],[25.651,16.846,1.441,0.453],
    [24.378,26.932,1.036,-1.403],[25.665,38.782,1.436,1.266],[24.643,45.559,1.657,2.308],
    [-14.224,41.464,1.573,0.414],[-4.904,49.038,1.208,0.239],[1.24,49.68,1.543,-0.334],
    [-19.983,47.765,1.538,-1.038],[0.21,42.87,1.057,0.113],[-16.416,54.68,1.253,2.317],
    [16.509,53.237,1.697,2.076],[3.915,55.188,1.499,-1.935],[-22.318,55.583,1.637,1.352],
  ])pine(...tree);
  for(const tree of [
    [-15.32,-12.449,1.841,0.252],[-21.168,-24.638,1.721,-0.489,'snow'],[12.918,-12.855,1.515,1.262,'spring'],
    [16.471,-5.227,1.827,2.391],[-14.719,-3.783,2.152,-0.691,'spring'],[-20.492,3.417,1.758,1.179,'snow'],
    [-9.039,10.737,1.856,-0.449,'snow'],[-12.411,15.193,2.198,0.442],[-19.951,12.728,1.395,0.117,'maple'],
    [4.322,10.656,1.466,1.765,'plum'],[0.416,15.53,1.694,-0.468],[-8.716,22.582,1.735,-0.365],
    [-21.074,17.353,1.86,1.141],[-23.67,26.427,1.397,0.147,'spring'],
    [-21.467,41.969,1.698,2.456],[-11.435,39.839,1.506,0.143,'snow'],[-14.967,49.304,1.822,1.035],
    [-3.933,48.148,1.386,-1.83,'spring'],[-20.633,54.053,1.717,-0.14,'plum'],
    [-4.613,55.531,1.598,-1.411],[1.565,53.668,1.362,2.817,'snow'],[12.711,54.325,1.332,1.067,'spring'],
    [21.443,53.069,1.638,1.35],[25.006,29.174,1.34,0.179,'snow'],[25.641,21.435,1.434,2.631],
    [24.424,7.877,1.437,1.248,'maple'],[20.398,-2.706,1.775,2.179,'snow'],
  ])flowering(...tree);
  for(const bed of [
    [-18.4,54.32,2.22,1.15,0.97,8],[-1.1,52.42,1.21,0.92,0.92,6],
    [-13.75,44.48,2.15,1.4,0.91,9],[-24.59,21.88,1.46,2.8,1.28,9],
    [-9.14,20.77,1.85,1.69,1.19,7],[-1.1,19.8,0.76,1.99,0.91,6],
    [-11.7,-8.55,0.93,3.48,1.22,8],[25.8,14.6,1.25,3.22,1.08,8],
    [10.61,-14.9,1.3,2.77,1.16,7],[-12.63,-24.93,1.43,3.29,1.42,8],
  ])azaleas(...bed);
  for(const {x,y,z,r} of floweringLedges)azaleas(x,z,r*0.76,r*0.68,r,3,y);
  willow(-25.92,33.16,1.71,-0.283);
  willow(11.25,48.48,1.513,1.755);
  build();
}
