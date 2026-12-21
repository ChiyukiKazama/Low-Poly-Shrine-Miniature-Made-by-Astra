import * as THREE from 'three';

// Smooth variable-radius tubes retain readable branching without polygonal butt joints.
export function branchGeometry(points,radii,segments=32,sides=16) {
  const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  const frames=path.computeFrenetFrames(segments,false),positions=[],uv=[],indices=[];
  for(let i=0;i<=segments;i++) {
    const t=i/segments,p=path.getPointAt(t),f=t*(radii.length-1),j=Math.min(radii.length-2,Math.floor(f));
    const radius=THREE.MathUtils.lerp(radii[j],radii[j+1],f-j);
    for(let k=0;k<=sides;k++) {
      const a=k/sides*Math.PI*2;
      const offset=frames.normals[i].clone().multiplyScalar(Math.cos(a)*radius).addScaledVector(frames.binormals[i],Math.sin(a)*radius);
      positions.push(p.x+offset.x,p.y+offset.y,p.z+offset.z);
      uv.push(k/sides,t);
      if(i<segments&&k<sides){const n=i*(sides+1)+k;indices.push(n,n+1,n+sides+1,n+1,n+sides+2,n+sides+1);}
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}

// Integrated blue fissures, inspired by the in-game trunk. These are surface texels,
// not detached tubes, and stop above the roots. Width changes create irregular forks.
export function sacredBarkTextures() {
  const paths=[
    [[0.49,0.035,0.002],[0.47,0.08,0.009],[0.50,0.13,0.013],[0.47,0.18,0.010],[0.51,0.23,0.025],[0.50,0.27,0.015]],
    [[0.51,0.23,0.022],[0.43,0.245,0.016],[0.405,0.285,0.011],[0.38,0.33,0.002]],
    [[0.51,0.23,0.021],[0.57,0.205,0.014],[0.58,0.16,0.006],[0.60,0.12,0.001]],
    [[0.62,0.40,0.002],[0.60,0.445,0.012],[0.64,0.49,0.027],[0.61,0.535,0.018],[0.66,0.59,0.012],[0.65,0.65,0.002]],
    [[0.64,0.49,0.023],[0.72,0.51,0.014],[0.75,0.55,0.008],[0.80,0.57,0.001]],
  ];
  const width=384,height=768,colorData=new Uint8Array(width*height*4),emissionData=new Uint8Array(width*height*4);
  const wood=new THREE.Color('#70596c'),edge=new THREE.Color('#254b83'),core=new THREE.Color('#369bcb');
  for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
    const u=x/(width-1),v=y/(height-1);let mask=0;
    for(const path of paths)for(let i=0;i<path.length-1;i++) {
      const a=path[i],b=path[i+1],dx=b[0]-a[0],dy=b[1]-a[1];
      const t=THREE.MathUtils.clamp(((u-a[0])*dx+(v-a[1])*dy)/(dx*dx+dy*dy),0,1);
      const d=Math.hypot(u-a[0]-dx*t,v-a[1]-dy*t),r=THREE.MathUtils.lerp(a[2],b[2],t);
      mask=Math.max(mask,1-THREE.MathUtils.smoothstep(d,r*0.5,r));
    }
    const c=wood.clone().lerp(edge,Math.min(1,mask*3)).lerp(core,mask*0.82),index=(y*width+x)*4;
    const srgb=c.clone().convertLinearToSRGB();
    colorData[index]=Math.round(srgb.r*255);colorData[index+1]=Math.round(srgb.g*255);colorData[index+2]=Math.round(srgb.b*255);colorData[index+3]=255;
    const strength=mask*(0.72+0.16*Math.sin(v*53+u*32));
    emissionData[index]=Math.round(strength*255);emissionData[index+1]=Math.round(strength*255);emissionData[index+2]=Math.round(strength*255);emissionData[index+3]=255;
  }
  const map=new THREE.DataTexture(colorData,width,height),emissiveMap=new THREE.DataTexture(emissionData,width,height);
  map.colorSpace=THREE.SRGBColorSpace;
  for(const texture of [map,emissiveMap]){texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;}
  return {map,emissiveMap};
}

// Two tapered blue eyes embedded in the fox knot's front hemisphere. Evaluate
// in sphere coordinates so the markings follow the bark instead of floating.
export function sacredFaceTextures() {
  const width=512,height=256,colorData=new Uint8Array(width*height*4),emissionData=new Uint8Array(width*height*4);
  const wood=new THREE.Color('#70596c'),socket=new THREE.Color('#302c49'),blue=new THREE.Color('#288fcd'),core=new THREE.Color('#6ecbe8');
  for(let row=0;row<height;row++)for(let col=0;col<width;col++) {
    const phi=col/(width-1)*Math.PI*2,theta=(1-row/(height-1))*Math.PI;
    const x=-Math.cos(phi)*Math.sin(theta),y=Math.cos(theta),z=Math.sin(phi)*Math.sin(theta);
    const across=(Math.abs(x)-0.47)/0.30;
    const center=0.20+(Math.abs(x)-0.47)*0.42;
    // Angular, almond-shaped slits with narrow inner and outer corners.
    const distance=Math.abs(across)+Math.abs((y-center)/0.085);
    const front=z>0.45?1:0;
    const recess=front*(1-THREE.MathUtils.smoothstep(distance,1.02,1.48));
    const eye=front*(1-THREE.MathUtils.smoothstep(distance,0.78,1.0));
    const highlight=front*(1-THREE.MathUtils.smoothstep(distance,0.08,0.65));
    const color=wood.clone().lerp(socket,recess).lerp(blue,eye).lerp(core,highlight*0.65).convertLinearToSRGB();
    const index=(row*width+col)*4;
    colorData[index]=Math.round(color.r*255);colorData[index+1]=Math.round(color.g*255);colorData[index+2]=Math.round(color.b*255);colorData[index+3]=255;
    const strength=Math.round(255*eye*(0.72+highlight*0.28));
    emissionData[index]=strength;emissionData[index+1]=strength;emissionData[index+2]=strength;emissionData[index+3]=255;
  }
  const map=new THREE.DataTexture(colorData,width,height),emissiveMap=new THREE.DataTexture(emissionData,width,height);
  map.colorSpace=THREE.SRGBColorSpace;
  for(const texture of [map,emissiveMap]){texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;}
  return {map,emissiveMap};
}

// Slender, folded lance-shaped leaves with a cyan tip, not spherical flower blobs.
export function bladeGeometry(length,width,bend,segments=4) {
  const p=[],colors=[],uv=[],indices=[],base=new THREE.Color('#496a67'),tip=new THREE.Color('#b4f3ed');
  for(let i=0;i<=segments;i++) {
    const t=i/segments,w=width*Math.sin(Math.PI*t)*Math.pow(1-t,0.3),c=base.clone().lerp(tip,Math.pow(t,1.6));
    for(let side=-1;side<=1;side++) {
      p.push(side*w,length*t,bend*t*t+(side===0?0.035*Math.sin(t*Math.PI):0));colors.push(c.r,c.g,c.b);uv.push((side+1)/2,t);
    }
    if(i<segments)for(let j=0;j<2;j++){
      const a=i*3+j;
      if(i>0)indices.push(a,a+3,a+1);
      if(i+1<segments)indices.push(a+1,a+3,a+4);
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
