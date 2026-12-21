import * as THREE from 'three';
import { walkRoutes } from './walk-routes.js';

export function gardenWalk(canvas,controls,reset,redraw) {
  const camera=new THREE.PerspectiveCamera(60,1,0.055,170);
  camera.layers.enable(1);
  const routes=walkRoutes();
  let active=false,playing=false,route=0,t=0,yaw=0,pitch=0;
  let drag=null,lastTap=null,movingTime=0;
  function updateCamera(){
    const p=routes[route].pose(t);
    camera.position.copy(p.position);
    camera.rotation.set(THREE.MathUtils.clamp(p.pitch+pitch,-1.34,1.38),-p.yaw-yaw,0,'YXZ');
    camera.updateMatrixWorld();
    redraw();
  }
  function seek(progress,index=route){
    if(!active||index!==route)yaw=pitch=0;
    controls.enabled=false;
    active=true;playing=false;
    route=index;
    t=THREE.MathUtils.clamp(progress,0,1);
    updateCamera();
  }
  function start(index){
    yaw=pitch=movingTime=0;
    drag=null;
    seek(0,index);
    playing=true;
  }
  function exit(home){
    active=false;playing=false;drag=null;
    controls.enabled=true;
    if(home)reset();
    redraw();
  }
  function toggle(){
    if(!active)start(0);
    else if(t>=1)start(route);
    else {
      playing=!playing;
      movingTime=0;
      // Resume along the shortest arc even after several full turns by hand.
      yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));
    }
    redraw();
  }
  function advance(delta){
    seek(t+delta/routes[route].length);
  }
  function key(event){
    if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey)return;
    if(event.target.matches('input[type=range]')&&!['Escape','0','1','2','3',' '].includes(event.key))return;
    const k=event.key.toLowerCase();
    if(k==='0'||k==='escape')exit(k==='0');
    else if(['1','2','3'].includes(k)){if(!event.repeat)start(Number(k)-1);}
    else if(k===' '){if(!event.repeat)toggle();}
    else if(active&&['arrowup','w','arrowdown','s'].includes(k))advance((k==='arrowup'||k==='w')?0.96:-0.96);
    else if(active&&['arrowleft','a','arrowright','d'].includes(k)){
      playing=false;yaw+=(k==='arrowleft'||k==='a')?-0.146:0.146;updateCamera();
    } else if(active&&(k==='home'||k==='end')){yaw=pitch=0;seek(k==='home'?0:1);}
    else return;
    event.preventDefault();
  }
  window.addEventListener('keydown',key);
  const requested=new URLSearchParams(location.search).get('walk');
  if(['1','2','3'].includes(requested))start(Number(requested)-1);
  function at(clientX,clientY) {
    if(active){exit(false);return;}
    // Double tapping either waterside building also selects its branch on touch screens.
    const rect=canvas.getBoundingClientRect();
    const target=new THREE.Vector2(clientX-rect.left,clientY-rect.top);
    const projected=point=>{
      const p=new THREE.Vector3(...point).project(controls.object);
      return new THREE.Vector2((1+p.x)*rect.width/2,(1-p.y)*rect.height/2);
    };
    const radius=THREE.MathUtils.clamp(rect.width*controls.object.zoom*4.1/(controls.object.right-controls.object.left),18,122);
    const east=[[13.44,4,35.35],[17.55,2,34],[7.62,1.5,42],[21.57,3,12]];
    const west=[[-18,3,23],[-18,3,37],[-21.55,3,31],[-21.55,3,34]];
    const near=places=>places.some(point=>target.distanceTo(projected(point))<radius);
    start(near(east)?1:near(west)?2:0);
  }
  canvas.addEventListener('dblclick',e=>{
    if(e.sourceCapabilities?.firesTouchEvents)return;
    e.preventDefault();at(e.clientX,e.clientY);
  });
  canvas.addEventListener('contextmenu',e=>{if(active)e.preventDefault();});
  canvas.addEventListener('wheel',e=>{
    if(!active)return;
    e.preventDefault();
    const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
    advance(THREE.MathUtils.clamp(-pixels*0.013,-3.2,3.2));
  },{passive:false});
  canvas.addEventListener('pointerdown',e=>{
    canvas.focus({preventScroll:true});
    if(!e.isPrimary){drag=null;lastTap=null;return;}
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,moved:false,time:performance.now()};
    if(active)canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&dx*dx+dy*dy<16)return;
    drag.moved=true;
    if(!active)return;
    playing=false;
    const speed=1.85/Math.min(canvas.clientWidth,canvas.clientHeight);
    yaw=drag.yaw-dx*speed;
    pitch=THREE.MathUtils.clamp(drag.pitch+dy*speed,-1.37,1.37);
    updateCamera();
  });
  canvas.addEventListener('pointercancel',()=>{drag=null;lastTap=null;});
  canvas.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const now=performance.now(),tap=!drag.moved&&now-drag.time<380;
    drag=null;
    if(!tap){lastTap=null;return;}
    if(e.pointerType==='touch'){
      if(lastTap&&now-lastTap.time<350&&Math.hypot(lastTap.x-e.clientX,lastTap.y-e.clientY)<30){
        lastTap=null;at(e.clientX,e.clientY);return;
      }
      lastTap={x:e.clientX,y:e.clientY,time:now};
    }
    if(active&&e.button===0)toggle();
  });
  return {
    camera,seek,
    resize(w,h){
      camera.aspect=w/h;
      camera.fov=THREE.MathUtils.lerp(81,60,THREE.MathUtils.smoothstep(camera.aspect,0.45,1.47));
      camera.updateProjectionMatrix();
    },
    update(dt) {
      if(!active||!playing)return;
      // Never catch up for a shader compile or a suspended browser tab.
      dt=Math.min(dt,1/30);
      const path=routes[route];
      const startEase=THREE.MathUtils.smoothstep(movingTime,0,0.62);
      const endEase=Math.min(1,Math.sqrt((1-t)*path.length/0.83));
      const offset=Math.hypot(yaw,pitch);
      const speed=path.speedAt(t)*startEase*endEase*(1-THREE.MathUtils.smoothstep(offset,0.2,1.32));
      t=Math.min(1,t+speed*dt/path.length);
      movingTime+=dt;
      const turn=Math.min(1-Math.exp(-4*dt),1.28*dt/Math.max(offset,0.001));
      yaw*=1-turn;
      pitch*=1-turn;
      updateCamera();
      if(t>=1)playing=false;
    },
    get active(){return active;},
    get state(){return {active,playing,route:route+1,name:routes[route].name,progress:t};},
  };
}
