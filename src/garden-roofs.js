import * as THREE from 'three';
import { walkwaySections } from './walkway-layout.js';
import { mix } from './estate-layout.js';

// A single strip mesh per roof keeps the tile relief cheap at ground level.
function tiles(mesh,parent,material) {
  const positions=[];
  return {
    strip(a,b) {
      for(let i=1;i<a.length;i++)positions.push(...a[i-1],...b[i-1],...a[i],...a[i],...b[i-1],...b[i]);
    },
    finish(){
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      g.computeVertexNormals();
      return mesh(g,material,parent);
    },
  };
}

export function gardenRoofs({mesh,mat,cylinder,M},{link}) {
  const tile=mat('#35445e',{side:THREE.DoubleSide});
  const light=mat('#53637a',{side:THREE.DoubleSide});
  const edge=mat('#20283f',{side:THREE.DoubleSide});
  const copper=mat('#b67943',{side:THREE.DoubleSide});

  // Straight tile courses fan out to a concave skirt. The rise at the corners
  // is local to the last part of the eave, so the middle of each face reads flat.
  function canopy(parent,sides,radius,y,rise,top=0.08) {
    const skin=tiles(mesh,parent,tile),ribs=tiles(mesh,parent,light);
    const fascia=tiles(mesh,parent,edge),thread=tiles(mesh,parent,copper);
    const half=Math.PI/sides;
    const columns=2*Math.ceil(radius*Math.sin(half)/0.27);
    const lift=radius*0.152;
    for(let k=0;k<sides;k++) {
      const a=k*2*half,cs=Math.cos(a),sn=Math.sin(a);
      function point(u,t,h=0) {
        const r=radius*mix(top,1,t);
        const x=u*r*Math.sin(half),z=r*Math.cos(half);
        return [cs*x+sn*z,y+rise*Math.max(0,1-t)**1.68+lift*Math.abs(u)**3.85*t**3.2+h,cs*z-sn*x];
      }
      const section=(u,h)=>Array.from({length:9},(_,j)=>point(u,j/8,h));
      let prev;
      for(let i=0;i<=columns;i++) {
        const u=2*i/columns-1;
        const row=section(u,0);
        if(i)skin.strip(prev,row);
        if(i>0&&i<columns){
          const w=0.047/(radius*Math.sin(half));
          const cap=section(u,0.048);
          ribs.strip(section(u-w,0.002),cap);ribs.strip(cap,section(u+w,0.002));
        }
        prev=row;
      }
      const skirt=(t,h)=>Array.from({length:columns+1},(_,j)=>point(j*2/columns-1,t,h));
      fascia.strip(skirt(1,-0.161),skirt(1,0.063));
      thread.strip(skirt(1.004,-0.111),skirt(1.004,-0.073));
      fascia.strip(skirt(0.77,-0.105),skirt(1,-0.162));
      ribs.strip(skirt(0.973,0.047),skirt(1,0.061));
      const spine=section(1,0.079);
      for(let i=1;i<spine.length;i++)link(parent,spine[i-1],spine[i],0.17,0.163,M.roofDark);
      const [x,h,z]=spine.at(-1);
      cylinder(x,h+0.094,z,0.042,0.113,0.23,M.gold,parent);
      cylinder(x,h-0.239,z,0.03,0.03,0.26,M.bronze,parent);
      cylinder(x,h-0.404,z,0.07,0.119,0.153,M.gold,parent);
    }
    for(const batch of [skin,ribs,fascia,thread])batch.finish();
  }

  // Sweep one ridge around the bends, using exactly the same miter as the deck.
  function coveredWalk(parent,path,y) {
    const parts=walkwaySections(path,3.36);
    const skin=tiles(mesh,parent,tile),ribs=tiles(mesh,parent,light);
    const eave=t=>y+0.845*(1-Math.abs(t))**1.42+0.12*t**6;
    const profile=({left,right},h=0)=>Array.from({length:15},(_,j)=>{
      const t=j/7-1;
      return [mix(left[0],right[0],j/14),eave(t)+h,mix(left[1],right[1],j/14)];
    });
    for(let i=1;i<parts.length;i++){
      const a=parts[i-1],b=parts[i],p=profile(a),q=profile(b);
      skin.strip(p,q);
      for(const j of [0,7,14])link(parent,p[j],q[j],0.182,0.161,M.roofDark);
      for(const j of [0,14]){
        const down=pt=>[pt[0],pt[1]-0.087,pt[2]];
        link(parent,down(p[j]),down(q[j]),0.168,0.036,M.bronze);
      }
      const n=Math.ceil(Math.hypot(b.center[0]-a.center[0],b.center[1]-a.center[1])/0.266);
      for(let k=0;k<n;k++){
        const rib=(offset,h)=>p.map((v,j)=>[mix(v[0],q[j][0],(k+offset)/n),v[1]+h,mix(v[2],q[j][2],(k+offset)/n)]);
        ribs.strip(rib(0.29,0.004),rib(0.48,0.048));
        ribs.strip(rib(0.48,0.048),rib(0.66,0.004));
      }
    }
    for(const section of parts) {
      const p=profile(section,0.079);
      for(let i=1;i<p.length;i++)link(parent,p[i-1],p[i],0.12,0.12,M.roofDark);
    }
    skin.finish();ribs.finish();
  }
  return {canopy,coveredWalk};
}
