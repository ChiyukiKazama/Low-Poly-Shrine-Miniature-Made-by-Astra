import test from 'node:test';
import assert from 'node:assert/strict';
import { gardenHeight } from '../src/garden-layout.js';
import { walkwayRoute,walkwaySections,walkwayWidth,walkwayTop,hallPoint } from '../src/walkway-layout.js';

test('the upper walkway connects solid land to the water hall at deck height',()=>{
  const first=walkwayRoute[0],last=walkwayRoute.at(-1);
  assert.ok(Math.abs(gardenHeight(...first)-walkwayTop)<0.06,'shore end must not hang above the bank');
  assert.deepEqual(last,hallPoint(0,-1.625));
  const section=walkwaySections(walkwayRoute,walkwayWidth).at(-1);
  for(const [actual,expected] of [[section.left,hallPoint(-walkwayWidth/2,-1.625)],[section.right,hallPoint(walkwayWidth/2,-1.625)]])
    assert.ok(Math.hypot(actual[0]-expected[0],actual[1]-expected[1])<1e-9,'route must enter perpendicular to the platform lip');
});

test('miter seams preserve width and segment interiors do not cross',()=>{
  const sections=walkwaySections(walkwayRoute,walkwayWidth);
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const polygons=[];
  for(let i=0;i<sections.length-1;i++) {
    const a=sections[i],b=sections[i+1],dx=b.center[0]-a.center[0],dz=b.center[1]-a.center[1],d=Math.hypot(dx,dz);
    for(const s of [a,b])assert.ok(Math.abs(((s.right[0]-s.left[0])*dz-(s.right[1]-s.left[1])*dx)/d-walkwayWidth)<1e-9);
    const polygon=[a.left,a.right,b.right,b.left];
    const signs=polygon.map((p,j)=>Math.sign(cross(p,polygon[(j+1)%4],polygon[(j+2)%4])));
    assert.ok(signs.every(v=>v===signs[0]),'each deck segment must remain convex');polygons.push(polygon);
  }
  for(let i=0;i<polygons.length;i++)for(let j=i+1;j<polygons.length;j++) {
    for(let a=0;a<4;a++)for(let b=0;b<4;b++) {
      const p=polygons[i][a],q=polygons[i][(a+1)%4],r=polygons[j][b],s=polygons[j][(b+1)%4];
      assert.ok(!(cross(p,q,r)*cross(p,q,s)<-1e-10&&cross(r,s,p)*cross(r,s,q)<-1e-10),'deck edges must not intersect away from shared seams');
    }
  }
});
