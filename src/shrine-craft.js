import * as THREE from 'three';

// A solid trim board swept through short vertical sections. The polygonal
// edges stay crisp even at the upturned corners of the eaves and torii.
function boardGeometry(sections) {
  const xyz=[],indices=[];
  for(const [x,y,z,w,h] of sections) {
    const i=xyz.length/3;
    xyz.push(x,y,z-w/2, x,y,z+w/2, x,y-h,z+w/2, x,y-h,z-w/2);
    if(i>0)for(let j=0;j<4;j++) {
      const a=i+j,b=i+(j+1)%4;
      indices.push(a-4,b-4,a, b-4,b,a);
    }
  }
  const i=xyz.length/3-4;
  indices.push(0,3,2,0,2,1, i,i+1,i+2,i,i+2,i+3);
  const shape=new THREE.BufferGeometry();
  shape.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  shape.setIndex(indices);
  const g=shape.toNonIndexed();
  g.computeVertexNormals();
  return g;
}

export function shrineCraft({mesh,box,beam,cylinder,M}) {
  function trim(parent,width,z,height,depth,thickness,material,segments=18) {
    const sections=Array.from({length:segments+1},(_,i)=>{
      const x=(i/segments-0.5)*width;
      return [x,height(x),z,depth,thickness];
    });
    return mesh(boardGeometry(sections),material,parent);
  }

  // Reuse the same five-petal mon on the gable, lanterns and offering box.
  function mon(parent,x,y,z,r,material=M.goldLight) {
    const group=new THREE.Group();parent.add(group);
    group.position.set(x,y,z);group.scale.setScalar(r);
    for(let i=0;i<5;i++) {
      const a=i*2*Math.PI/5;
      const petal=mesh(new THREE.IcosahedronGeometry(1,0),material,group);
      petal.position.set(-Math.sin(a)*0.57,Math.cos(a)*0.57,0);
      petal.scale.set(0.31,0.43,0.075);petal.rotation.z=a;
    }
    cylinder(0,0,0,0.15,0.15,0.09,material,group,8).rotation.x=Math.PI/2;
  }

  function roof(parent,width,depth,y,rise,kind='gallery') {
    const grand=kind==='hall',gable=grand||kind==='shrine';
    const overhang=gable?0:Math.min(width*0.36,depth*0.4);
    const count=20;
    const curve=x=>{
      const u=Math.min(1,Math.abs(x)*2/width);
      return y+rise*(1-u)**1.5+Math.min(0.155,rise*0.21)*u**7;
    };
    const point=(x,t)=>{
      const u=Math.abs(x)*2/width;
      const z=t*(depth/2-overhang*(1-u));
      return [x,curve(x)+Math.min(0.16,rise*0.23)*Math.abs(t)**6*u**3,z];
    };
    const pos=[],indices=[];
    const rows=Math.max(8,Math.round(depth/0.20)*2);
    for(let j=0;j<=rows;j++)for(let i=0;i<=count;i++) {
      pos.push(...point(width*(i/count-0.5),2*j/rows-1));
      if(j===rows||i===count)continue;
      const a=j*(count+1)+i;
      indices.push(a,a+count+1,a+1, a+1,a+count+1,a+count+2);
    }
    const surface=new THREE.BufferGeometry();
    surface.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    surface.setIndex(indices);
    const tiles=surface.toNonIndexed();tiles.computeVertexNormals();
    mesh(tiles,M.roof,parent);
    for(let j=0;j<=rows;j+=2) {
      const rib=Array.from({length:count+1},(_,i)=>{
        const [x,h,z]=point(width*(i/count-0.5),2*j/rows-1);
        return [x,h+0.026,z,0.047,0.044];
      });
      mesh(boardGeometry(rib),M.roofLight,parent);
    }
    for(const sign of [-1,1]) {
      const line=Array.from({length:count+1},(_,i)=>point(width*(i/count-0.5),sign));
      const z=sign*depth/2;
      if(!gable) {
        // Hipped end: each row of tiles converges on the short ridge.
        const end=[],faces=[];
        const peak=line[count/2];
        for(let j=0;j<=count;j++) {
          const t=2*j/count-1;
          const p=point(t*width/2,sign);
          const q=[p[0],curve(width/2)+Math.min(0.16,rise*0.23)*Math.abs(t)**3,z];
          end.push(...p,...q);
          if(j>0) {
            const a=(j-1)*2;
            faces.push(a,a+1,a+2,a+2,a+1,a+3);
          }
          if(j%2===0&&Math.abs(t)<1)beam(p,q,0.021,M.roofLight,parent);
        }
        const cap=new THREE.BufferGeometry();
        cap.setAttribute('position',new THREE.Float32BufferAttribute(end,3));cap.setIndex(faces);
        const hip=cap.toNonIndexed();hip.computeVertexNormals();
        mesh(hip,M.roof,parent);
        trim(parent,width,z,x=>curve(width/2)+Math.min(0.16,rise*0.23)*Math.abs(x*2/width)**3,0.10,0.115,M.roofDark);
        cylinder(...peak,0.055,0.08,0.17,M.gold,parent);
      }
      for(const [dy,w,h,material] of [
        [0.05,0.14,gable?0.15:0.085,M.roofDark],
        [gable?-0.015:0.075,0.151,grand?0.05:0.028,gable?M.gold:M.roofLight],
        ...(gable?[[-0.098,0.12,0.055,M.darkRed]]:[]),
      ])mesh(boardGeometry(line.map(([x,py,pz])=>[x,py+dy,pz,w,h])),material,parent);
      const eave=Array.from({length:rows+1},(_,i)=>{
        const [x,h,z]=point(sign*width/2,2*i/rows-1);
        return [z,h+0.027,-x,0.12,0.13];
      });
      const side=mesh(boardGeometry(eave),M.roofDark,parent);
      side.rotation.y=-Math.PI/2;
      for(let j=0;j<=rows;j+=2) {
        const [x,h,z]=point(sign*width/2,2*j/rows-1);
        cylinder(x+sign*0.063,h-0.026,z,0.048,0.048,0.025,M.roofLight,parent,8).rotation.z=Math.PI/2;
      }
    }
    const length=depth-2*overhang;
    box(0,y+rise+0.026,0,0.205,0.155,length+0.18,M.roofDark,parent);
    box(0,y+rise+0.111,0,0.14,0.035,length+0.22,grand?M.gold:M.roofLight,parent);
    for(const side of [-1,1]) {
      const z=side*(length/2+0.08);
      box(0,y+rise+0.066,z,0.235,0.225,0.09,M.gold,parent);
      box(0,y+rise+0.068,z+side*0.05,0.18,0.16,0.025,M.roofDark,parent);
      mon(parent,0,y+rise+0.066,z+side*0.07,0.07);
    }
  }

  function finials(parent,grand) {
    for(const z of [-1.27,1.27])for(const s of [-1,1]) {
      const arm=new THREE.Group();
      arm.position.set(0,3.82,z);
      arm.rotation.z=-s*0.72;
      parent.add(arm);
      const length=grand?0.99:0.78;
      box(0,0,0,0.10,length,0.12,M.wood,arm);
      box(0,length*0.38,0,0.112,0.25*length,0.13,M.gold,arm);
      box(0,length*0.31,0,0.114,0.025,0.135,M.goldLight,arm);
    }
    const count=grand?5:3;
    for(let i=0;i<count;i++) {
      const z=(i/(count-1)-0.5)*1.87;
      cylinder(0,3.79,z,0.082,0.082,0.65,M.wood,parent,10).rotation.z=Math.PI/2;
      for(const sign of [-1,1]) {
        cylinder(sign*0.285,3.79,z,0.09,0.09,0.129,M.gold,parent,10).rotation.z=Math.PI/2;
        cylinder(sign*0.353,3.79,z,0.057,0.057,0.018,M.bronze,parent,10).rotation.z=Math.PI/2;
      }
    }
  }

  // An ogee canopy projects over the offering box. Its timber brackets pick
  // up the beam at the front posts. Short indigo curtains frame the doorway.
  function portico(parent) {
    const curve=x=>2.295+0.30*Math.exp(-3.05*x*x)+0.065*(x/1.29)**6;
    for(let i=0;i<=9;i++) {
      const z=1.08+0.105*i;
      trim(parent,2.58,z,x=>curve(x)+(9-i)*0.027,0.122,0.065,i%2?M.roof:M.roofDark,24);
    }
    trim(parent,2.61,2.06,curve,0.095,0.15,M.darkRed,24);
    trim(parent,2.64,2.07,x=>curve(x)+0.034,0.12,0.055,M.roofDark,24);
    trim(parent,2.6,2.07,x=>curve(x)-0.046,0.119,0.028,M.gold,24);
    trim(parent,2.54,2.06,x=>curve(x)-0.14,0.095,0.024,M.goldLight,24);
    box(0,2.245,1.91,2.36,0.15,0.12,M.red,parent);
    box(0,2.16,1.91,2.38,0.029,0.13,M.gold,parent);
    for(const s of [-1,1]) {
      const x=s*1.08;
      box(x,2.18,1.44,0.12,0.14,1.13,M.red,parent);
      beam([s*0.84,1.84,0.96],[x,2.17,1.7],0.067,M.darkRed,parent);
      box(x,2.16,1.88,0.24,0.09,0.21,M.gold,parent);
      box(x,2.075,1.85,0.14,0.09,0.14,M.darkRed,parent);
      for(let i=0;i<2;i++){
        const px=s*(0.68+i*0.215);
        box(px,1.927,1.66,0.205,0.425,0.024,M.indigo,parent);
        box(px,1.755,1.677,0.205,0.017,0.014,M.goldLight,parent);
        mon(parent,px,1.924,1.683,0.081);
      }
    }
    const coin=cylinder(0,2.36,2.115,0.185,0.185,0.044,M.darkRed,parent,12);
    coin.rotation.x=Math.PI/2;
    mon(parent,0,2.36,2.147,0.144);
  }

  function paperLantern(parent,x,y,z) {
    const lantern=new THREE.Group();parent.add(lantern);lantern.position.set(x,y,z);
    const profile=[[-0.226,0.105],[-0.175,0.16],[-0.10,0.182],[0.1,0.182],[0.175,0.16],[0.226,0.105]];
    const shell=new THREE.LatheGeometry(profile.map(([h,r])=>new THREE.Vector2(r,h)),12);
    mesh(shell,M.glow,lantern);
    for(const s of [-1,1]) {
      cylinder(0,s*0.237,0,0.117,0.117,0.047,M.lacquer,lantern,12);
      cylinder(0,s*0.181,0,0.158,0.158,0.016,M.bronze,lantern,12);
      cylinder(0,s*0.127,0,0.18,0.18,0.009,M.straw,lantern,12);
      mon(lantern,0,0,s*0.183,0.104,M.darkRed);
    }
    cylinder(0,-0.28,0,0.041,0.041,0.04,M.gold,lantern);
    cylinder(0,-0.36,0,0.025,0.053,0.13,M.red,lantern);
    return lantern;
  }
  // Reserve the bulb-shaped bronze finials for the corner and end posts.
  const cap=new THREE.LatheGeometry([[0.063,0],[0.066,0.044],[0.049,0.057],
    [0.074,0.091],[0.066,0.124],[0.029,0.166],[0,0.213]].map(p=>new THREE.Vector2(...p)),8);
  const facetedCap=cap.toNonIndexed();
  facetedCap.computeVertexNormals();
  function giboshi(parent,x,y,z,scale=1) {
    const post=new THREE.Group();post.position.set(x,y,z);post.scale.setScalar(scale);parent.add(post);
    box(0,0.009,0,0.16,0.043,0.16,M.roofDark,post);
    mesh(facetedCap,M.bronze,post);
    cylinder(0,0.05,0,0.075,0.075,0.021,M.goldLight,post);
  }
  return {roof,trim,mon,portico,finials,paperLantern,giboshi};
}
