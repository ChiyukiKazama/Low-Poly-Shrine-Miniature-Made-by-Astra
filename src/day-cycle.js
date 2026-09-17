import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// Identical midnight endpoints make both sides of the slider the same world state.
const keys = [
  [0,   '#12192e', '#393456', '#8498d2', '#333058', '#9aafe3', 0,    0.45, 0.57, 1],
  [4.5, '#1c2543', '#5a4c74', '#989ecb', '#463458', '#e2a6c8', 0,    0.55, 0.62, 0.95],
  [5.8, '#777394', '#e6aaa5', '#e0bdd4', '#715c7e', '#ffb285', 0.3,  0.85, 0.56, 0.65],
  [7.2, '#a8bbd0', '#f2d6c2', '#ffe0c9', '#817895', '#ffd0a4', 1.65, 1.65, 0.72, 0.10],
  [10,  '#c7d9e2', '#f4e9de', '#fff3df', '#85859d', '#fff0d6', 2.65, 2.0,  0.85, 0],
  [14,  '#ced5e2', '#efe6e4', '#fff1e4', '#7e7798', '#fff0d8', 2.75, 2.05, 0.95, 0],
  [16.5,'#cebfda', '#efdbcd', '#ffe1cc', '#847294', '#ffca9b', 2.15, 1.80, 0.95, 0.03],
  [18,  '#9983ad', '#e9b0a0', '#e2b6cc', '#635177', '#ffac75', 1.1,  1.05, 0.74, 0.35],
  [19.2,'#514f7b', '#a382a1', '#a9a5d9', '#423656', '#d2acd6', 0.10, 0.62, 0.73, 0.82],
  [20.5,'#242c49', '#514769', '#92a0d6', '#393258', '#9aafe3', 0,    0.48, 0.63, 1],
  [24,  '#12192e', '#393456', '#8498d2', '#333058', '#9aafe3', 0,    0.45, 0.57, 1],
].map(([hour, top, bottom, sky, ground, sunlight, sun, ambient, moon, night]) => ({
  hour, top:new THREE.Color(top), bottom:new THREE.Color(bottom), sky:new THREE.Color(sky),
  ground:new THREE.Color(ground), sunlight:new THREE.Color(sunlight), sun, ambient, moon, night,
}));

export function sampleDay(hour) {
  const h = THREE.MathUtils.clamp(Number.isFinite(hour) ? hour : 15, 0, 24);
  let next = keys.findIndex(k => k.hour > h);
  if(next === -1) next = keys.length-1;
  const a=keys[next-1], b=keys[next];
  const t=THREE.MathUtils.smoothstep(h,a.hour,b.hour);
  const result={hour:h};
  for(const name of ['top','bottom','sky','ground','sunlight'])result[name]=a[name].clone().lerp(b[name],t);
  for(const name of ['sun','ambient','moon','night'])result[name]=THREE.MathUtils.lerp(a[name],b[name],t);
  return result;
}

export function createDayCycle({renderer,scene,camera,sun,ambient,rim,materials,nightLights,waterMaterial,ground,motes}) {
  const skyMaterial = new THREE.ShaderMaterial({
    uniforms: { top:{value:new THREE.Color()}, bottom:{value:new THREE.Color()}, night:{value:0}, time:{value:0}, aspect:{value:1} },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.0,1.0); }',
    fragmentShader: `
      uniform vec3 top; uniform vec3 bottom; uniform float night; uniform float time; uniform float aspect;
      varying vec2 vUv;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){
        vec3 color=mix(bottom,top,smoothstep(0.04,1.0,vUv.y));
        vec2 grid=vUv*vec2(90.0*aspect,90.0); vec2 cell=floor(grid);
        float rnd=hash(cell); vec2 center=vec2(hash(cell+1.7),hash(cell+6.3));
        float star=(1.0-smoothstep(0.012,0.075,length(fract(grid)-center)))*step(0.986,rnd);
        float twinkle=0.65+0.35*sin(time*0.55+rnd*80.0);
        color+=vec3(0.52,0.56,0.82)*star*night*twinkle*smoothstep(0.30,0.85,vUv.y);
        gl_FragColor=vec4(color,1.0);
      }
    `,
    depthTest:false, depthWrite:false,
  });
  const background=new THREE.Mesh(new THREE.PlaneGeometry(2,2),skyMaterial);
  background.frustumCulled=false;background.renderOrder=-1000;scene.add(background);
  const target = new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType});
  target.samples=2;
  const composer=new EffectComposer(renderer,target);
  composer.addPass(new RenderPass(scene,camera));
  const bloom=new UnrealBloomPass(new THREE.Vector2(1,1),0.15,0.40,1.12);
  composer.addPass(bloom);composer.addPass(new OutputPass());

  const slider=document.querySelector('#time-slider');
  const timeLabel=document.querySelector('#time-value');
  const periodLabel=document.querySelector('#time-period');
  let requested=Number(slider.value)/60,current=requested,lastApplied=-1,state=sampleDay(current);
  let animTime=0;
  const dayWater=new THREE.Color('#78b9ba'), nightWater=new THREE.Color('#334e78');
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
    skyMaterial.uniforms.top.value.copy(state.top);skyMaterial.uniforms.bottom.value.copy(state.bottom);skyMaterial.uniforms.night.value=state.night;
    ambient.color.copy(state.sky);ambient.groundColor.copy(state.ground);ambient.intensity=state.ambient;
    sun.color.copy(state.sunlight);sun.intensity=state.sun;
    // A genuine moving sun changes which side of the buildings receives direct light.
    const angle=(hour-6)/12*Math.PI;
    sun.position.set(-Math.cos(angle)*24,THREE.MathUtils.lerp(Math.max(8,Math.sin(angle)*27),18,state.night),8);
    sun.target.position.set(0,0,-2);sun.target.updateMatrixWorld();
    rim.color.set('#9baeff');rim.intensity=state.moon;rim.position.set(8,15,-14);
    materials.glow.emissiveIntensity=0.12+state.night*1.50;
    materials.window.emissiveIntensity=0.015+state.night*0.36;
    materials.spirit.emissiveIntensity=0.12+state.night*0.90;
    materials.bloom.emissiveIntensity=0.03+state.night*1.6;
    materials.grassGlow.emissiveIntensity=state.night*1.05;
    materials.sacredBark.emissiveIntensity=0.16+state.night*0.90;
    materials.sacredFace.emissiveIntensity=0.18+state.night*1.10;
    materials.sacredFoliage.forEach(m=>{m.emissiveIntensity=state.night*0.09;});
    nightLights.forEach(({light,power})=>{light.intensity=power*state.night;});
    waterMaterial.color.copy(dayWater).lerp(nightWater,state.night);
    waterMaterial.emissive.set('#48649c');waterMaterial.emissiveIntensity=state.night*0.055;
    ground.material.opacity=0.19-state.night*0.09;
    bloom.strength=0.10+state.night*0.20;
    renderer.toneMappingExposure=1.06+state.night*0.06;
    const style=document.documentElement.style;
    // Stable contrast keeps the time readable even in the midtones of sunset.
    style.setProperty('--ink','#e9deef');
    style.setProperty('--panel','rgba(38,32,55,0.76)');
    style.setProperty('--panel-border','rgba(235,219,245,0.18)');
    lastApplied=hour;
  }
  apply(current);
  return {
    update(dt,reducedMotion){
      // Small easing removes abrupt jumps when the track is clicked, while minute steps remain continuous.
      current=THREE.MathUtils.damp(current,requested,12,dt);
      if(Math.abs(current-requested)<0.0005)current=requested;
      if(current!==lastApplied)apply(current);
      if(!reducedMotion)animTime+=dt;
      skyMaterial.uniforms.time.value=animTime;
      motes.visible=state.night>0.15;
    },
    resize(w,h){composer.setSize(w,h);skyMaterial.uniforms.aspect.value=w/h;},
    render(){composer.render();},
    get snapshot(){return {hour:current,requested,night:state.night,sunIntensity:sun.intensity,ambientIntensity:ambient.intensity,localLights:nightLights.length,localLightIntensity:nightLights.reduce((sum,{light})=>sum+light.intensity,0),skyTop:state.top.getHexString(),skyBottom:state.bottom.getHexString()};},
  };
}
