import * as THREE from 'three';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { eastWater,randomStream } from './estate-layout.js';
import { impacts,springMouth } from './waterfall.js';

// One repeating field, sampled in world space, keeps the wisps anchored
// when the camera orbits. No image decoders or requests in the file build.
function turbulence() {
  const n=32,rng=randomStream(832),data=new Uint8Array(n**3);
  for(let i=0;i<data.length;i++)data[i]=rng(0,256);
  const volume=new THREE.Data3DTexture(data,n,n,n);
  volume.format=THREE.RedFormat;
  volume.minFilter=volume.magFilter=THREE.LinearFilter;
  volume.wrapS=volume.wrapT=volume.wrapR=THREE.RepeatWrapping;
  volume.needsUpdate=true;
  return volume;
}

// The first pass draws the opaque garden and water. Copy its colour as the
// background, then integrate only pixels inside the projected mist bounds.
// A separate output buffer lets us sample the original depth without feedback.
export class WaterMistPass extends Pass {
  constructor() {
    super();
    this.scene=new THREE.Scene();
    this.uniforms={
      sceneDepth:{value:null},inverseProjection:{value:null},field:{value:turbulence()},
      tint:{value:new THREE.Color()},time:{value:0},stillness:{value:0},
    };
    const material=new THREE.ShaderMaterial({
      uniforms:this.uniforms,transparent:true,side:THREE.BackSide,depthWrite:false,depthTest:false,
      vertexShader:`
        attribute vec3 profile;
        varying vec3 eye,center,radii,params,anchor;
        void main(){
          anchor=instanceMatrix[3].xyz;
          radii=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
          params=profile;
          center=(modelViewMatrix*vec4(anchor,1.0)).xyz;
          eye=(modelViewMatrix*instanceMatrix*vec4(position,1.0)).xyz;
          gl_Position=projectionMatrix*vec4(eye,1.0);
        }
      `,
      fragmentShader:`
        uniform highp sampler3D field;
        uniform highp sampler2D sceneDepth;
        uniform mat4 inverseProjection;
        uniform float time,stillness;
        uniform vec3 tint;
        varying vec3 eye,center,radii,params,anchor;

        void main(){
          // Intersect the view ray with the ellipsoid, clipping its back
          // against the nearest rock, petal, pillar, or water surface.
          vec3 ray=isOrthographic?vec3(0.,0.,-1.):normalize(eye);
          vec3 start=isOrthographic?vec3(eye.xy,0.):vec3(0.);
          vec3 rd=(ray*mat3(viewMatrix))/radii;
          vec3 ro=((start-center)*mat3(viewMatrix))/radii;
          float speed2=dot(rd,rd);
          float middle=-dot(rd,ro)/speed2;
          vec3 nearest=ro+rd*middle;
          float radius2=1.0-dot(nearest,nearest);
          if(radius2<=0.0) discard;
          float span=sqrt(radius2/speed2);
          float depth=texelFetch(sceneDepth,ivec2(gl_FragCoord.xy),0).r;
          vec4 hit=inverseProjection*vec4(0.,0.,depth*2.0-1.0,1.);
          float first=max(0.0,middle-span);
          float last=min(hit.z/(hit.w*ray.z),middle+span);
          if(last<=first) discard;

          float spray=params.y;
          vec3 drift=mix(vec3(0.21,0.012,0.095),vec3(0.19,0.34,0.095),spray);
          vec3 scale=mix(vec3(0.66,2.5,0.85),vec3(1.98,2.35,1.99),spray);
          const int steps=9;
          float ds=(last-first)/float(steps),density=0.0;
          for(int i=0;i<steps;i++){
            vec3 p=ro+rd*(first+(float(i)+0.5)*ds);
            vec3 world=anchor+p*radii;
            // The pond itself is translucent and doesn't write depth.
            float above=smoothstep(-0.015,0.15,world.y-params.z);
            vec3 q=(world-drift*time)*scale/32.0;
            float billow=texture(field,q).r;
            billow+=0.42*texture(field,2.39*q.yzx+vec3(0.0,0.0,0.013*time)).r;
            float fade=max(0.0,1.0-dot(p,p));
            density+=fade*fade*above*smoothstep(0.47,0.99,billow);
          }
          float amount=params.x*mix(stillness,1.0,spray);
          float opacity=1.0-exp(-amount*ds*density);
          gl_FragColor=vec4(tint,opacity);
        }
      `,
    });
    // x, y, z, radii, extinction, updraft fraction, surface elevation.
    const patches=[];
    for(const {x,y,z,r} of impacts){
      patches.push([x+0.33*r,y+0.39*r,z,1.51*r,1.18*r,2.35*r,0.69/r,1,y]);
    }
    patches.push(
      [14.72,0.44,4.45,3.36,1.17,4.83,0.29,0.74,0],
      [15.94,0.34,5.1,4.1,0.67,5.36,0.21,0.29,0],
      [13.06,0.46,13.72,5.53,0.91,5.85,0.17,0,0],
      [5.05,0.53,27.4,7.06,0.77,3.8,0.15,0,0],
      [-10.36,0.46,35.55,6.51,0.98,3.5,0.145,0,0],
      [13.81,0.38,43.71,6.32,0.88,4.25,0.15,0,0],
      [springMouth.x,eastWater+0.23,springMouth.z+0.22,1.23,0.81,1.47,0.38,0.87,eastWater],
      [3.34,eastWater+0.29,-6.34,4.27,0.61,5.73,0.155,0,eastWater],
    );
    const geometry=new THREE.BoxGeometry(2,2,2),profile=[];
    const volumes=new THREE.InstancedMesh(geometry,material,patches.length);
    patches.forEach(([x,y,z,w,h,d,strength,updraft,level],i)=>{
      volumes.setMatrixAt(i,new THREE.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
      profile.push(strength,updraft,level);
    });
    geometry.setAttribute('profile',new THREE.InstancedBufferAttribute(new Float32Array(profile),3));
    this.scene.add(volumes);
  }

  setLight(state) {
    const {night,sky,hour}=state;
    const {tint,stillness}=this.uniforms;
    tint.value.set('#c3f2fa').lerp(sky,0.37).multiplyScalar(0.82-0.635*night);
    const morning=1-THREE.MathUtils.smoothstep(Math.abs(hour-6),0,4);
    stillness.value=0.32+0.52*morning+0.23*night;
  }

  render(renderer,writeBuffer,readBuffer) {
    this.scene.background=readBuffer.texture;
    this.uniforms.sceneDepth.value=readBuffer.depthTexture;
    this.uniforms.inverseProjection.value=this.camera.projectionMatrixInverse;
    renderer.setRenderTarget(writeBuffer);
    renderer.render(this.scene,this.camera);
  }
}
