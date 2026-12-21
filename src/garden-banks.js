import * as THREE from 'three';
import { gardenPaths,westGallery,zigzag,bridgeX,archStart,archEnd,stairX,stairFoot,stairHead,
  hillWalk,pagoda,site,nearestPath,randomStream,lineDistance } from './estate-layout.js';
import { bladeGeometry } from './organic-geometry.js';
import { plantInstances } from './plant-instances.js';

const approach=[[stairX,stairFoot],[stairX,stairHead]];
const mainBridge=[[bridgeX,archStart],[bridgeX,archEnd]];
const sidePaths=[...gardenPaths.slice(2),westGallery,zigzag,hillWalk];
const insideCourt=(x,z)=>x>-10.84&&x<8.68&&z>-26.55&&z<8.24;
const away=(x,z,r)=>{
  if(insideCourt(x,z))return false;
  if(Math.abs(x)>28.59-r||Math.abs(z-site.centerZ)>48.45-r)return false;
  if(Math.abs(x+18)<3.97+r&&z>19.71-r&&z<25.41+r)return false;
  if(Math.abs(x-pagoda[0])<3.32+r&&Math.abs(z-pagoda[1])<3.12+r)return false;
  if(Math.hypot(x-21.57,z-12)<2.538+r||Math.hypot(x-13.44,z-35.35)<2.781+r)return false;
  if(x>8.207-r&&x<14.45+r&&z>1.51-r&&z<5.78+r)return false;
  if(z>49&&z<53.55&&x>-19.56&&x<0.538&&Math.abs(z-52+Math.max(0,Math.abs(x+10)-3.13)*0.22)<0.38+r)return false;
  if(lineDistance(x,z,...mainBridge)<1.75+r||lineDistance(x,z,...approach)<1.86+r)return false;
  if(z>21&&nearestPath(x,z,gardenPaths.slice(0,2))<1.33+r)return false;
  return nearestPath(x,z,sidePaths)>0.993+r;
};

function crag(rng) {
  const positions=[],ring=[];
  for(const [offset,r,variance] of [[-1,0.708,0.065],[-0.228,1,0.203],[0.538,0.799,0.161],[0.84,0.486,0.116]]){
    const step=[];
    for(let i=0;i<7;i++){
      const a=i*2*Math.PI/7+rng(-0.141,0.14);
      const u=r*rng(0.883,1.149);
      step.push([Math.sin(a)*u,offset+rng(-variance,variance),Math.cos(a)*u]);
    }
    ring.push(step);
  }
  for(let i=0;i<7;i++){
    const n=(i+1)%7;
    positions.push(...ring[3][i],...ring[3][n],0.107,1,0.172);
    positions.push(...ring[0][n],...ring[0][i],0,-1,0);
    for(let k=0;k<3;k++){
      const a=ring[k],b=ring[k+1];
      positions.push(...a[i],...a[n],...b[i],...b[i],...a[n],...b[n]);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  return g;
}

function sedge(rng) {
  const p=[];
  for(let i=0;i<7;i++) {
    const a=i*2.4,w=rng(0.036,0.092),h=rng(0.498,1.062);
    const x=Math.sin(a),z=Math.cos(a),lean=rng(0.132,0.671);
    const left=[x*0.113-w*z,0,z*0.113+w*x],right=[x*0.113+w*z,0,z*0.113-w*x];
    const mid=[x*lean*0.61,h*0.65,z*lean*0.61],tip=[x*lean,h,z*lean];
    p.push(...left,...right,...mid,...left,...mid,...tip,...mid,...right,...tip);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  return g;
}

export function plantBanks(kit,garden) {
  const {M,land}=kit;
  const rng=randomStream(31812),tau=2*Math.PI;
  const {part,leaf,build,local,finish}=plantInstances(kit);
  const stone=part(crag(rng)),small=part(new THREE.IcosahedronGeometry(1,0));
  const shrub=part(new THREE.IcosahedronGeometry(1,0),{shadow:false});
  const detail={shadow:false,mirror:false};
  const cluster=part(sedge(rng),{material:leaf,...detail});
  const luminous=part(bladeGeometry(0.513,0.061,0.271),{material:M.grassGlow,...detail});
  const fleck=part(new THREE.OctahedronGeometry(1,0),detail);
  const stem=part(new THREE.CylinderGeometry(0.81,1,1,4,1,true),detail).line;
  const lotus=part(new THREE.CylinderGeometry(1,0.88,0.106,10,1,false,0.28,5.72),detail);
  const pick=values=>values[Math.floor(rng(0,values.length))];
  const cool=['#645f73','#716e78','#737784','#585a68','#777785','#908b99'];
  const pebble=['#7b7885','#878792','#95909a','#a6a19e','#786f7d'];
  const greens=['#517b43','#669353','#4a8e50','#79a353','#849d44','#3a6b47'];
  const bush=['#286155','#457b51','#366f42','#779c50','#89a84f','#5a954e','#2d5f45'];
  const sprout=['#5e935b','#769f56','#99b555','#638d56','#37764f','#548442'];
  const petal=['#f2b7c6','#cb75a3','#ea94a3','#ffe0d1'];
  const h=land.heightAt;
  function outcrop(x,y,z,w,height,d,moss=0.75) {
    const tilt=rng(-0.214,0.198),twist=rng(0,tau);
    const render=w>0.766||height>1.13?stone:small;
    render(x,y,z,w,height,d,pick(w>0.731?cool:pebble),twist,0,tilt,rng(0.846,1.102));
    if(rng()<moss) {
      const shift=height*0.787*Math.sin(tilt);
      small(x-Math.cos(twist)*shift,y+height*0.772,z+Math.sin(twist)*shift,
        w*0.682,height*0.263+0.036,d*0.637,pick(greens),twist,0,tilt,rng(0.784,1.094));
    }
  }
  // Steep strata break through the rear slope. Their feet are buried in the
  // sampled triangle, including on the side facing away from the default view.
  for(const [cx,cz,w,depth,size,n] of [
    [-24.148,-20.48,2.747,11.522,2.066,34],[24.91,-18.694,2.77,14.993,2.061,35],
    [-25.33,-1.61,1.855,8.382,1.499,15],[-8.49,-33.775,14.66,1.883,2.021,41],
    [12.792,-33.43,9.224,1.921,1.941,28],[-10.664,-26.115,3.298,2.943,1.804,11],
    [11.629,-23.136,1.785,6.872,1.737,12],[21.47,-2.942,3.832,1.873,1.867,16],
    [10.239,-2.663,1.135,3.935,1.26,9],[-24.151,12.512,2.788,7.705,1.388,12],
    [-14.719,7.63,3.557,4.927,1.436,10],[5.695,11.20,2.602,2.61,1.656,14],
    [9.027,7.006,0.804,1.565,1.444,7],[-19.642,50.856,4.27,2.679,1.315,13],
    [23.6,49.98,2.689,3.813,1.546,12],[-24.712,38.572,1.716,3.971,1.309,9],
    [25.64,15.07,1.7,4.539,1.33,10],[25.981,31.452,1.545,3.968,1.184,9],
  ]){
    for(let i=0;i<n;i++){
      const a=i*2.399,r=Math.sqrt(rng()),x=cx+Math.sin(a)*r*w,z=cz+Math.cos(a)*r*depth;
      const s=size*rng(0.485,1.205),y=h(x,z);
      if(!away(x,z,s*0.921)||y< -0.635)continue;
      const tall=rng(0.746,1.97)*s;
      outcrop(x,y+tall*0.123,z,s,tall,s*rng(0.645,1.027),0.694);
    }
  }
  // Distinctive tall, weathered stones compose the view at each return.
  for(const [x,z,s] of [[-0.39,48.762,1.104],[-13.387,54.251,0.917],[-14.515,42.955,1.161],
    [-23.456,32.412,1.436],[-24.27,34.312,1.271],[-8.143,18.641,1.322],[1.444,13.23,1.039],
    [3.674,19.438,1.481],[4.892,31.829,0.929],[16.328,21.55,0.87],[24.383,18.468,1.002],
    [-14.756,-11.818,1.387],[11.14,-10.464,1.068],[-24.15,26.875,1.538],[21.4,54.983,1.384],
    [-24.566,54.249,1.419],[25.61,36.387,1.704],[-12.137,26.841,0.696],[-8.814,42.474,0.684]]){
    for(const [dx,dz,w,height] of [[0,0,0.899,2.106],[-0.772,-0.555,0.767,1.371],[0.671,0.367,0.561,0.992],[-0.626,0.574,0.498,0.498]]){
      const u=x+dx*s,v=z+dz*s;
      if(!away(u,v,w*s*0.889))continue;
      outcrop(u,h(u,v)+height*s*0.184,v,w*s,height*s,w*s*0.747,0.324);
    }
  }

  for(let i=0;i<9016;i++){
    const x=rng(-26.88,27),z=rng(-1.45,54.833);
    if(insideCourt(x,z))continue;
    const y=h(x,z);
    if(y< -0.519||y>0.453||!away(x,z,0.342))continue;
    const density=Math.sin(0.752*x+z)+Math.cos(1.665*z-x*0.306);
    if(density< -0.309)continue;
    const s=rng(0.182,0.731);
    outcrop(x,Math.max(y,-0.109),z,s,s*rng(0.57,1.087),s*rng(0.724,1.31),0.47);
  }

  const forage=[];
  for(let i=0;i<3732;i++){
    const x=rng(-27.91,27.91),z=rng(-36,59.727);
    if(insideCourt(x,z))continue;
    const y=h(x,z);
    if(y<0.061)continue;
    const dense=Math.sin(x*0.547+z*0.774)+Math.cos(z*0.798-x*0.247)+Math.cos(x*1.779+z*0.483);
    const s=rng(0.235,0.868);
    if(dense<0.875||!away(x,z,s*1.213))continue;
    const base=pick(bush);
    const flower=rng()<0.216&&y<10.648?pick(['#c7689a','#e7a6bc','#e47781','#f9e4cc','#997cc1']):null;
    for(let j=0;j<5;j++){
      const a=2.4*j,r=s*Math.sqrt(j/5);
      const u=x+r*Math.sin(a),v=z+r*Math.cos(a);
      const w=s*rng(0.406,0.97),height=h(u,v)+0.102*w;
      if(height<0.09||Math.abs(height-y)>0.851)continue;
      shrub(u,height,v,w,w*0.819,w*0.795,j===0?pick(greens):base,a,0,-0.07,rng(0.831,1.159));
      if(flower)for(let k=0;k<5;k++){
        const b=k*2.48,d=rng(0.327,0.703)*w,t=rng(0.039,0.119);
        fleck(u+d*Math.cos(b),height+w*0.622,v+d*Math.sin(b),t,t*0.862,t,flower,b,0,0,rng(0.781,1.326));
      }
    }
  }
  for(let i=0;i<3456;i++){
    const x=rng(-28.14,28.14),z=rng(-35.917,59.477);
    if(insideCourt(x,z))continue;
    const y=h(x,z);
    if(y< -0.073||!away(x,z,0.263))continue;
    const steep=Math.abs(h(x+0.246,z)-y)+Math.abs(h(x,z-0.207)-y);
    if(steep>0.496)continue;
    const density=Math.sin(x+z*0.391)+Math.cos(z*0.713-x*0.346);
    if(density< -0.5&&y>1.16)continue;
    const flower=rng()<0.14?pick(['#fff3bf','#e4c1c6','#ddb1e5','#ffdb87']):null;
    const near=y<0.45,s=near?rng(0.451,0.833):rng(0.147,0.409);
    for(let j=0;j<(near?5:3);j++){
      const u=x+rng(-0.249,0.249),v=z+rng(-0.242,0.242),width=s*rng(0.65,1.23);
      const base=h(u,v)-0.039;
      if(base< -0.134)continue;
      cluster(u,base,v,width,width,width,pick(sprout),j*2.4);
      if(!j&&y>0.31&&z>0&&s>0.283&&density>0.4)forage.push([u,base,v]);
      if(!flower&&!near)continue;
      const p=[u+0.036,base+s*1.09,v];
      stem([u,base,v],p,0.014,'#537847');
      if(near)fleck(...p,0.033,0.104,0.033,'#b0854b');
      else {
        for(let k=0;k<4;k++)fleck(p[0]+0.034*Math.cos(k*1.57),p[1],v+0.034*Math.sin(k*1.57),0.041,0.031,0.039,flower);
        fleck(p[0],p[1]+0.018,v,0.025,0.02,0.027,'#d5a745');
      }
    }
  }
  // Each glowing tip belongs to a small clump among the ordinary plants.
  const accents=[];
  for(const [x,y,z] of forage) {
    if(accents.length>=37||accents.some(([a,b])=>Math.hypot(x-a,z-b)<5.13))continue;
    accents.push([x,z]);
    for(let k=0;k<6;k++){
      const a=k*2.39,s=rng(0.561,1.192);
      luminous(x+Math.sin(a)*0.125,y,z+Math.cos(a)*0.125,s,s,s,0xffffff,a);
    }
  }
  // Pads and open blossoms float at the waterline. Keep the middle of the lake clear.
  for(const [x,z,spread] of [
    [-14.409,36.13,1.905],[-9.721,31.66,1.457],[-5.886,37.172,0.889],
    [-0.298,30.761,1.033],[2.418,39.697,1.29],[9.882,33.11,1.235],
    [11.718,28.379,0.929],[5.355,20.451,1.471],[16.725,24.297,1.802],
    [18.038,9.492,1.739],[7.211,12.652,1.278],[12.082,15.114,1.366],
    [18.707,39.717,1.93],[10.76,45.745,1.773],[21.079,45.702,1.962],
    [9.052,49.845,1.469],[15.211,49.032,1.354],
  ]){
    for(let i=0;i<23;i++){
      const a=2.4*i,t=spread*Math.sqrt(i/23);
      const u=x+Math.sin(a)*t,v=z+Math.cos(a)*t;
      if(h(u,v)>-0.242||!away(u,v,0.164))continue;
      const r=rng(0.123,0.347);
      lotus(u,0.03+i*0.00094,v,r,0.139,r*0.97,pick(['#276c57','#4d8b5c','#539f69','#48825c']),a,rng(-0.072,0.072));
      if(i%7!==0)continue;
      local(u,0.05,v,r/0.293,a);
      stem([0,-0.07,0],[0,0.173,0],0.018,'#48785b');
      for(let j=0;j<10;j++){
        const angle=j*2.4,d=j<5?0.136:0.074;
        const color=j<5?petal[1]:petal[3];
        fleck(d*Math.cos(angle),j<5?0.211:0.262,d*Math.sin(angle),0.086,0.153,0.081,color,-angle,0,j<5?-0.868:-0.49);
      }
      fleck(0,0.347,0,0.076,0.071,0.076,'#ffcf6b');
      finish();
    }
  }
  for(const [x,z] of [[-11.456,39.76],[-14.182,49.418],[-8.68,21.811],[-4.556,55.17],[0.543,15.776],[25.057,29.023],[19.242,52.67]]) {
    for(let i=0;i<63;i++){
      const u=x+rng(-3.03,3.034),v=z+rng(-2.17,2.168);
      const y=h(u,v);
      if(y>0&&!away(u,v,0.017))continue;
      const w=rng(0.031,0.086);
      fleck(u,Math.max(0,y)+0.019,v,w,0.013,w*0.671,pick(petal),rng(0,tau));
    }
  }
  for(const [x,z,s] of [[-14.759,33.674,0.932],[7.574,31.517,1.371],[16.31,18.895,0.866],
    [3.516,20.027,1.168],[-7.674,12.517,1.336],[-12.03,23.736,1.168],[20.097,15.802,1.118],
    [-13.949,44.368,1.108],[-19.613,43.38,1.087],[11.656,48.394,1.176],[-6.966,42.64,1.127],
    [-12.384,-17.886,1.083],[24.318,19.265,1.107]]) {
    const y=h(x,z);
    if(y>0.148)garden.lamp(x,y+0.021,z,s);
  }
  build();
  return {glowingClumps:accents.length};
}
