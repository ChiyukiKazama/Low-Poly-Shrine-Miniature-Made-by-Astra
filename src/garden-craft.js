import * as THREE from 'three';
import { portalX,bridgeX,archStart,archEnd,stoneBridgeTop,shoreWalk,stairX,stairFoot,
  stairHead,stairHeight,stairSurface,gardenPaths,hillWalk,hillTrailY,randomStream,mix } from './estate-layout.js';
import { walkwaySections } from './walkway-layout.js';

// Model in estate units. Porches, bridge abutments and walks share the waterline datum.
export function gardenCraft({estate,M,mat,mesh,box,cylinder,beam,land,roof,paperLantern,mon,torii,lantern}) {
  const rng=randomStream(3791);
  const stone=mat('#b4ada4'),pale=mat('#cac2af'),granite=mat('#8a8990'),dark=mat('#524b55');
  const wall=mat('#efe5cf'),tile=mat('#34455b'),ridge=mat('#506378'),timber=mat('#74483d'),teak=mat('#93604a');
  const post=mat('#803e33'),shade=mat('#43313a'),lattice=mat('#5a3635');
  const group=(x,y,z,angle=0,s=1,parent=estate)=>{
    const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=angle;g.scale.setScalar(s);parent.add(g);return g;
  };
  const attach=(g,x,y,z,s,angle=0)=>{
    estate.add(g);g.position.set(x,y,z);g.scale.setScalar(s);g.rotation.y=angle;
    return g;
  };
  function link(parent,a,b,w,d,m) {
    const v=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const member=box(a[0]+v.x/2,a[1]+v.y/2,a[2]+v.z/2,w,d,v.length()+0.015,m,parent);
    member.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),v.normalize());
    return member;
  }
  function slab(parent,corners,top,depth,material) {
    const shape=new THREE.Shape(corners.map(([x,z])=>new THREE.Vector2(x,-z)));
    const geom=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false});
    geom.rotateX(-Math.PI/2);
    const piece=mesh(geom,material,parent);
    piece.position.y=top-depth;
    return piece;
  }
  function flatFace(parent,outline,z,d,material) {
    const shape=new THREE.Shape(outline.map(p=>new THREE.Vector2(...p)));
    const obj=mesh(new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}),material,parent);
    obj.position.z=z-d/2;
    return obj;
  }
  function lamp(x,y,z,s=1.4) {
    const g=attach(lantern(0,0,0),x,y,z,s);
    const reach=s*0.277;
    const soil=Math.min(...[-reach,0,reach].flatMap(u=>[-reach,0,reach].map(v=>land.heightAt(x+u,z+v))));
    const depth=Math.max(0.23,(y-soil+0.138)/s);
    box(0,-depth/2-0.047,0,0.511,depth,0.511,granite,g);
  }
  function hang(parent,x,y,z,size=1) {
    const top=group(x,y,z,0,size,parent);
    cylinder(0,-0.158,0,0.016,0.016,0.315,M.gold,top);
    const shade=paperLantern(top,0,-0.54,0);
    shade.scale.set(1.2,1.08,1.2);
  }

  const between=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
  function pave(points,width,localHeight) {
    const sections=walkwaySections(points,width);
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1],b=sections[i];
      const top=localHeight(i);
      const joints=width>2?(i%3===0?[0,0.31,0.75,1]:i%3===1?[0,0.52,1]:[0,0.22,0.64,1]):i%2?[0,0.46,1]:[0,1];
      for(let k=1;k<joints.length;k++){
        const row=(t,u)=>between(between(a.left,b.left,t),between(a.right,b.right,t),u);
        const l=joints[k-1]+0.005,r=joints[k]-0.005;
        const corners=[row(0.014,l),row(0.014,r),row(0.985,r),row(0.985,l)];
        const base=Math.min(...corners.map(p=>land.heightAt(...p)));
        slab(estate,corners,top,Math.max(0.24,top-base+0.06),rng()<0.19?granite:i%4===0?pale:stone);
      }
    }
  }
  // Side paths run underneath the main flags at junctions, avoiding coplanar seams.
  gardenPaths.forEach((path,i)=>pave(path,i<2?2.56:1.65,()=>shoreWalk-(i<2?0:0.016)));
  pave(hillWalk,1.58,hillTrailY);

  // Two short flights hug the contour, with sawn coping blocks at their sides.
  const height=stairHeight-shoreWalk;
  const run=stairFoot-stairHead;
  const n=14,step=run*0.445/n;
  for(const flight of [0,1]) {
    const start=stairFoot-flight*run*0.555;
    for(let i=0;i<n;i++) {
      const z=start-(i+0.5)*step,top=shoreWalk+height/2*(flight+(i+1)/n);
      box(stairX,top-0.389,z,3.14,0.77,step+0.015,granite,estate);
      box(stairX,top-0.049,z+0.018,3.16,0.098,step+0.057,i%5===2?stone:pale,estate);
      for(const s of [-1,1])box(stairX+s*1.62,top-0.254,z,0.27,0.78,step+0.009,stone,estate);
    }
    for(const s of [-1,1]){
      const x=stairX+s*1.62;
      link(estate,[x,stairSurface(start)+0.348,start],[x,stairSurface(start-n*step)+0.348,start-n*step],0.34,0.166,pale);
    }
  }
  const midZ=stairFoot-run*0.5;
  box(stairX,stairSurface(midZ)-0.29,midZ,3.46,0.58,run*0.11+0.02,stone,estate);
  for(const side of [-1,1]){
    for(const z of [stairFoot+0.21,midZ,stairHead-0.15]){
      const x=stairX+side*(z===midZ?2.48:2.01);
      const y=stairSurface(z);
      if(z===midZ) {
        box(x,y-0.52,z,0.81,1.04,0.81,granite,estate);
      }else lamp(x,y,z,1.45);
    }
  }
  attach(torii(0,0,0),stairX,stairSurface(midZ),midZ,1.86);
  for(const [x,z] of [[-12.45,56.8],[-8.53,56.8],[-16.26,47.42],[-2.38,24.52],[-7.5,25.2],[2.9,44.55],[22.78,26.41],[-15.3,-16.94]]) {
    lamp(x,land.heightAt(x,z)+0.08,z,1.25);
  }

  function moonWall(){
    const g=group(portalX,shoreWalk,52);
    const r=2.31,center=2.06,half=Math.sqrt(r*r-center*center);
    // A genuine circular opening cut right through the wall and down to the threshold.
    const arch=Math.asin(center/r),span=Math.PI+arch*2;
    const pts=[[-3.13,-0.55],[-3.13,4.93],[3.13,4.93],[3.13,-0.55],[half,-0.55]];
    for(let i=0;i<=44;i++){
      const a=span*i/44-arch;
      pts.push([r*Math.cos(a),center+r*Math.sin(a)]);
    }
    pts.push([-half,-0.55]);
    flatFace(g,pts,0,0.39,wall);
    for(let i=0;i<44;i++) {
      const a=span*i/44-arch,b=span*(i+1)/44-arch;
      const ring=(t,d)=>[d*Math.cos(t),center+d*Math.sin(t)];
      flatFace(g,[ring(a,r-0.04),ring(a,r+0.195),ring(b,r+0.195),ring(b,r-0.04)],0,0.516,i%4===2?ridge:tile);
    }
    for(const s of [-1,1]) {
      box(s*2.216,0.184,0,1.864,0.368,0.46,granite,g);
      // Deep side lights with fretwork occupy the lower return walls.
      const wing=group(s*3.13,0,0,s*0.22,1,g);
      const w=s<0?6.1:7.2;
      box(s*w/2,0.456,0,w,1.59,0.32,wall,wing);
      box(s*w/2,3.206,0,w,0.80,0.32,wall,wing);
      box(s*w/2,0.136,0,w,0.385,0.395,granite,wing);
      for(let j=0;j<3;j++) {
        const cx=s*w*(j+0.5)/3;
        const d=w/3,opening=1.29;
        for(const sign of [-1,1])box(cx+sign*(d+opening)/4,2.025,0,(d-opening)/2,1.58,0.32,wall,wing);
        box(cx,2.024,0,1.39,0.086,0.186,dark,wing);
        for(const side of [-1,1]) {
          box(cx+side*0.655,2.024,0,0.089,1.63,0.39,tile,wing);
          box(cx,2.024+side*0.79,0,1.39,0.08,0.39,tile,wing);
          box(cx+side*0.316,2.024,0,0.058,1.53,0.097,lattice,wing);
          box(cx,2.024+side*0.379,0,1.27,0.05,0.09,lattice,wing);
        }
        box(cx,2.02,0,0.57,0.57,0.08,lattice,wing).rotation.z=Math.PI/4;
        box(cx,2.02,0,0.42,0.42,0.086,wall,wing).rotation.z=Math.PI/4;
      }
      box(s*w/2,3.615,0,w+0.14,0.16,0.72,tile,wing);
      box(s*w/2,3.75,0,w+0.14,0.14,0.3,ridge,wing);
      for(let i=0;i<=Math.floor(w/0.276);i++) {
        const x=s*i*0.276;
        beam([x,3.67,-0.38],[x,3.67,0.38],0.054,ridge,wing);
      }
      for(const x of [0,s*w])box(x,1.62,0,0.287,3.97,0.53,wall,wing);
      for(const z of [-0.51,0.51])hang(g,s*2.89,4.78,z,1.26);
      box(s*2.91,2.41,0,0.16,4.94,0.558,post,g);
    }
    roof(g,7.31,1.61,4.72,0.68);
    box(0,4.73,0,6.62,0.2,0.74,shade,g);
    for(const sign of [-1,1]) {
      box(0,4.677,sign*0.45,1.46,0.466,0.123,M.gold,g);
      box(0,4.677,sign*0.514,1.383,0.395,0.076,shade,g);
      mon(g,0,4.677,sign*0.57,0.206);
      for(const s of [-1,1])box(s*0.427,4.677,sign*0.56,0.351,0.024,0.021,M.goldLight,g);
    }
  }
  moonWall();

  // A single arch, built of individual voussoirs with a hollow centre.
  function stoneBridge(){
    const length=archStart-archEnd;
    const g=group(bridgeX,0,(archStart+archEnd)/2,Math.PI/2);
    const walk=x=>stoneBridgeTop((archStart+archEnd)/2-x);
    const soffit=x=>-0.19+2.52*Math.sqrt(Math.max(0,1-(x/4.96)**2));
    const n=30;
    for(let i=0;i<n;i++) {
      const a=length*(i/n-0.5),b=length*((i+1)/n-0.5),h=walk(a),k=walk(b);
      const left=soffit(a),right=soffit(b);
      flatFace(g,[[a,left],[a,h-0.088],[b,k-0.088],[b,right]],0,2.87,i%5===1?stone:granite);
      flatFace(g,[[a,h-0.146],[a,h],[b,k],[b,k-0.146]],0,3.205,i%3===0?stone:pale);
      for(const side of [-1,1]){
        flatFace(g,[[a,left-0.052],[a,left+0.26],[b,right+0.26],[b,right-0.052]],side*1.468,0.125,i%4===0?stone:pale);
        flatFace(g,[[a,h],[a,h+0.17],[b,k+0.17],[b,k]],side*1.43,0.303,stone);
      }
    }
    for(const s of [-1,1]) {
      for(const x of [-5.24,5.24])box(x,0.01,s*1.39,0.83,2.27,0.5,granite,g);
      for(let i=0;i<=10;i++) {
        const x=length*(i/10-0.5),y=walk(x),z=s*1.426;
        box(x,y+0.622,z,0.206,1.249,0.22,stone,g);
        box(x,y+1.21,z,0.302,0.116,0.302,pale,g);
        cylinder(x,y+1.323,z,0.069,0.142,0.153,stone,g);
        if(i===10)continue;
        const next=x+length/10;
        for(const [offset,thickness] of [[0.45,0.108],[0.998,0.152]])link(g,[x,y+offset,z],[next,walk(next)+offset,z],0.168,thickness,pale);
      }
    }
    for(const z of [archStart+0.46,archEnd-0.46])for(const s of [-1,1])lamp(bridgeX+s*1.98,shoreWalk,z,1.32);
  }
  stoneBridge();

  return {group,link,slab,flatFace,lamp,hang,stone,pale,granite,dark,wall,tile,ridge,timber,teak,post,shade,lattice};
}
