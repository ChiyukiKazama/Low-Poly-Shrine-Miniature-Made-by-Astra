import test from 'node:test';
import assert from 'node:assert/strict';
import { gardenHeight, terraceOutline } from '../src/garden-layout.js';

test('former terrace edges blend continuously instead of retaining height steps',()=>{
  for(let i=0;i<terraceOutline.length;i++) {
    const a=terraceOutline[i],b=terraceOutline[(i+1)%terraceOutline.length];
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),nx=-dz/length,nz=dx/length;
    for(let j=0;j<=20;j++) {
      const x=a[0]+dx*j/20,z=a[1]+dz*j/20;
      assert.ok(Math.abs(gardenHeight(x+nx*0.001,z+nz*0.001)-gardenHeight(x-nx*0.001,z-nz*0.001))<0.01);
    }
  }
  // Check the complete field, including the former upper grove shelf and building shoulders.
  for(let x=-7;x<=7;x+=0.15)for(let z=-13;z<=11;z+=0.15) {
    const h=gardenHeight(x,z);
    assert.ok(Number.isFinite(h)&&h>=0&&h<2.2);
    assert.ok(Math.abs(gardenHeight(x+0.01,z)-h)<0.035);
    assert.ok(Math.abs(gardenHeight(x,z+0.01)-h)<0.035);
  }
});

test('the water hall stands in the low basin while the sacred grove remains elevated',()=>{
  assert.ok(gardenHeight(4.35,1.5)<0.095);
  assert.ok(gardenHeight(2,-9.7)>1.8);
  assert.equal(gardenHeight(-2.6,-4.45),1.13);
});

test('the upper landing and basin have firm banks and the rear steps sit level',()=>{
  for(const dx of [-0.7,0,0.7]){
    assert.ok(Math.abs(gardenHeight(-2.07+dx,3.2)-1.075)<0.04);
    for(const dz of [-0.48,0.48])assert.ok(Math.abs(gardenHeight(-4.16+dx,2.26+dz)-1.08)<0.035);
  }
  for(let i=0;i<6;i++){
    const x=0.87+0.106*i,z=-7.118-0.246*i;
    const left=gardenHeight(x-0.51,z-0.198),right=gardenHeight(x+0.51,z+0.198);
    assert.ok(Math.abs(left-right)<0.01);
  }
});
