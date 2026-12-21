import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { cascadeGeometry,impacts,springMouth } from '../src/waterfall.js';
import { WaterMistPass } from '../src/water-mist.js';
import { sampleDay } from '../src/day-cycle.js';

test('the falls and spring consist of flat, consistently wound coloured triangles',()=>{
  const geometry=cascadeGeometry();
  const {position,normal,color,uv}=geometry.attributes;
  assert.equal(geometry.index,null);
  const triangle=new THREE.Triangle(),n=new THREE.Vector3(),v=new THREE.Vector3();
  const colors=new Set();
  for(let i=0;i<position.count;i+=3){
    triangle.setFromAttributeAndIndices(position,i,i+1,i+2);
    assert.ok(triangle.getArea()>1e-6);
    triangle.getNormal(n);
    const tint=new THREE.Color().fromBufferAttribute(color,i);
    colors.add(tint.getHex());
    for(let j=i;j<i+3;j++){
      assert.ok(n.dot(v.fromBufferAttribute(normal,j))>0.99999);
      assert.ok(tint.equals(new THREE.Color().fromBufferAttribute(color,j)));
    }
    if(uv.getX(i)<0)continue; // side walls
    assert.ok(n.y+(triangle.a.z<0?n.z:n.x)>0);
    assert.ok(uv.getY(i+2)>uv.getY(i+1),'time must advance along the flow');
  }
  assert.ok(colors.size>=4);
  geometry.dispose();
});

test('each spray volume covers the point where water meets foam',()=>{
  const mist=new WaterMistPass();
  const [volumes]=mist.scene.children;
  const geometry=cascadeGeometry();
  const vertex=geometry.attributes.position;
  const triangle=new THREE.Triangle(),nearest=new THREE.Vector3();
  const inverse=new THREE.Matrix4();
  for(const {x,y,z} of [...impacts,springMouth]){
    const p=new THREE.Vector3(x,y,z);
    let distance=Infinity,inside=false;
    for(let i=0;i<vertex.count;i+=3){
      triangle.setFromAttributeAndIndices(vertex,i,i+1,i+2);
      distance=Math.min(distance,triangle.closestPointToPoint(p,nearest).distanceTo(p));
    }
    assert.ok(distance<0.08,'foam should touch the stream');
    for(let i=0;i<volumes.count;i++){
      const profile=volumes.geometry.attributes.profile;
      if(profile.getY(i)<0.8||Math.abs(profile.getZ(i)-y)>0.03)continue;
      volumes.getMatrixAt(i,inverse);
      if(p.clone().applyMatrix4(inverse.invert()).length()<0.7)inside=true;
    }
    assert.ok(inside,'missing local spray');
  }
  geometry.dispose();
});

test('water mist thickens at dawn and meets exactly across midnight',()=>{
  const mist=new WaterMistPass();
  const values=hour=>{
    mist.setLight(sampleDay(hour));
    return [...mist.uniforms.tint.value.toArray(),mist.uniforms.stillness.value];
  };
  assert.deepEqual(values(0),values(24));
  assert.ok(values(6)[3]>values(12)[3]);
  assert.ok(values(21)[2]<values(12)[2]);
  let prev=values(0);
  for(let i=1;i<=1440;i++){
    const next=values(i/60);
    next.forEach((v,j)=>assert.ok(v>=0&&v<=1&&Math.abs(v-prev[j])<0.02));
    prev=next;
  }
});
