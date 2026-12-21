import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildGround } from '../src/faceted-ground.js';
import { site,courtPoint,shoreWalk,stairX,stairFoot,stairHead,stairHeight,stairSurface,archStart,archEnd,
  bridgeX,stoneBridgeTop,gardenPaths,zigzag,westGallery,hillWalk,hillTrailY,pagoda,
  entrance,eastTrail,westTrail,lakeside,teaTrail,lowerCourt,pathDistance } from '../src/estate-layout.js';
import { walkwaySections } from '../src/walkway-layout.js';
import { walkRoutes } from '../src/walk-routes.js';
import { koiCount,koiPose,isWater } from '../src/pond.js';
import { woodland } from '../src/woodland.js';
import { pineGroves } from '../src/mountain-pines.js';

const {geometry,edge,heightAt,courtHeightAt}=buildGround();
const {normal,position,color}=geometry.attributes;
const near=(actual,expected,tolerance=1e-6)=>assert.ok(Math.abs(actual-expected)<tolerance,
  'Expected '+actual+' to be within '+tolerance+' of '+expected);

test('the connected terrain covers sixteen times the original rectangular footprint',()=>{
  near(site.width,14.35*4);
  near(site.depth,24.3*4);
  let area=0;
  for(let i=0;i<position.count;i+=3) {
    const x=position.getX(i),z=position.getZ(i);
    const a=(position.getX(i+1)-x)*(position.getZ(i+2)-z);
    const b=(position.getX(i+2)-x)*(position.getZ(i+1)-z);
    assert.ok(b>a,'upward facing triangles only');
    area+=(b-a)/2;
  }
  near(area,14.35*24.3*16,0.001);
  const p=edge.attributes.position;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),z=p.getZ(i);
    assert.ok(Math.abs(Math.abs(x)-site.width/2)<1e-5||Math.abs(Math.abs(z-site.centerZ)-site.depth/2)<1e-5);
    assert.ok(p.getY(i)>site.bottom);
  }
});

test('grass has independent planar normals and a constant tint on each triangle',()=>{
  assert.equal(geometry.index,null);
  const a=new THREE.Vector3(),b=a.clone(),c=a.clone(),n=a.clone(),tint=a.clone();
  let tones=0;
  for(let i=0;i<position.count;i+=3){
    a.fromBufferAttribute(position,i);b.fromBufferAttribute(position,i+1);c.fromBufferAttribute(position,i+2);
    n.subVectors(b,a).cross(c.clone().sub(a)).normalize();
    tint.fromBufferAttribute(color,i);
    for(let j=i;j<i+3;j++){
      assert.ok(n.dot(new THREE.Vector3().fromBufferAttribute(normal,j))>0.99999);
      assert.ok(tint.equals(new THREE.Vector3().fromBufferAttribute(color,j)));
    }
    if(i%6===0&&Math.abs(color.getY(i)-color.getY(i+3))>0.02)tones++;
    near(heightAt((a.x+b.x+c.x)/3,(a.z+b.z+c.z)/3),(a.y+b.y+c.y)/3,0.00002);
  }
  assert.ok(tones>position.count/18);
});

test('mountain pines form pink, flat-shaded fans below the sacred crown',()=>{
  const estate=new THREE.Group();
  const mat=(color,options)=>new THREE.MeshToonMaterial({color,...options});
  woodland({estate,land:{heightAt},mat});
  const fans=estate.children.find(m=>m.geometry.name==='Mountain pine foliage');
  assert.ok(fans?.isInstancedMesh && fans.count>0);
  assert.equal(fans.material.emissive.getHex(),0);
  const {position,normal}=fans.geometry.attributes;
  const v=new THREE.Vector3(),n=new THREE.Vector3(),scale=new THREE.Vector3();
  const matrix=new THREE.Matrix4(),tint=new THREE.Color();
  for(let j=0;j<normal.count;j+=3){
    n.fromBufferAttribute(normal,j);
    near(n.length(),1);
    assert.ok(n.equals(v.fromBufferAttribute(normal,j+1)));
    assert.ok(n.equals(v.fromBufferAttribute(normal,j+2)));
  }
  const sakura=courtPoint(2,courtHeightAt(2,-9.7),-9.7);
  for(let i=0;i<fans.count;i++){
    fans.getColorAt(i,tint);
    assert.ok(tint.r>tint.b && tint.b>tint.g,'rose foliage');
    fans.getMatrixAt(i,matrix);
    scale.setFromMatrixScale(matrix);
    assert.ok(scale.x>2*scale.y,'low spreading crown');
    for(let j=0;j<position.count;j++){
      v.fromBufferAttribute(position,j).applyMatrix4(matrix);
      assert.ok(v.y>heightAt(v.x,v.z),'foliage above the hillside');
      assert.ok(Math.abs(v.x)<site.width/2 && Math.abs(v.z-site.centerZ)<site.depth/2);
      if(v.z<sakura.z && Math.abs(v.x-sakura.x)<8.5)
        assert.ok(v.y<sakura.y+6,'leave sky behind the fox');
    }
  }
});

test('pine groves leave room for the tower, hill trail and great cherry',()=>{
  const trees=pineGroves.flat();
  const center=courtPoint(2,0,-9.7);
  for(const [i,[x,z]] of trees.entries()){
    assert.ok(pathDistance(x,z,hillWalk)>2);
    assert.ok(Math.hypot(x-pagoda[0],z-pagoda[1])>5);
    assert.ok(Math.hypot(x-center.x,z-center.z)>7);
    for(const [u,v] of trees.slice(0,i))assert.ok(Math.hypot(x-u,z-v)>2);
  }
});

test('upper garden coordinates land on the drawn triangles and fish clear the banks',()=>{
  for(const [x,z] of [[-6.8,-7.1],[-5.95,1],[6.8,10.5],[-1.04,-1.41],[0.38,-6.08],[2,-9.7]]) {
    const pt=courtPoint(x,courtHeightAt(x,z),z);
    near(pt.y,heightAt(pt.x,pt.z));
  }
  for(let i=0;i<koiCount;i++)for(let t=0;t<43;t+=0.15) {
    const {x,z,yaw}=koiPose(i,t);
    for(const d of [-0.25,0,0.38]) {
      assert.ok(isWater(x+d*Math.sin(yaw),z+d*Math.cos(yaw),courtHeightAt),'grounded koi '+i);
    }
  }
});

test('stone paths, bridge decks and the tower walk clear the rendered soil at both edges',()=>{
  for(const [i,path] of [...gardenPaths,hillWalk,westGallery,zigzag].entries()){
    const width=i<2?2.56:i<6?1.65:i===6?1.58:i===7?2.29:1.99;
    const edges=walkwaySections(path,width);
    for(const [j,section] of edges.entries()) {
      const top=i===6?hillTrailY(j):shoreWalk-(i>=2&&i<6?0.016:0);
      for(const p of [section.center,section.left,section.right])assert.ok(heightAt(...p)<top,'buried path '+i+' section '+j);
    }
  }
  assert.deepEqual(zigzag[0],eastTrail.at(-1));
  assert.deepEqual(zigzag.at(-1),lakeside[0]);
  assert.deepEqual(westGallery[0],westTrail.at(-1));
  assert.deepEqual(westGallery.at(-1),teaTrail[0]);
  assert.ok(pathDistance(...westTrail[0],entrance)<0.2);
  assert.ok(pathDistance(...eastTrail[0],entrance)<0.2);
  assert.ok(pathDistance(...teaTrail.at(-1),lowerCourt)<0.2);
});

test('the main climb crosses open water, two flights and a level torii landing',()=>{
  near(entrance.at(-1)[1],archStart);
  near(lowerCourt[0][1],archEnd);
  near(lowerCourt.at(-1)[1],stairFoot);
  near(stoneBridgeTop(archStart),shoreWalk);
  near(stoneBridgeTop(archEnd),shoreWalk);
  assert.ok(heightAt(bridgeX,(archStart+archEnd)/2)<0);
  near(stairSurface(stairFoot),shoreWalk);
  near(stairSurface(stairHead),stairHeight);
  const mid=(stairHead+stairFoot)/2;
  near(stairSurface(mid-0.61),stairSurface(mid+0.61));
  for(let z=stairHead;z<stairFoot;z+=0.1)assert.ok(heightAt(stairX,z)<stairSurface(z));
});

test('all three walking cameras clear the terrain and slow down for turns',()=>{
  const walks=walkRoutes();
  assert.equal(walks.length,3);
  for(const walk of walks) {
    let t=0,seconds=0;
    const dt=1/30;
    while(t<1){
      const p=walk.pose(t),{x,y,z}=p.position;
      assert.ok(y-heightAt(x,z)>1.64,'eye level at '+walk.name+' '+t);
      const speed=walk.speedAt(t);
      assert.ok(speed>0.2&&speed<2.5);
      t=Math.min(1,t+dt*speed/walk.length);
      const next=walk.pose(t);
      assert.ok(next.position.distanceTo(p.position)/dt<2.88);
      assert.ok(Math.hypot(next.yaw-p.yaw,next.pitch-p.pitch)/dt<0.562,'abrupt turn on '+walk.name);
      seconds+=dt;
    }
    assert.ok(seconds>25&&seconds<55);
  }
  assert.ok(walks[0].pose(1).pitch>Math.PI/4);
  assert.ok(walks[1].pose(1).yaw< -0.72);
  near(walks[2].pose(1).position.z,stairFoot);
});
