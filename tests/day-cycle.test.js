import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleDay } from '../src/day-cycle.js';

test('00:00 and 24:00 meet without a lighting or color seam',()=>{
  const a=sampleDay(0),b=sampleDay(24);
  for(const key of ['top','bottom','sky','ground','sunlight'])assert.deepEqual(a[key].toArray(),b[key].toArray());
  for(const key of ['sun','ambient','moon','night'])assert.equal(a[key],b[key]);
});
test('every minute remains finite, bounded and changes continuously',()=>{
  let previous=sampleDay(0);
  for(let minute=1;minute<=1440;minute++){
    const next=sampleDay(minute/60);
    for(const key of ['sun','ambient','moon','night']){
      assert.ok(Number.isFinite(next[key]));assert.ok(next[key]>=0);
      assert.ok(Math.abs(next[key]-previous[key])<0.05,`${key} jumps at minute ${minute}`);
    }
    for(const key of ['top','bottom'])for(let channel=0;channel<3;channel++)assert.ok(Math.abs(next[key].toArray()[channel]-previous[key].toArray()[channel])<0.02);
    assert.ok(next.night<=1);previous=next;
  }
});
test('daylight and night use distinct, appropriate sources',()=>{
  assert.ok(sampleDay(12).sun>2);
  assert.equal(sampleDay(12).night,0);
  assert.equal(sampleDay(0).sun,0);
  assert.equal(sampleDay(0).night,1);
  assert.ok(sampleDay(18).night>0&&sampleDay(18).night<1);
});
