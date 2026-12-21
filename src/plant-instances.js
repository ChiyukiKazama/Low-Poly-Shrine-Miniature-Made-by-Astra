import * as THREE from 'three';

// Share geometry, GPU buffers and one color per instance across each plant family.
export function plantInstances({estate,mat}) {
  const solid=mat('#ffffff'),leaf=mat('#ffffff',{side:THREE.DoubleSide});
  const identity=new THREE.Matrix4();
  const parts=[];
  const tmp=new THREE.Object3D(),base=new THREE.Object3D();
  const up=new THREE.Vector3(0,1,0),a=new THREE.Vector3(),b=a.clone();
  const paint=new THREE.Color();
  let frame=identity;
  function local(x,y,z,size=1,angle=0) {
    base.position.set(x,y,z);
    base.scale.setScalar(size);
    base.rotation.set(0,angle,0);base.updateMatrix();
    frame=base.matrix;
  }
  function finish() {frame=identity;}
  function part(geometry,{material=solid,shadow=true,mirror=true}={}) {
    const g=geometry.index?geometry.toNonIndexed():geometry;
    g.computeVertexNormals();
    const matrices=[],colors=[];
    function store(color,gain) {
      tmp.updateMatrix();
      tmp.matrix.premultiply(frame);
      matrices.push(...tmp.matrix.elements);
      paint.set(color).multiplyScalar(gain);
      colors.push(paint.r,paint.g,paint.b);
    }
    function put(x,y,z,w,h,d,color,ry=0,rx=0,rz=0,gain=1) {
      tmp.position.set(x,y,z);tmp.scale.set(w,h,d);
      tmp.rotation.set(rx,ry,rz,'YXZ');store(color,gain);
    }
    put.line=(p,q,r,color)=>{
      a.fromArray(p);b.fromArray(q);
      tmp.position.addVectors(a,b).multiplyScalar(0.5);
      tmp.scale.set(r,a.distanceTo(b),r);
      tmp.quaternion.setFromUnitVectors(up,b.sub(a).normalize());
      store(color,1);
    };
    parts.push(()=>{
      if(!colors.length)return;
      const m=new THREE.InstancedMesh(g,material,colors.length/3);
      m.instanceMatrix.array.set(matrices);
      m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(colors),3);
      m.castShadow=shadow;m.receiveShadow=true;
      if(!mirror)m.layers.set(1);
      estate.add(m);
      colors.length=matrices.length=0;
    });
    return put;
  }
  return {local,finish,part,leaf,build:()=>parts.forEach(f=>f())};
}
