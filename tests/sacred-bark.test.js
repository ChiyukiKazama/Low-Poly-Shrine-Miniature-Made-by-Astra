import test from 'node:test';
import assert from 'node:assert/strict';
import { sacredBarkTextures, sacredFaceTextures } from '../src/organic-geometry.js';

test('bark energy stops above the roots and never wraps into a luminous ring',()=>{
  const {map,emissiveMap}=sacredBarkTextures();
  const {data,width,height}=emissiveMap.image;let lit=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
    const value=data[(y*width+x)*4];
    if(value)lit++;
    if(y<height*0.025||x===0||x===width-1)assert.equal(value,0);
  }
  assert.ok(lit>width*height*0.01&&lit<width*height*0.12,'only a small portion of the bark should emit');
  map.dispose();emissiveMap.dispose();
});

test('the fox has two separate eye markings confined to the front of the knot',()=>{
  const {map,emissiveMap}=sacredFaceTextures();
  const {data,width,height}=emissiveMap.image;
  const columns=new Set();
  for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
    if(data[(y*width+x)*4]===0)continue;
    assert.ok(x<width/2,'light leaked onto the back of the trunk');
    columns.add(x);
  }
  const starts=[...columns].filter(x=>!columns.has(x-1)).sort((a,b)=>a-b);
  assert.equal(starts.length,2);
  assert.ok(starts[0]<width/4&&starts[1]>width/4&&!columns.has(width/4));
  map.dispose();emissiveMap.dispose();
});
