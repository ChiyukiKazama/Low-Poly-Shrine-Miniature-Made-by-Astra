import * as THREE from 'three';
import { site } from './estate-layout.js';

// The lamp locations never move. Store their warm spill in a compact 3D grid,
// so a fragment samples one field regardless of the number of lanterns in view.
export function gardenLighting(estate,world,M,night) {
  const sources=[],materials=new Set();
  const center=new THREE.Vector3(),size=new THREE.Vector3();
  const scale=2.5;
  const extent=new THREE.Vector3(site.width+2,34,site.depth+2).multiplyScalar(scale).ceil();
  const origin=new THREE.Vector3(-extent.x*0.5,-2*scale,site.centerZ*scale-extent.z*0.5);
  const {x:nx,y:ny,z:nz}=extent;
  const glow=new Uint8Array(nx*ny*nz);
  function bake(p,range,gain) {
    const a=p.clone().multiplyScalar(scale).sub(origin);
    const radius=range*scale;
    const left=a.clone().addScalar(-radius).floor().max(new THREE.Vector3());
    const right=a.clone().addScalar(radius).ceil().min(extent);
    for(let z=left.z;z<right.z;z++)for(let y=left.y;y<right.y;y++)for(let x=left.x;x<right.x;x++){
      const d2=((a.x-x-0.5)**2+(a.y-y-0.5)**2+(a.z-z-0.5)**2)/(radius*radius);
      if(d2>1)continue;
      const i=x+nx*(y+ny*z);
      const factor=(1-d2)**2/(1+10.73*d2);
      glow[i]=Math.min(255,glow[i]+Math.round(gain*255*factor));
    }
  }
  function light(node) {
    if(node===world)return;
    if(node.isMesh) {
      const material=node.material;
      if(material===M.glow||material===M.window) {
        node.getWorldPosition(center);
        node.getWorldScale(size);
        if(material===M.glow){
          const r=node.geometry.type==='LatheGeometry'?size.x*0.192:size.x*0.648;
          sources.push({center:center.clone(),r});
          bake(center,3.361+r*3.14,center.y>12?0.366:0.541);
        } else bake(center,2.718,0.077);
      } else if(material.isMeshToonMaterial&&material!==M.grassGlow)materials.add(material);
    }
    for(const child of node.children)light(child);
  }
  light(estate);
  const field=new THREE.Data3DTexture(glow,nx,ny,nz);
  field.format=THREE.RedFormat;
  field.minFilter=field.magFilter=THREE.LinearFilter;
  field.needsUpdate=true;
  const uniforms={
    lampField:{value:field},lampMin:{value:origin.divideScalar(scale)},
    lampSize:{value:extent.divideScalar(scale)},lampDusk:night,
  };
  for(const material of materials) {
    const prior=material.onBeforeCompile,cache=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>cache+'-lanterns';
    material.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer);
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader='varying vec3 lampWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 lampPos=vec4(transformed,1.0);
        #ifdef USE_INSTANCING
          lampPos=instanceMatrix*lampPos;
        #endif
        lampWorld=(modelMatrix*lampPos).xyz;
      `);
      shader.fragmentShader=`
        uniform highp sampler3D lampField;
        uniform vec3 lampMin,lampSize;
        uniform float lampDusk;
        varying vec3 lampWorld;
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float warmth=texture(lampField,(lampWorld-lampMin)/lampSize).r;
        outgoingLight+=lampDusk*warmth*vec3(1.0,0.413,0.136)*(diffuseColor.rgb*2.1+0.065);
        #include <opaque_fragment>
      `);
    };
  }
  // The paper carries the bright centre. A single additive draw softens its edge.
  const geometry=new THREE.PlaneGeometry(1,1);
  const material=new THREE.ShaderMaterial({
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
    uniforms:{dusk:night},
    vertexShader:`
      varying vec2 vUv;
      void main(){
        vUv=uv-0.5;
        vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        float r=instanceMatrix[0].x;
        p.xyz+=vec3(position.xy*10.5,1.34)*r;
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader:`
      uniform float dusk;
      varying vec2 vUv;
      void main(){
        float r=length(vUv);
        float intensity=(0.54*exp(-51.0*r*r)+0.085*exp(-15.0*r*r))*(1.0-smoothstep(0.32,0.5,r));
        gl_FragColor=vec4(vec3(1.,0.486,0.139),intensity*dusk);
      }
    `,
  });
  const glints=new THREE.InstancedMesh(geometry,material,sources.length);
  const frame=new THREE.Matrix4();
  sources.forEach(({center,r},i)=>glints.setMatrixAt(i,frame.makeScale(r,r,r).setPosition(center)));
  glints.layers.set(1);
  glints.renderOrder=2;
  estate.add(glints);
  return sources.length;
}
