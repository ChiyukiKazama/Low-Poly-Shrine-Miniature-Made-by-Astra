import { randomStream } from './estate-layout.js';
import { waterfall } from './waterfall.js';

export function lakeDetails(kit,{group,link,slab,hang,timber,teak,shade},pond) {
  const {estate,mat,ball,box,cylinder,beam,M}=kit;
  const rnd=randomStream(1352);
  const colors=['#54586a','#736f79','#84818a','#696d76','#595669'].map(c=>mat(c));
  function rock(x,y,z,r,h,d,moss=false) {
    const stone=ball(x,y,z,r,h,d,colors[Math.floor(rnd(0,colors.length))],estate);
    stone.rotation.set(rnd(-0.18,0.18),rnd(-0.32,0.32),rnd(-0.25,0.25));
    if(moss) {
      const cap=ball(x,y+0.681*h,z,r*0.818,h*0.36,d*0.793,M.moss,estate);
      cap.rotation.copy(stone.rotation);
    }
  }
  waterfall(kit,pond);
  // Leave a clear channel between the rock walls.
  for(const [x,y,z,r,h,d] of [
    [8.58,8.15,1.86,0.71,0.53,0.61],[9.36,7.93,1.73,0.99,0.72,0.81],
    [8.51,8.04,4.95,0.77,0.81,0.71],[9.28,7.98,4.95,1.02,0.52,0.59],
    [9.51,6.43,0.84,1.16,2.38,1.43],[9.37,5.98,5.92,1.4,2.46,1.36],
    [10.35,5.46,1.28,1.11,2.87,1.34],[10.34,5.26,5.97,1.14,3.18,1.47],
    [11.04,3.23,1.39,1.41,2.32,1.15],[11.45,3.11,6.03,1.39,1.74,1.1],
    [11.61,1.81,0.69,1.32,2.58,1.19],[11.72,1.77,6.08,1.28,2.64,1.18],
    [12.39,0.48,6.28,1.72,1.32,1.12],[12.48,0.66,1.04,1.86,1.53,1.46],
    [12.97,1.89,1.43,1.06,1.22,0.94],[12.44,1.79,5.78,1.25,1.61,1.04],
    [13.62,0.59,1.28,1.01,1.18,0.92],[13.27,0.12,5.83,0.9,0.64,0.84],
  ])rock(x,y,z,r,h,d,true);
  for(let i=0;i<21;i++) {
    const a=rnd(0,Math.PI*2);
    const r=rnd(0.18,0.68);
    const x=12.376+Math.cos(a)*2.1,z=3.684+Math.sin(a)*2.35;
    if(x>13.18&&z>2.09&&z<5.76)continue;
    rock(x,0.078,z,r*1.34,r*1.19,r,true);
  }

  // Buttresses descend into the gorge. The low rocks break the waterline
  // while the little flowering mats sit on their upper, mossy edges.
  const floweringLedges=[];
  for(const [x,y,z,w,h,d,bloom] of [
    [9.18,1.98,8.81,1.38,2.65,1.09],[9.94,1.65,8.12,1.04,2.17,0.96],
    [8.66,0.67,9.82,1.31,1.13,0.93,0.46],[10.47,0.37,8.71,0.9,0.92,0.88],
    [10.55,3.45,7.55,0.87,2.07,0.84],[8.79,3.28,9.35,0.91,1.28,0.83,0.62],
    [15.45,1.71,-0.69,1.09,2.25,0.99],[16,0.28,0.42,0.87,0.89,1.16,0.58],
    [16.27,2.18,-1.04,1.21,2.61,0.99,0.72],[17.44,0.82,-0.98,1.31,1.48,0.95],
    [17.99,0.18,-0.23,1.11,0.85,1.08,0.45],[18.02,2.79,-1.33,1.03,2.33,0.75],
    [14.82,3.22,-0.92,1.24,1.89,0.93],[13.78,3.48,-1.19,1.35,1.44,0.94],
    [12.1,4.86,-0.87,1.06,1.69,0.85],
  ]){
    rock(x,y,z,w,h,d,true);
    if(bloom)floweringLedges.push({x,y:y+0.89*h,z,r:bloom});
  }

  function skiff(){
    const g=group(8.49,0,23.224,-0.551);
    const hull=[[-3.26,0.16,0.746],[-2.73,0.59,0.446],[-1.86,0.874,0.326],
      [-0.31,0.958,0.284],[1.656,0.891,0.313],[2.689,0.631,0.406],[3.26,0.184,0.659]];
    const outline=hull.map(([z,r])=>[r,z]).concat(hull.map(([z,r])=>[-r,z]).reverse());
    slab(g,outline,0.217,0.454,shade);
    slab(g,outline.map(([x,z])=>[x*0.941,z*0.98]),0.269,0.079,teak);
    for(const s of [-1,1]) {
      for(let i=1;i<hull.length;i++){
        const [z,r,h]=hull[i-1],[v,q,k]=hull[i];
        for(let j=0;j<3;j++) {
          const f=j/2;
          link(g,[s*r,0.213+(h-0.213)*f,z],[s*q,0.213+(k-0.213)*f,v],0.119,0.171,j===2?teak:timber);
        }
        link(g,[s*r,h+0.064,z],[s*q,k+0.064,v],0.086,0.042,M.bronze);
      }
    }
    for(const z of [-3.26,3.26])box(0,0.521,z,0.383,0.545,0.156,timber,g);
    // Open skiff. The thwarts rest on the gunwales, with the oar in a
    // fork and a short lantern hook on the opposite side of the bow.
    for(const s of [-1,1])for(const i of [1,2,3]){
      const end=[2.97,2.82,2.45][i-1];
      box(s*i*0.196,0.27,0,0.014,0.005,end*2,timber,g);
    }
    for(const [z,r] of [[-1.65,0.88],[0.12,0.934],[1.72,0.88]]){
      box(0,0.364,z,r*1.94,0.189,0.156,timber,g);
      box(0,0.477,z,r*2.09,0.086,0.339,M.wood,g);
      for(const s of [-1,1])cylinder(s*r*0.84,0.524,z,0.026,0.026,0.012,M.bronze,g);
    }
    beam([-0.62,0.30,1.72],[-0.62,1.39,1.72],0.042,timber,g);
    beam([-0.62,1.36,1.72],[-0.62,1.36,2.22],0.042,timber,g);
    hang(g,-0.62,1.36,2.085,0.89);
    for(const z of [1.88,2.09])cylinder(0.81,0.487,z,0.032,0.04,0.215,timber,g);
    beam([-0.37,0.89,1.031],[2.27,-0.075,3.155],0.049,teak,g);
    link(g,[1.642,0.153,2.651],[2.36,-0.111,3.226],0.217,0.051,teak);
  }
  skiff();
  return floweringLedges;
}
