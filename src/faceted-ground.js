import * as THREE from 'three';
import { site,precinct,fade,hump,terrainHeight,randomStream,nearestPath } from './estate-layout.js';

function samples(min,max,stepAt) {
  const axis=[min];
  for(let v=min;v<max;) {
    const step=stepAt(v);
    v=v+step*1.42>=max?max:v+step;
    axis.push(v);
  }
  return axis;
}

// A single triangulation, shared by the planting and the drawing code.
// Positions are shared at the corners, but never the colors or normals.
export function buildGround() {
  const rng=randomStream(6239), {width,depth,centerZ}=site;
  const xs=samples(-width/2,width/2,x=>0.695+0.65*fade(Math.abs(x),9.5,17));
  const zs=samples(centerZ-depth/2,centerZ+depth/2,z=>z>19&&z<23?0.48:0.67+0.74*fade(Math.abs(z+9),15,28));
  const stride=xs.length,points=[],cells=[];
  const pos=[],color=[],foot=[];
  const field=new THREE.Color('#8fa95d'),sunside=new THREE.Color('#bcc879');
  const shade=new THREE.Color('#3e795d'),moss=new THREE.Color('#629566');
  const stone=new THREE.Color('#747a88'),pool=new THREE.Color('#468483');
  const beach=new THREE.Color('#b2ad87'),lavender=new THREE.Color('#9384a0');
  const normal=new THREE.Vector3(),leg=new THREE.Vector3(),paint=new THREE.Color();
  for(let j=0;j<zs.length;j++)for(let i=0;i<xs.length;i++) {
    const border=i===0||j===0||i===xs.length-1||j===zs.length-1;
    const x=xs[i]+(border?0:rng(-0.29,0.29)*Math.min(xs[i+1]-xs[i],xs[i]-xs[i-1]));
    const z=zs[j]+(border?0:rng(-0.29,0.29)*Math.min(zs[j+1]-zs[j],zs[j]-zs[j-1]));
    let h=terrainHeight(x,z);
    const outer=fade(Math.max(Math.abs(x+1)-10.5,Math.abs(z+9.5)-18),0.05,2.7);
    const trail=z>8?fade(nearestPath(x,z),1.26,2.2):1;
    const clear=Math.abs(x+4.1)<2.5&&z>7&&z<23;
    if(!border&&!clear)h+=rng(-0.085,0.085)*outer*trail;
    points.push(new THREE.Vector3(x,h,z));
  }

  function face(a,b,c) {
    normal.subVectors(b,a).cross(leg.subVectors(c,a)).normalize();
    const x=(a.x+b.x+c.x)/3, y=(a.y+b.y+c.y)/3, z=(a.z+b.z+c.z)/3;
    const warmth=0.5+0.245*Math.sin(0.34*x+0.19*z)+0.23*Math.cos(z*0.39-0.2);
    const moisture=0.5+0.25*Math.sin(x*0.51-z*0.28+1)+0.25*Math.sin(z*0.64+0.66*x);
    const high=fade(y,7,15);
    const steep=1-Math.abs(normal.y);
    const back=fade(-z,22,35);
    paint.copy(field).lerp(sunside,warmth*0.83);
    paint.lerp(moss,0.08+high*0.32+back*0.47);
    paint.lerp(shade,moisture*0.52+Math.min(0.38,steep*0.87));
    paint.lerp(lavender,0.44*hump(x,z,2,-23,6.1,4.8));
    paint.lerp(stone,fade(steep,0.19,0.59)*(0.67+back*0.32));
    if(y<0.52)paint.lerp(beach,(1-fade(y,0.04,0.52))*0.74);
    if(y<0.09)paint.lerp(pool,1-fade(y,-0.75,0.09));
    // Color in linear space. Even a level lawn keeps its triangular planes.
    const variation=rng(-1,1);
    const value=1+0.146*variation+0.072*(normal.x-normal.z)+rng(-0.049,0.049);
    paint.multiplyScalar(value);
    paint.b*=1-0.084*variation;
    for(const p of [a,b,c]){
      pos.push(p.x,p.y,p.z);
      color.push(paint.r,paint.g,paint.b);
    }
    return [a,b,c];
  }
  for(let j=0;j<zs.length-1;j++)for(let i=0;i<stride-1;i++) {
    const k=j*stride+i;
    const a=points[k],b=points[k+1],c=points[k+stride],d=points[k+stride+1];
    cells[k]=a.distanceToSquared(d)<b.distanceToSquared(c)?
      [face(a,c,d),face(d,b,a)]:[face(a,c,b),face(b,c,d)];
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
  geometry.computeVertexNormals();

  // Use barycentric height on the visible face. Sampling the underlying
  // continuous function on a steep rock would leave a floating root or slab.
  function indexOf(axis,v) {
    let lo=0,hi=axis.length-1;
    while(hi-lo>1) {
      const m=(lo+hi)>>1;
      if(axis[m]>v)hi=m;else lo=m;
    }
    return lo;
  }
  function heightAt(x,z) {
    const i=indexOf(xs,x),j=indexOf(zs,z);
    for(let dz=-1;dz<2;dz++)for(let dx=-1;dx<2;dx++){
      const pair=cells[(j+dz)*stride+i+dx];
      if(!pair)continue;
      for(const [a,b,c] of pair) {
        const ax=b.x-a.x,az=b.z-a.z,bx=c.x-a.x,bz=c.z-a.z;
        const det=ax*bz-az*bx,px=x-a.x,pz=z-a.z;
        const u=(px*bz-pz*bx)/det,v=(ax*pz-az*px)/det;
        if(u>=-1e-7&&v>=-1e-7&&u+v<=1.0000001)return a.y+u*(b.y-a.y)+v*(c.y-a.y);
      }
    }
    return terrainHeight(x,z);
  }
  function side(a,b) {
    const bottom=-1.05;
    foot.push(a.x,a.y,a.z, b.x,b.y,b.z, a.x,bottom,a.z,
      a.x,bottom,a.z, b.x,b.y,b.z, b.x,bottom,b.z);
  }
  for(let i=1;i<stride;i++) {
    const last=points.length-stride;
    side(points[i-1],points[i]);side(points[last+i],points[last+i-1]);
  }
  for(let j=1;j<zs.length;j++) {
    const i=j*stride;
    side(points[i],points[i-stride]);side(points[i-1],points[i+stride-1]);
  }
  const edge=new THREE.BufferGeometry();
  edge.setAttribute('position',new THREE.Float32BufferAttribute(foot,3));edge.computeVertexNormals();
  // Ornament positions in the upper shrine are expressed in its own units.
  // They must sample the same triangle as the lake and mountain plantings.
  function courtHeightAt(x,z) {
    const p=precinct;
    return (heightAt(p.x+x*p.scale,p.z+z*p.scale)-p.y)/p.scale;
  }
  return {geometry,edge,heightAt,courtHeightAt};
}

export function buildStand({parent,scene,mesh,box,M}) {
  const {width,depth,centerZ,bottom}=site;
  const plate=mesh(new THREE.PlaneGeometry(410,410),new THREE.ShadowMaterial({opacity:0.16}),scene);
  plate.rotation.x=-Math.PI/2;plate.position.set(0,bottom,centerZ);plate.castShadow=false;
  plate.material.depthWrite=false;
  plate.material.onBeforeCompile=shader=>{
    shader.uniforms.halfSize={value:new THREE.Vector2(width/2-0.59,depth/2-0.59)};
    shader.vertexShader='varying vec2 onTable;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n onTable = position.xy;'
    );
    shader.fragmentShader='uniform vec2 halfSize; varying vec2 onTable;\n'+shader.fragmentShader.replace(
      '#include <tonemapping_fragment>',`
        float d=length(max(abs(onTable)-halfSize,0.0));
        gl_FragColor.a=gl_FragColor.a*(1.0-smoothstep(0.0,8.5,d))+0.35*exp(-0.66*d);
        gl_FragColor.rgb=vec3(0.045,0.019,0.072);
        #include <tonemapping_fragment>
      `
    );
  };
  for(const [lo,hi,pad,m] of [
    [bottom+0.01,-3.78,-1.17,M.lacquer],[-3.78,-3.52,-0.44,M.lacquerEdge],
    [-3.52,-3.40,-0.25,M.gold],[-3.40,-1.05,0,M.lacquer],
    [-1.05,-0.93,0.18,M.gold],[-0.93,-0.64,0.24,M.lacquerEdge],
    [-0.64,-0.49,0.33,M.goldLight],[-0.49,0.38,0.08,M.moss],
  ]) {
    // The lake bed dips below the rim. Only the mouldings run around its perimeter.
    if(hi< -3)box(0,(lo+hi)/2,centerZ,width+pad,hi-lo,depth+pad,m,parent);
    else for(const s of [-1,1]) {
      const d=0.23;
      box(0,(lo+hi)/2,centerZ+s*(depth+pad-d)/2,width+pad,hi-lo,d,m,parent);
      box(s*(width+pad-d)/2,(lo+hi)/2,centerZ,d,hi-lo,depth+pad-d*2,m,parent);
    }
  }
  for(const sx of [-1,1])for(const sz of [-1,1]) {
    const corner=new THREE.Group();parent.add(corner);
    corner.position.set(sx*width/2,-2.21,centerZ+sz*depth/2);
    corner.rotation.y=Math.atan2(sx,sz)-Math.PI/4;corner.scale.setScalar(3.6);
    for(let face=0;face<2;face++) {
      const piece=new THREE.Group();corner.add(piece);piece.rotation.y=face*Math.PI/2;
      const s=face?1:-1;
      box(s*0.11,0,0,0.24,0.645,0.036,M.bronze,piece);
      for(const sign of [-1,1]) {
        box(s*0.43,sign*0.27,0,0.86,0.11,0.036,M.gold,piece);
        box(s*0.23,sign*0.155,0,0.2,0.2,0.037,M.bronze,piece).rotation.z=Math.PI/4;
      }
      for(const d of [0.12,0.52,0.74]){
        const size=d===0.52?0.155:0.072;
        box(d*s,0,0.02,size,size,0.03,M.goldLight,piece).rotation.z=Math.PI/4;
      }
    }
  }
  return plate;
}
