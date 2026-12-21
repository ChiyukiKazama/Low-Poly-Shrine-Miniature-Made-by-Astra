import * as THREE from 'three';
import { contains,gardenHeight } from './garden-layout.js';

export const waterLevel=0.095;
// One large irregular water body wraps the southern approach and the eastern headland.
export const pondShape=new THREE.Shape();
pondShape.moveTo(-6.25,4.1);
pondShape.bezierCurveTo(-6.8,5.2,-6.5,7.9,-5.7,8.5);
pondShape.bezierCurveTo(-4.6,9.7,-3.4,8.6,-2.8,9.2);
pondShape.bezierCurveTo(-0.9,10.3,3.9,10.3,5.85,8.7);
pondShape.bezierCurveTo(6.9,7.1,6.15,5.0,6.55,3.0);
pondShape.bezierCurveTo(6.85,0.5,6.1,-1.0,6.45,-3.0);
pondShape.bezierCurveTo(6.9,-5.4,5.65,-7.5,4.8,-7.15);
pondShape.bezierCurveTo(3.2,-6.0,2.0,-6.0,1.35,-4.8);
pondShape.bezierCurveTo(0.5,-3.0,1.6,-1.5,0.7,-0.3);
pondShape.bezierCurveTo(1.8,1.7,0.1,3.3,-1.1,4.0);
pondShape.bezierCurveTo(-2.4,5.6,-4.0,3.2,-6.25,4.1);
export const islands=[[4.55,5.8,1.03],[-4.75,5.55,0.55],[4.95,-4.6,0.47]];
for(const [x,z,r] of islands){const hole=new THREE.Path();hole.absellipse(x,z,r,r*0.82,0,Math.PI*2,true);pondShape.holes.push(hole);}
const waterOutline=pondShape.getPoints(48).map(p=>[p.x,p.y]);
export function pondSurface() {
  const g=new THREE.ShapeGeometry(pondShape,48).rotateX(Math.PI/2);
  // The drawing uses +z for the front. Rotating that outline into the xz
  // plane leaves its winding facing down, so turn each triangle face up.
  const faces=g.index.array;
  for(let i=0;i<faces.length;i+=3)[faces[i],faces[i+2]]=[faces[i+2],faces[i]];
  g.computeVertexNormals();
  return g;
}
export function isWater(x,z,heightAt=gardenHeight) {
  return contains(waterOutline,x,z)&&heightAt(x,z)<waterLevel&&
    !islands.some(([ix,iz,r])=>((x-ix)/r)**2+((z-iz)/(r*0.82))**2<1.15);
}

// The reflection of the static garden is refreshed only
// when the viewpoint or the lighting changes. Moving ripples run on the GPU.
export function createPond(renderer,scene,{level,center,radius,resolution,bounds}) {
  const reflection=new THREE.WebGLRenderTarget(resolution,resolution,{type:THREE.HalfFloatType});
  const overhead=new THREE.OrthographicCamera(-radius,radius,radius,-radius,0.1,360);
  const eye=new THREE.PerspectiveCamera();
  const focus=new THREE.Vector3(center[0],level,center[1]),view=new THREE.Vector3();
  const clip=[new THREE.Plane(new THREE.Vector3(0,1,0),-level-0.013)];
  const lastDirection=new THREE.Vector3(),lastPosition=new THREE.Vector3();
  const regions=bounds.map(([x,z,u,v])=>new THREE.Box3(new THREE.Vector3(x,level-0.05,z),new THREE.Vector3(u,level+0.05,v)));
  const frustum=new THREE.Frustum(),projection=new THREE.Matrix4();
  let lastCamera=null;
  let lastHour=-1;
  const uniforms={
    pondMirror:{value:reflection.texture},pondMatrix:{value:new THREE.Matrix4()},
    pondTime:{value:0},pondNight:{value:0},pondAngle:{value:0},
  };
  const material=new THREE.MeshPhongMaterial({
    color:'#41989b',side:THREE.FrontSide,transparent:true,opacity:0.87,
    shininess:42,specular:'#283b4e',depthWrite:false,forceSinglePass:true,
  });
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader='varying vec3 vPond;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n vPond=(modelMatrix*vec4(position,1.0)).xyz;'
    );
    shader.fragmentShader=`
      varying vec3 vPond;
      uniform sampler2D pondMirror;
      uniform mat4 pondMatrix;
      uniform float pondTime,pondNight,pondAngle;
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=vPond.xz;
      float a=sin(dot(p,vec2(4.2,8.8))+pondTime*0.79);
      float b=cos(dot(p,vec2(1.9,-18.1))+pondTime*1.08+a*1.2);
      float c=sin(dot(p,vec2(-6.2,36.0))-pondTime*1.3+b*0.85);
      float wave=(a*0.22+b*0.42+c*0.25)*0.83;
      vec4 projected=pondMatrix*vec4(vPond,1.0);
      vec2 uv=projected.xy/projected.w*0.5+0.5;
      uv+=vec2(b*0.00095,wave*0.00245);
      vec3 mirrorColor=texture2D(pondMirror,uv).rgb;
      float shallows=0.5+0.25*sin(p.x*1.7+p.y*0.58)+0.25*sin(p.y*1.67-p.x*0.95);
      vec3 base=outgoingLight*(0.80+0.35*shallows+0.11*wave);
      base+=mix(vec3(0.003,0.052,0.084),vec3(0.004,0.017,0.051),pondNight);
      float lightness=dot(mirrorColor,vec3(0.21,0.72,0.07));
      float amount=mix(0.36,0.17,pondAngle)+0.10*pondNight;
      vec3 reflected=mirrorColor*mix(vec3(0.62,0.83,0.85),vec3(0.77,0.93,1.0),pondNight);
      outgoingLight=mix(base,reflected,amount)+mirrorColor*0.2*smoothstep(0.42,1.42,lightness);
      float sparkle=smoothstep(0.61,0.72,wave);
      outgoingLight+=sparkle*mix(vec3(0.17,0.24,0.23),vec3(0.02,0.034,0.063),pondNight);
      #include <opaque_fragment>
    `);
  };
  function update(camera,hour,night,time) {
    uniforms.pondTime.value=time;
    uniforms.pondNight.value=night;
    camera.getWorldDirection(view);
    const walking=camera.isPerspectiveCamera;
    if(walking&&camera.position.y<=level+0.018)return;
    if(!renderer.shadowMap.needsUpdate&&camera===lastCamera&&lastDirection.distanceToSquared(view)<1e-9&&
      (!walking||lastPosition.distanceToSquared(camera.position)<1e-8&&eye.aspect===camera.aspect)&&lastHour===hour)return;
    // Only render the mirror when a water surface intersects this view. In
    // particular the high garden looks away from the lower lake on the climb.
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    if(!regions.some(box=>frustum.intersectsBox(box)))return;
    lastDirection.copy(view);lastPosition.copy(camera.position);lastHour=hour;lastCamera=camera;
    uniforms.pondAngle.value=Math.abs(view.y);
    view.y=-view.y;
    const mirror=walking?eye:overhead;
    if(walking) {
      mirror.position.copy(camera.position);
      mirror.position.y=2*level-camera.position.y;
      mirror.aspect=camera.aspect;mirror.fov=camera.fov;
      mirror.near=0.045;mirror.far=190;mirror.updateProjectionMatrix();
      mirror.lookAt(view.add(mirror.position));
    }else{
      mirror.position.copy(focus).addScaledVector(view,-142);
      mirror.lookAt(focus);
    }
    mirror.updateMatrixWorld();
    uniforms.pondMatrix.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const oldTarget=renderer.getRenderTarget(),oldClip=renderer.clippingPlanes;
    try {
      renderer.clippingPlanes=clip;
      renderer.setRenderTarget(reflection);
      renderer.render(scene,mirror);
    } finally {
      renderer.setRenderTarget(oldTarget);
      renderer.clippingPlanes=oldClip;
    }
  }
  return {material,update,time:uniforms.pondTime,night:uniforms.pondNight};
}

// The two loose schools stay in open water, away from piles and stones.
// A fish faces local -Z. Use the derivative of its path to orient the head.
export function koiPose(index,t) {
  const east=index%2===1;
  const i=Math.floor(index/2);
  const a=i*1.053+(east?-1:1)*t*(0.15+0.013*(i%3));
  const rx=east?0.49+i%3*0.11:1.14+i%3*0.21,rz=(east?1.51:0.88)+(i%4)*0.22;
  const x=(east?2.42:0.94)+rx*Math.cos(a);
  const z=(east?-2.23:7.29)+rz*Math.sin(a);
  const yaw=Math.atan2(rx*Math.sin(a),-rz*Math.cos(a))+(east?Math.PI:0);
  return {x,z,yaw};
}

export const koiCount=12;
export function pondKoi({world,mat,mesh,ball,M}) {
  const pearl=mat('#f8ead6',{emissive:'#f1b786',emissiveIntensity:0.19});
  const vermilion=mat('#e9532b',{emissive:'#d84119',emissiveIntensity:0.25});
  const finShape=new THREE.ConeGeometry(0.039,0.15,4);
  const fish=[],parts=new Map();
  for(let i=0;i<koiCount;i++){
    const g=new THREE.Group();
    const base=i%4===0?vermilion:pearl;
    const markings=i%4===0?pearl:vermilion;
    const body=ball(0,0,0,0.075,0.032,0.2,base,g,true);
    body.rotation.set(0,0,0);
    ball(0,0.026,-0.097,0.043,0.013,0.061,markings,g).rotation.set(0,0,0);
    ball(0,0.024,0.05,0.063,0.017,0.045,i%3===1?M.ink:markings,g).rotation.set(0,0.04,0);
    for(const s of [-1,1]) {
      ball(s*0.073,0.003,-0.028,0.039,0.011,0.051,pearl,g).rotation.set(0,s*0.55,0);
      ball(s*0.041,0.019,-0.139,0.009,0.008,0.01,M.ink,g);
    }
    const tail=new THREE.Group();g.add(tail);tail.position.z=0.16;
    for(const s of [-1,1]){
      const fin=mesh(finShape,base,tail);
      fin.position.set(s*0.034,0,0.064);fin.rotation.set(-Math.PI/2,0,s*0.5);
      fin.scale.z=0.25;
    }
    g.scale.setScalar(0.9+(i%5)*0.093);
    fish.push({g,tail});
    // Keep a local skeleton for the pose, draw like parts of the entire school together.
    g.traverse(part=>{
      if(!part.isMesh)return;
      const key=part.geometry.id+'-'+part.material.id;
      if(!parts.has(key))parts.set(key,[]);
      parts.get(key).push(part);
    });
  }
  const school=new THREE.Group();world.add(school);
  const batches=Array.from(parts.values(),items=>{
    const batch=new THREE.InstancedMesh(items[0].geometry,items[0].material,items.length);
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    batch.receiveShadow=true;
    batch.frustumCulled=false;
    school.add(batch);
    return {batch,items};
  });
  return {school,update(t) {
    fish.forEach(({g,tail},i)=>{
      const {x,z,yaw}=koiPose(i,t);
      g.position.set(x,waterLevel-0.012+Math.sin(t*1.27+i)*0.005,z);
      g.rotation.y=yaw+Math.sin(t*3+i)*0.07;
      tail.rotation.y=0.47*Math.sin(t*3+i);
      g.updateMatrixWorld();
    });
    for(const {batch,items} of batches) {
      items.forEach((part,i)=>batch.setMatrixAt(i,part.matrixWorld));
      batch.instanceMatrix.needsUpdate=true;
    }
  }};
}
