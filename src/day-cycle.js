import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { WaterMistPass } from './water-mist.js';

// Identical midnight endpoints make both sides of the slider the same world state.
const keys = [
  [0,   '#121932', '#51456c', '#9ba9df', '#4c457a', '#9aafe3', 0,    0.67, 0.76, 1],
  [4.5, '#222e54', '#70527e', '#a9b7df', '#59466e', '#e2a6c8', 0,    0.68, 0.82, 0.95],
  [5.8, '#777394', '#e6aaa5', '#e0bdd4', '#715c7e', '#ffb285', 0.3,  0.85, 0.56, 0.65],
  [7.2, '#a8bbd0', '#f2d6c2', '#ffe0c9', '#817895', '#ffd0a4', 1.65, 1.65, 0.72, 0.10],
  [10,  '#86b8ce', '#ffefd8', '#fff3df', '#85859d', '#fff0d6', 2.65, 2.0,  0.85, 0],
  [14,  '#98bdd3', '#ffefdf', '#fff1e4', '#7e7798', '#fff0d8', 2.68, 1.97, 0.89, 0],
  [16.5,'#b5a7cf', '#ffd9b6', '#ffe1cc', '#847294', '#ffca9b', 2.15, 1.80, 0.95, 0.03],
  [18,  '#9983ad', '#e9b0a0', '#e2b6cc', '#635177', '#ffac75', 1.1,  1.05, 0.74, 0.35],
  [19.2,'#514f7b', '#a382a1', '#a9a5d9', '#423656', '#d2acd6', 0.10, 0.62, 0.73, 0.82],
  [20.5,'#233054', '#675381', '#aeb9df', '#504274', '#9aafe3', 0,    0.69, 0.84, 1],
].map(([hour, top, bottom, sky, ground, sunlight, sun, ambient, moon, night]) => ({
  hour, top:new THREE.Color(top), bottom:new THREE.Color(bottom), sky:new THREE.Color(sky),
  ground:new THREE.Color(ground), sunlight:new THREE.Color(sunlight), sun, ambient, moon, night,
}));
keys.push({...keys[0],hour:24});

export function sampleDay(hour) {
  const h = THREE.MathUtils.clamp(Number.isFinite(hour) ? hour : 15, 0, 24);
  // Sample midnight from its key at both ends; lerping by 1 can change the last bit.
  const localHour=h%24;
  const next=keys.findIndex(k=>k.hour>localHour);
  const a=keys[next-1], b=keys[next];
  const t=THREE.MathUtils.smoothstep(localHour,a.hour,b.hour);
  const result={hour:h};
  for(const name of ['top','bottom','sky','ground','sunlight'])result[name]=a[name].clone().lerp(b[name],t);
  for(const name of ['sun','ambient','moon','night'])result[name]=THREE.MathUtils.lerp(a[name],b[name],t);
  return result;
}

export function createDayCycle({renderer,scene,camera,sun,ambient,rim,materials,nightLights,pond,lowerPond,ground,motes}) {
  const skyMaterial = new THREE.ShaderMaterial({
    uniforms: {
      top:{value:new THREE.Color()}, bottom:{value:new THREE.Color()}, night:{value:0},
      time:{value:0}, aspect:{value:1}, altitude:{value:0},
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 skyRay;
      void main(){
        vUv=uv;
        vec3 eyeRay=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.0);
        skyRay=eyeRay*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.0,1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 top; uniform vec3 bottom; uniform float night; uniform float time; uniform float aspect;
      uniform float altitude;
      varying vec2 vUv;
      varying vec3 skyRay;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float ridge(float x){
        return sin(x*3.2)*0.039+sin(6.2*x+1.3)*0.026+sin(12.0*x+1.0)*0.015+
          sin(26.8*x)*0.006+sin(51.0*x+0.4)*0.003;
      }
      void main(){
        vec2 p=vec2((vUv.x-0.5)*aspect,vUv.y);
        // Horizon, moon and stars remain fixed in the garden while the visitor
        // turns their head. The orthographic display keeps its painted backdrop.
        vec3 ray=normalize(skyRay);
        vec2 sphere=vec2(atan(ray.x,-ray.z),asin(clamp(ray.y,-1.0,1.0)));
        if(!isOrthographic)p=vec2(sphere.x*0.831,0.5+sphere.y*0.87);
        float y=p.y;
        vec3 color=mix(bottom,top,isOrthographic?smoothstep(0.15,1.08,y):smoothstep(0.35,0.97,y));
        float portrait=1.0-smoothstep(0.55,1.05,aspect);
        vec2 orb=p-vec2(-min(aspect*0.303,0.56),mix(0.654+altitude*0.15,0.846+altitude*0.03,portrait));
        if(!isOrthographic)orb=p-vec2(-0.295,0.687+altitude*0.198);
        float r=length(orb);
        float radius=isOrthographic?mix(0.048,0.035,portrait):0.052;
        vec3 sunlight=mix(vec3(2.0,0.63,0.26),vec3(1.85,1.30,0.87),altitude);
        vec3 light=mix(sunlight,vec3(0.58,0.69,1.18),night);
        color+=light*(0.29-0.17*night)*exp(-r*9.6);
        color=mix(color,light,(1.0-smoothstep(radius-0.0007,radius+0.0007,r))*(0.68+0.26*night));
        // Long brush-like strips of mist cross the lower rim of the disc.
        vec2 q=orb/radius;
        float brush=smoothstep(0.01,0.10,0.12-abs(q.y+0.58)-0.045*abs(q.x-0.41));
        brush+=smoothstep(0.005,0.049,0.06-abs(q.y+0.71)-0.028*abs(q.x-1.26));
        brush+=smoothstep(0.004,0.047,0.063-abs(q.y-0.83)-0.035*abs(q.x+2.18));
        color=mix(color,mix(top,bottom,0.46),0.36*brush);
        vec2 grid=isOrthographic?vUv*vec2(90.0*aspect,90.0):p*83.0;
        vec2 cell=floor(grid);
        float rnd=hash(cell); vec2 center=vec2(hash(cell+1.7),hash(cell+6.3));
        float star=(1.0-smoothstep(0.012,0.075,length(fract(grid)-center)))*step(0.986,rnd);
        float twinkle=0.65+0.35*sin(time*0.55+rnd*80.0);
        color+=vec3(0.52,0.56,0.82)*star*night*twinkle*smoothstep(0.45,0.85,y)*smoothstep(0.052,0.08,r);
        // Two ink washes disappear into mist above the display surface.
        vec3 ink=mix(vec3(0.14,0.24,0.36),vec3(0.013,0.014,0.056),night);
        float farLine=0.541+ridge(p.x*1.83+3.6)+abs(p.x)*0.075;
        float nearLine=0.424+ridge(p.x*2.26+1.8)+abs(p.x)*0.11;
        if(!isOrthographic) {
          float phase=1.27*ray.x+0.61*ray.z;
          farLine=0.637+ridge(phase*1.96-2.12)+0.035*sin(5.0*phase);
          nearLine=0.562+ridge(phase*2.43+3.7);
        }
        float farWash=(1.0-smoothstep(farLine-0.002,farLine+0.002,y))*smoothstep(0.25,0.6,y);
        float nearWash=(1.0-smoothstep(nearLine-0.001,nearLine+0.002,y))*smoothstep(0.17,0.50,y);
        color=mix(color,ink,farWash*(isOrthographic?0.18:0.294));
        color=mix(color,ink,nearWash*(isOrthographic?0.25:0.402));
        if(!isOrthographic){
          float mist=1.0-smoothstep(0.0,0.069,abs(y-0.552-0.016*sin(12.0*ray.x+8.0*ray.z)));
          color=mix(color,bottom,0.337*mist);
        }
        float haze=(1.0-smoothstep(0.0,0.14,abs(y-0.40)));
        color+=light*haze*0.04;
        color*=1.0-0.127*smoothstep(0.28,1.03,length(vUv-0.5)*1.4);
        color*=0.976+0.048*hash(floor(gl_FragCoord.xy));
        gl_FragColor=vec4(color,1.0);
      }
    `,
    depthTest:false, depthWrite:false,
  });
  const background=new THREE.Mesh(new THREE.PlaneGeometry(2,2),skyMaterial);
  background.frustumCulled=false;background.renderOrder=-1000;scene.add(background);
  const target = new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType});
  const composer=new EffectComposer(renderer,target);
  // The mist and output passes swap twice, so only the garden buffer
  // needs multisampling and a depth attachment.
  composer.readBuffer.samples=2;
  composer.readBuffer.depthTexture=new THREE.DepthTexture(1,1);
  composer.writeBuffer.depthBuffer=false;
  const gardenPass=new RenderPass(scene,camera);
  composer.addPass(gardenPass);
  const waterMist=new WaterMistPass();
  composer.addPass(waterMist);
  const bloom=new UnrealBloomPass(new THREE.Vector2(1,1),0.15,0.40,1.12);
  composer.addPass(bloom);composer.addPass(new OutputPass());

  const slider=document.querySelector('#time-slider');
  const initialHour=new URLSearchParams(location.search).get('hour');
  if(initialHour?.trim()&&initialHour>=0&&initialHour<=24)slider.value=String(Math.round(Number(initialHour)*60));
  const timeLabel=document.querySelector('#time-value');
  const periodLabel=document.querySelector('#time-period');
  let requested=Number(slider.value)/60,current=requested,lastApplied=-1,state=sampleDay(current);
  let animTime=0;
  const dayWater=new THREE.Color('#338684'), nightWater=new THREE.Color('#274675');
  const mist=new THREE.FogExp2(0xffffff,0.013);
  scene.fog=mist;
  const waterMaterial=pond.material;
  function period(h){return h<5?'深夜':h<7?'破晓':h<11?'清晨':h<14?'日中':h<17?'午后':h<19?'黄昏':h<21?'暮色':'夜樱';}
  function readSlider(){
    requested=Number(slider.value)/60;
    const minutes=Math.round(requested*60);
    const text=`${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
    timeLabel.value=text;periodLabel.textContent=period(requested===24?0:requested);
    slider.setAttribute('aria-valuetext',`${text} ${periodLabel.textContent}`);
  }
  slider.addEventListener('input',readSlider);readSlider();
  function apply(hour){
    state=sampleDay(hour);
    waterMist.setLight(state);
    mist.color.copy(state.bottom).lerp(state.top,0.45).multiplyScalar(0.88-state.night*0.59);
    skyMaterial.uniforms.top.value.copy(state.top);skyMaterial.uniforms.bottom.value.copy(state.bottom);skyMaterial.uniforms.night.value=state.night;
    ambient.color.copy(state.sky);ambient.groundColor.copy(state.ground);ambient.intensity=state.ambient;
    sun.color.copy(state.sunlight);sun.intensity=state.sun;
    // A genuine moving sun changes which side of the buildings receives direct light.
    const angle=(hour%24-6)/12*Math.PI;
    skyMaterial.uniforms.altitude.value=Math.abs(Math.sin(angle));
    sun.position.set(-Math.cos(angle)*96,THREE.MathUtils.lerp(Math.max(34,Math.sin(angle)*108),78,state.night),51);
    renderer.shadowMap.needsUpdate=true;
    sun.target.position.set(0,4,11);sun.target.updateMatrixWorld();
    rim.color.set('#9baeff');rim.intensity=state.moon;rim.position.set(8,15,-14);
    materials.glow.emissiveIntensity=0.12+state.night*2.18;
    materials.window.emissiveIntensity=0.015+state.night*0.515;
    materials.spirit.emissiveIntensity=0.12+state.night*0.90;
    materials.grassGlow.emissiveIntensity=state.night*1.05;
    materials.petal.emissiveIntensity=state.night*0.24;
    materials.sacredBark.emissiveIntensity=0.16+state.night*0.90;
    materials.sacredFace.emissiveIntensity=0.18+state.night*1.10;
    materials.sacredFoliage.forEach(m=>{m.emissiveIntensity=state.night*0.13;});
    nightLights.forEach(({light,power})=>{light.intensity=power*state.night;});
    waterMaterial.color.copy(dayWater).lerp(nightWater,state.night);
    waterMaterial.emissive.set('#48649c');waterMaterial.emissiveIntensity=state.night*0.055;
    lowerPond.material.color.copy(waterMaterial.color).multiplyScalar(0.87);
    lowerPond.material.emissive.copy(waterMaterial.emissive);
    lowerPond.material.emissiveIntensity=state.night*0.08;
    ground.material.opacity=0.22-state.night*0.1;
    bloom.strength=0.10+state.night*0.20;
    renderer.toneMappingExposure=1.06+state.night*0.06;
    const style=document.documentElement.style;
    const dark=state.night>0.57;
    style.setProperty('--ink',dark?'#fbefdf':'#442f3a');
    style.setProperty('--accent',dark?'#edb97f':'#aa493d');
    style.setProperty('--panel',dark?'rgba(35,29,57,0.79)':'rgba(255,249,233,0.72)');
    style.setProperty('--panel-border',dark?'#ffd6a052':'#b4906361');
    lastApplied=hour;
  }
  apply(current);
  return {
    update(dt,reducedMotion){
      // Small easing removes abrupt jumps when the track is clicked, while minute steps remain continuous.
      current=THREE.MathUtils.damp(current,requested,12,dt);
      if(Math.abs(current-requested)<0.0005)current=requested;
      const changed=current!==lastApplied;
      if(changed)apply(current);
      if(!reducedMotion)animTime+=dt;
      skyMaterial.uniforms.time.value=animTime;
      waterMist.uniforms.time.value=animTime;
      motes.visible=state.night>0.15;
      return changed;
    },
    resize(w,h){composer.setSize(w,h);skyMaterial.uniforms.aspect.value=w/h;},
    render(active=camera){
      renderer.info.reset();
      mist.density=active.isPerspectiveCamera?0.0127:0;
      gardenPass.camera=active;
      waterMist.camera=active;
      pond.update(active,current,state.night,animTime);
      lowerPond.update(active,current,state.night,animTime);
      composer.render();
    },
    get snapshot(){return {hour:current,requested,night:state.night,sunIntensity:sun.intensity,ambientIntensity:ambient.intensity,localLights:nightLights.length,localLightIntensity:nightLights.reduce((sum,{light})=>sum+light.intensity,0),skyTop:state.top.getHexString(),skyBottom:state.bottom.getHexString()};},
  };
}
