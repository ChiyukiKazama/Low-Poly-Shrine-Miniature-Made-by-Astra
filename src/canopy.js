import * as THREE from 'three';

// Keep the wooded slopes a deeper rose than the flowering trees by the water.
// Each row runs from the underside of a bough to its sunlit tips.
export const treeColors={
  cedar:  ['#783e58','#904867','#aa597a','#c77193'],
  pine:   ['#ad547a','#c46d91','#de8fa9','#f1adc4'],
  willow: ['#aa557c','#be688c','#dd86a1','#f1a4c0','#ffccdf'],
  azalea: ['#8a395c','#b24873','#da618b','#f191ab','#ffc6cf'],
  cherry: ['#9d5274','#be6888','#db84a2','#f0a6be','#ffd1dc'],
  plum:   ['#b54e72','#d66187','#e786a2','#fba6bb','#ffccda'],
  snow:   ['#b66e96','#ce8fb0','#edb9cf','#fbd2e2','#ffe1ec'],
  maple:  ['#903957','#ad4467','#cf567c','#ec7795','#fc9eb5'],
  spring: ['#ad5476','#c87592','#df93ae','#f3b2c9','#ffd3e0'],
};

// Shared low-poly shapes for the cloud-like crowns and small sprays at the tips.
function boughGeometry() {
  const g=new THREE.IcosahedronGeometry(1,1);
  const p=g.attributes.position,colors=[];
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const r=1+0.12*Math.sin(4*x+3*y-6*z)+0.065*Math.cos(8*x-3*z);
    p.setXYZ(i,x*r,(y+0.13*x-0.15*z)*r,z*r);
  }
  for(let i=0;i<p.count;i+=3) {
    const t=THREE.MathUtils.smoothstep((p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,-0.82,0.77);
    for(let k=0;k<3;k++)colors.push(0.69+t*0.31,0.49+t*0.51,0.8+t*0.2);
  }
  g.computeVertexNormals();
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return g;
}

function sprayGeometry() {
  const xyz=[],colors=[];
  for(let i=0;i<5;i++) {
    const a=i*2*Math.PI/5;
    const v=(r,b,h)=>[Math.cos(a+b)*r,h,Math.sin(a+b)*r];
    const tip=v(1,0,0.35),l=v(0.72,-0.52,0.16),r=v(0.72,0.52,0.16);
    xyz.push(0,0,0,...r,...tip, 0,0,0,...tip,...l);
    for(let j=0;j<2;j++)colors.push(0.94,0.49,0.68, 1,1,1, 1,1,1);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return g;
}

export function cherryCrowns(world,mat,M) {
  let seed=447;
  function random(a=0,b=1) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return a+(b-a)*seed/4294967296;
  }
  const crown=boughGeometry(),flower=sprayGeometry(),dummy=new THREE.Object3D();
  const batches=[false,true].flatMap(sacred=>[crown,flower].map(geometry=>{
    const material=mat('#ffffff',{vertexColors:true,side:geometry===flower?THREE.DoubleSide:THREE.FrontSide});
    if(sacred)material.emissive.set(geometry===crown?'#9c568f':'#ffb1dd');
    return {geometry,material,items:[]};
  }));
  M.sacredFoliage=batches.slice(2).map(b=>b.material);
  const up=new THREE.Vector3(0,1,0);
  const point=new THREE.Vector3(),out=new THREE.Vector3();

  function cluster(center,size,r,sacred) {
    const group=sacred?2:0;
    const width=size*r*(sacred?1.22:1);
    const direction=random(0,2*Math.PI);
    // Broad shaded mass at the fork, fine clusters reaching toward the light.
    const count=sacred?28:19;
    const angleOffset=random(0,6.28);
    for(let n=0;n<count;n++) {
      const a=angleOffset+n*2.39996;
      const t=Math.sqrt(n/(count-1));
      const distance=t*random(0.80,1.11);
      const height=(0.37-0.39*t*t+random(-0.11,0.11));
      const scale=(0.69-0.41*t)*random(0.84,1.14);
      const [x,y,z]=center;
      dummy.position.set(x+Math.cos(a)*width*distance,y+height*size*r,z+Math.sin(a)*size*r*distance*0.85);
      dummy.rotation.set(random(-0.29,0.29),direction+random(-0.64,0.64),random(-0.25,0.25));
      dummy.scale.set(width*scale,scale*size*r*random(0.54,0.85),size*r*scale*random(0.75,1.05));
      dummy.updateMatrix();
      const transform=dummy.matrix.clone();
      const value=height+random(-0.13,0.13);
      const palette=value<0?4:value<0.093?2:value<0.225?1:value<0.345?0:3;
      const tint=M.foliage[palette].color.clone();
      batches[group].items.push({transform,tint});

      // Root each little flower on an actual triangle of the faceted bough.
      const vertices=crown.attributes.position;
      for(let j=0;j<(sacred?15:5);j++) {
        const idx=Math.floor(random(0,vertices.count/3))*3;
        point.fromBufferAttribute(vertices,idx);
        point.add(out.fromBufferAttribute(vertices,idx+1));
        point.add(out.fromBufferAttribute(vertices,idx+2)).multiplyScalar(1/3);
        if(point.y< -0.42)continue;
        out.copy(point).normalize().transformDirection(transform);
        dummy.position.copy(point).applyMatrix4(transform);
        dummy.quaternion.setFromUnitVectors(up,out);
        dummy.rotateY(random(0,Math.PI));
        const s=size*random(0.049,0.113)*r;
        dummy.scale.set(s,s*random(0.72,1.34),s);dummy.updateMatrix();
        const petal=M.foliage[random()<0.77?3:1].color.clone().lerp(tint,0.28);
        batches[group+1].items.push({transform:dummy.matrix.clone(),tint:petal});
      }
    }
  }
  function build() {
    for(const {items,geometry,material} of batches) {
      const inst=new THREE.InstancedMesh(geometry,material,items.length);
      items.forEach(({transform,tint},i)=>{inst.setMatrixAt(i,transform);inst.setColorAt(i,tint);});
      inst.castShadow=geometry===crown;
      inst.receiveShadow=true;
      if(geometry===flower)inst.layers.set(1);
      world.add(inst);
      items.length=0;
    }
  }
  return {cluster,build};
}
