import { zigzag,westGallery,shoreWalk,pagoda,mix,randomStream } from './estate-layout.js';
import { walkwaySections } from './walkway-layout.js';
import { gardenRoofs } from './garden-roofs.js';

export function lakesideBuildings(kit,garden) {
  const {M,box,cylinder,roof,giboshi,mon}=kit;
  const {group,link,slab,lamp,hang,stone,pale,granite,wall,timber,teak,post,shade,lattice}=garden;
  const {canopy,coveredWalk}=gardenRoofs(kit,garden);
  const random=randomStream(95731);
  const lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
  const v=([x,z],y)=>[x,y,z];

  function pier(parent,x,z,wide=false) {
    const r=wide?0.198:0.134;
    cylinder(x,-1.37,z,r,r*1.18,2.58,shade,parent);
    cylinder(x,-0.36,z,r*1.22,r*1.22,0.097,M.bronze,parent);
    cylinder(x,-1.25,z,r*1.48,r*1.57,0.63,granite,parent);
  }

  function column(parent,x,z,h,r) {
    cylinder(x,h/2,z,r,r*1.068,h,post,parent,10);
    cylinder(x,0.105,z,r*1.41,r*1.62,0.208,stone,parent);
    cylinder(x,0.248,z,r*1.37,r*1.39,0.091,shade,parent);
    for(const level of [0.33,h-0.48,h-0.32])cylinder(x,level,z,r*1.09,r*1.09,0.052,M.gold,parent,10);
    for(let j=0;j<3;j++)box(x,h-0.222+0.125*j,z,r*(2.44+j*0.96),0.124,r*(2.44+j*0.96),j===1?teak:shade,parent);
  }

  function postLantern(x,z) {
    const g=group(x,shoreWalk+0.976,z);
    box(0,0.079,0,0.403,0.153,0.403,shade,g);
    box(0,0.338,0,0.311,0.379,0.311,M.glow,g);
    for(const side of [-1,1])for(const sign of [-1,1])box(side*0.17,0.336,sign*0.17,0.048,0.405,0.048,post,g);
    box(0,0.564,0,0.495,0.069,0.495,M.gold,g);
    cylinder(0,0.693,0,0.074,0.379,0.206,M.roofDark,g,4).rotation.y=Math.PI/4;
    cylinder(0,0.811,0,0.037,0.062,0.128,M.gold,g);
  }
  const lamps=walkwaySections(zigzag,1.73);
  for(const [corner,side] of [[1,'left'],[2,'right'],[3,'left'],[5,'left'],[6,'right'],[7,'left']]){
    postLantern(...lamps[corner][side]);
  }

  function handrail(parent,a,b,cols,includeEnd,lamps) {
    const d=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const count=Math.max(1,Math.ceil(d/(cols?2.91:2.1)));
    for(const [level,t,h,color] of [[0.145,0.115,0.135,timber],[0.688,0.1,0.078,post],[0.846,0.166,0.132,post],[0.914,0.178,0.032,shade]]){
      link(parent,v(a,level),v(b,level),t,h,color);
    }
    for(let i=0;i<=count;i++){
      if(i===count&&!includeEnd)break;
      const [x,z]=lerp(a,b,i/count);
      pier(parent,x,z);
      if(cols) {
        column(parent,x,z,3.31,0.111);
        if(lamps&&i===0){
          const mid=lerp(a,b,0.5/count);
          hang(parent,mid[0],3.035,mid[1],0.96);
        }
      } else {
        box(x,0.481,z,0.194,1.02,0.194,post,parent);
        box(x,0.138,z,0.238,0.258,0.238,shade,parent);
        if(i===0||i===count)giboshi(parent,x,0.994,z,1.32);
        else box(x,1.012,z,0.217,0.075,0.217,teak,parent);
      }
    }
    for(let i=0;i<count;i++)for(const s of [-1,1]){
      const [x,z]=lerp(a,b,(i+0.5+s*0.151)/count);
      box(x,0.43,z,0.067,0.482,0.067,timber,parent);
    }
    if(cols)for(const [level,height,color] of [[3.12,0.217,post],[3.28,0.15,teak],[2.871,0.07,M.gold]]){
      link(parent,v(a,level),v(b,level),0.199,height,color);
    }
  }

  function boardwalk(path,covered=false){
    const g=group(0,shoreWalk,0);
    const sections=walkwaySections(path,covered?2.29:1.99);
    const rails=walkwaySections(path,covered?1.99:1.73);
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1],b=sections[i];
      slab(g,[a.left,a.right,b.right,b.left],-0.053,0.2,shade);
      const d=Math.hypot(b.center[0]-a.center[0],b.center[1]-a.center[1]);
      const count=Math.ceil(d/0.278);
      for(let j=0;j<count;j++) {
        const t=(j+0.027)/count,u=(j+0.971)/count;
        slab(g,[lerp(a.left,b.left,t),lerp(a.right,b.right,t),lerp(a.right,b.right,u),lerp(a.left,b.left,u)],0,0.084,random()<0.2?timber:teak);
      }
      for(const side of ['left','right']) {
        const start=rails[i-1][side],end=rails[i][side];
        handrail(g,start,end,covered,i===sections.length-1,side==='left'||i%2===0);
        link(g,v(start,-0.236),v(end,-0.236),0.242,0.184,timber);
        const ratio=Math.min(0.68/Math.max(0.01,d),0.352);
        for(const [p,q] of [[start,end],[end,start]])link(g,v(p,-0.899),v(lerp(p,q,ratio),-0.244),0.104,0.142,teak);
      }
    }
    if(covered)coveredWalk(g,path,3.28);
  }
  boardwalk(westGallery,true);
  const [cx,cz]=zigzag[4];
  const apothem=2.447;
  // Terminate both halves flush with the octagon. The two open bays have no rails.
  boardwalk([...zigzag.slice(0,4),[cx,cz+apothem]]);
  boardwalk([[cx+apothem,cz],...zigzag.slice(5)]);

  function finial(g,h,scale=1) {
    const spire=group(0,h,0,0,scale,g);
    cylinder(0,0.193,0,0.162,0.423,0.423,M.roofDark,spire);
    cylinder(0,0.43,0,0.279,0.358,0.161,M.gold,spire);
    cylinder(0,0.602,0,0.21,0.151,0.196,M.bronze,spire);
    cylinder(0,0.81,0,0.074,0.253,0.276,M.goldLight,spire);
    cylinder(0,1.044,0,0.01,0.125,0.331,M.gold,spire);
  }

  function pavilion(x,z,scale,byShore=false){
    const g=group(x,shoreWalk,z,0,scale);
    const octagon=r=>Array.from({length:8},(_,i)=>{
      const a=(i-0.5)*Math.PI/4;
      return [Math.sin(a)*r,Math.cos(a)*r];
    });
    const edge=octagon(apothem/Math.cos(Math.PI/8));
    const ring=octagon(2.33);
    slab(g,edge,0.013,0.266,byShore?stone:teak);
    slab(g,octagon(2.67),-0.128,0.086,shade);
    slab(g,octagon(2.685),-0.137,0.03,M.gold);
    slab(g,octagon(2.55),-0.196,byShore?2.28:0.175,byShore?granite:timber);
    slab(g,octagon(1.588),0.023,0.044,byShore?pale:timber);
    slab(g,octagon(1.433),0.026,0.024,byShore?stone:teak);
    for(let i=0;i<8;i++){
      const a=ring[i],b=ring[(i+1)%8],mid=lerp(a,b,0.5);
      if(!byShore)pier(g,...a,true);
      column(g,...a,3.739,0.127);
      for(const [offset,height,color] of [[3.57,0.31,post],[3.327,0.101,M.gold],[3.271,0.078,shade],[3.815,0.154,shade]]) {
        link(g,v(a,offset),v(b,offset),0.216,height,color);
      }
      for(const sign of [0,1]){
        const pt=sign?a:b;
        link(g,v(pt,2.949),v(lerp(pt,mid,0.471),3.291),0.11,0.097,teak);
        link(g,v(pt,3.461),v(pt.map(k=>k*1.452),3.994),0.131,0.119,timber);
      }
      if(i%2===1&&i!==5)hang(g,mid[0],3.298,mid[1],byShore?0.95:1.14);
      if(i===0||(!byShore&&i===2))continue;
      for(const h of [0.221,0.812,0.941])link(g,v(a,h),v(b,h),0.14,0.09,post);
      for(const t of [0.21,0.5,0.79]){
        const p=lerp(a,b,t);
        box(p[0],0.557,p[1],0.076,0.686,0.076,timber,g);
      }
      link(g,v(a,0.465),v(b,0.465),0.449,0.132,teak);
    }
    cylinder(0,3.891,0,2.76,2.76,0.176,shade,g,8).rotation.y=Math.PI/8;
    canopy(g,8,3.88,3.76,byShore?2.04:1.585);
    if(!byShore) {
      cylinder(0,5.181,0,1.106,1.26,1.33,post,g,8).rotation.y=Math.PI/8;
      cylinder(0,5.235,0,1.271,1.351,0.367,M.window,g,8).rotation.y=Math.PI/8;
      for(const p of octagon(1.351))cylinder(p[0],5.139,p[1],0.106,0.121,0.837,shade,g);
      cylinder(0,5.496,0,1.532,1.43,0.17,shade,g,8).rotation.y=Math.PI/8;
      canopy(g,8,2.33,5.531,1.317);
    }
    finial(g,byShore?5.738:6.76);
  }
  pavilion(cx,cz,1);
  pavilion(21.57,12,0.89,true);

  function panels(g,length,h,count,columns=true) {
    const step=length/count;
    box(0,h/2,0,length,h,0.166,wall,g);
    for(let i=0;i<count;i++){
      const x=(i+0.5)*step-length/2;
      box(x,h*0.559,0.095,step*0.819,h*0.685,0.155,shade,g);
      box(x,h*0.57,0.169,step*0.727,h*0.581,0.051,M.window,g);
      for(const s of [-1,0,1]) {
        box(x+s*step*0.179,h*0.57,0.207,0.046,h*0.59,0.046,lattice,g);
        box(x,h*(0.57+s*0.148),0.205,step*0.735,0.041,0.044,lattice,g);
      }
      if(columns)column(g,x-step/2,0.139,h,0.099);
    }
    for(const y of [0.149,h-0.153])box(0,y,0.102,length+0.164,0.235,0.238,post,g);
  }

  function teaRoom(){
    const g=group(-18,shoreWalk,22.55);
    box(0,-0.583,0,7.28,1.911,4.966,granite,g);
    box(0,0.362,0,7.45,0.196,5.16,stone,g);
    box(0,0.525,0,7.34,0.133,5.06,timber,g);
    for(let i=0;i<3;i++){
      const top=(3-i)*0.187;
      box(0,top/2,2.618+i*0.351,2.98,top,0.366,pale,g);
    }
    for(const side of [-1,1]){
      panels(group(side*3,0.589,-0.32,side*Math.PI/2,1,g),3.11,2.745,2);
      const wing=group(side*2.184,0.589,1.23,0,1,g);
      panels(wing,1.661,2.745,1);
      for(const x of [side*1.404,side*3.15]){
        column(g,x,2.165,3.47,0.123);
        hang(g,x-side*0.38,3.32,2.269,1.14);
      }
      box(side*2.172,3.181,2.181,1.966,0.186,0.25,timber,g);
      for(const y of [0.814,1.446])box(side*2.238,y,2.181,1.868,0.131,0.128,post,g);
    }
    panels(group(0,0.589,-1.874,Math.PI,1,g),6,2.745,4);
    box(0,1.95,1.218,2.733,2.73,0.188,shade,g);
    for(let i=-6;i<=6;i++){
      box(i*0.184,1.944,1.34,0.098,2.583,0.107,i===0?post:teak,g);
        if(i%2)box(i*0.184,1.944,1.28,0.18,1.24,0.057,M.window,g);
    }
    for(const s of [-1,1])mon(g,s*0.184,1.693,1.391,0.121);
    box(0,3.391,0,7.859,0.263,5.48,shade,g);
    box(0,3.18,2.195,3.329,0.215,0.139,post,g);
    roof(group(0,0,0,Math.PI/2,1,g),6.39,8.98,3.427,1.955);
    for(const side of [-1,1])lamp(-18+side*3.067,shoreWalk,25.797,1.276);
  }
  teaRoom();

  function tower(){
    const g=group(pagoda[0],13.763,pagoda[1],0,0.845);
    box(0,-0.528,0,6.574,1.127,5.9,granite,g);
    box(0,0.064,0,6.65,0.256,5.965,pale,g);
    for(let level=0;level<3;level++){
      const width=4.617-0.572*level,h=level===0?3.724:3.31;
      const storey=group(0,level===0?0.19:0.6+3.69*level,0,0,1,g);
      if(level>0) {
        box(0,0.165,0,width+1.022,0.351,width+1.022,shade,storey);
        box(0,0.29,0,width+1.059,0.057,width+1.059,M.gold,storey);
      }
      for(let i=0;i<4;i++){
        const face=group(0,0,0,i*Math.PI/2,1,storey);
        const f=group(0,0,width/2,0,1,face);
        panels(f,width,h,3,false);
        for(const s of [-1,1]){
          column(f,s*width/6,0.235,h,0.141);
          for(const j of [0,1,2])box(s*width/6,h-0.573+j*0.194,0.293+j*0.186,0.469+j*0.174,0.212,0.606,j===1?M.gold:post,f);
          if(!level)hang(f,s*width*0.349,h-0.21,0.73,1.454);
        }
        column(f,width/2+0.147,0.147,h,0.159);
        if(level>0) {
          for(const y of [0.72,1.11])box(0,y,0.439,width+0.843,0.107,0.121,M.red,f);
          for(let k=-3;k<=3;k++)box(k*(width+0.819)/6,0.742,0.441,0.089,0.974,0.118,M.darkRed,f);
        }
        box(0,h-0.04,0.463,width+2.11,0.271,0.22,M.red,f);
        mon(f,0,h-0.056,0.583,0.114);
      }
      box(0,h+0.072,0,width+1.85,0.224,width+1.85,shade,storey);
      canopy(storey,4,(width+3.601)*Math.SQRT1_2,h+0.103,level===2?2.48:2.146,level===2?0.069:0.292);
    }
    const spire=group(0,13.768,0,0,1,g);
    cylinder(0,1.451,0,0.053,0.17,3.78,M.gold,spire);
    cylinder(0,0.003,0,0.263,0.489,0.631,M.roofDark,spire);
    for(let i=0;i<7;i++)cylinder(0,0.381+0.305*i,0,0.116,0.459-i*0.042,0.213,M.goldLight,spire);
    finial(spire,2.71,0.642);
  }
  tower();
}
