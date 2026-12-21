import test from 'node:test';
import assert from 'node:assert/strict';
import { isWater, islands, koiCount, koiPose, pondSurface } from '../src/pond.js';

test('the upper pond is visible from above with front-face rendering',()=>{
  const water=pondSurface();
  const {normal,position}=water.attributes;
  for (let i=0;i<normal.count;i++){
    assert.ok(normal.getY(i)>0.9999);
    assert.ok(Math.abs(position.getY(i))<1e-6);
  }
  water.dispose();
});

test('the pond excludes the islands, stone approach and hill',()=>{
  for(const [x,z] of [...islands,[-2.07,3.2],[2,-9.7],[-2.2,10.35]]) {
    assert.equal(isWater(x,z),false);
  }
  for(const p of [[0,7.4],[2.2,-3.5],[5.05,-6.46]])assert.ok(isWater(...p));
});

test('each koi stays in the pond for a full loop and faces its direction of travel',()=>{
  // The slowest circuit takes just under 42 seconds.
  for(let i=0;i<koiCount;i++)for(let t=0;t<43;t+=0.15) {
    const {x,z,yaw}=koiPose(i,t),next=koiPose(i,t+0.01);
    const dx=next.x-x,dz=next.z-z;
    const forward=-Math.sin(yaw)*dx-Math.cos(yaw)*dz;
    assert.ok(forward>0.999*Math.hypot(dx,dz),`koi ${i} turns away at ${t}`);
    for(const offset of [-0.25,0,0.38]){
      assert.ok(isWater(x+offset*Math.sin(yaw),z+offset*Math.cos(yaw)),`koi ${i} leaves the pond at ${t}`);
    }
  }
});
