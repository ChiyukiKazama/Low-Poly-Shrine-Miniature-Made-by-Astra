import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createDayCycle } from './day-cycle.js';
import { shrineCraft } from './shrine-craft.js';
import { cherryCrowns } from './canopy.js';
import { plantWaterGarden } from './pond-garden.js';
import { createPond,pondKoi,waterLevel,isWater,pondShape,pondSurface,islands } from './pond.js';
import './style.css';
import { branchGeometry, bladeGeometry, sacredBarkTextures, sacredFaceTextures } from './organic-geometry.js';
import { waterHallPose, walkwayRoute, pavilionCenter, walkwayWidth, walkwayTop, walkwaySections } from './walkway-layout.js';
import { site,precinct,courtPoint,eastWater } from './estate-layout.js';
import { buildGround,buildStand } from './faceted-ground.js';
import { gardenCraft } from './garden-craft.js';
import { lakesideBuildings } from './lakeside-buildings.js';
import { gardenTrail } from './walk-routes.js';
import { gardenWalk } from './garden-walk.js';
import { lakeDetails } from './lake-details.js';
import { woodland } from './woodland.js';
import { plantBanks } from './garden-banks.js';
import { gardenLighting } from './garden-lighting.js';

// Every object is modeled here; the garden has no remote asset dependencies.
const canvas = document.querySelector('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.shadowMap.enabled = true;
// Only the sun moves relative to the stationary shadow casters.
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.info.autoReset = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.17;
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera();
camera.layers.enable(1);
const homeTarget = new THREE.Vector3(0,6,site.centerZ);
function initialView(aspect) {
  const t=THREE.MathUtils.smoothstep(aspect,0.52,1.28);
  const theta=THREE.MathUtils.lerp(0.138,0.72,t);
  const elevation=THREE.MathUtils.lerp(0.74,0.475,t);
  return new THREE.Vector3().setFromSphericalCoords(155,Math.PI/2-elevation,theta).add(homeTarget);
}
const homePosition=initialView(innerWidth/innerHeight);
camera.position.copy(homePosition);
const controls = new OrbitControls(camera, canvas);
controls.target.copy(homeTarget);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.enablePan = true;
controls.screenSpacePanning = true;
controls.panSpeed = 0.7;
controls.mouseButtons = { LEFT:THREE.MOUSE.ROTATE, MIDDLE:THREE.MOUSE.DOLLY, RIGHT:THREE.MOUSE.PAN };
controls.minZoom = 0.65;
controls.maxZoom = 14;
controls.zoomToCursor = true;
controls.minPolarAngle = 0.17;
controls.maxPolarAngle = Math.PI * 0.48;
controls.rotateSpeed = 0.65;
controls.zoomSpeed = 1.25;
controls.update();

const ambient = new THREE.HemisphereLight('#fff2e7', '#746d98', 2.5);
scene.add(ambient);
const sun = new THREE.DirectionalLight('#fff0d9', 3.1);
sun.position.set(-8, 17, 9);
sun.castShadow = true;
sun.shadow.mapSize.set(3072,3072);
Object.assign(sun.shadow.camera, {left:-61,right:61,top:61,bottom:-61,near:1,far:285});
sun.shadow.normalBias = 0.049;
sun.shadow.bias = -0.0002;
sun.shadow.radius = 3;
scene.add(sun);
const rim = new THREE.DirectionalLight('#c3c9ff', 1.7);
rim.position.set(6, 10, -9);
scene.add(rim);

let seed = 93108;
function rand(a = 0, b = 1) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return a + (seed / 4294967296) * (b - a); }
const gradient = new THREE.DataTexture(new Uint8Array([92, 92, 92, 255, 155, 155, 155, 255, 207, 207, 207, 255, 255, 255, 255, 255]), 4, 1, THREE.RGBAFormat);
gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
gradient.needsUpdate = true;
function mat(color, extra = {}) { return new THREE.MeshToonMaterial({ color, gradientMap: gradient, ...extra }); }
const M = {
  red: mat('#ad3633'), redLight: mat('#d85c44'), darkRed: mat('#71303c'),
  roof: mat('#394064'), roofLight: mat('#505a7b'), roofDark: mat('#27273f'),
  gold: mat('#c5924d'), goldLight: mat('#ebc887'), wood: mat('#5b3940'),
  bark: mat('#70596c'), barkLight: mat('#875a51'), paper: mat('#fff0d8'),
  indigo: mat('#4a376b',{side:THREE.DoubleSide}), straw: mat('#bd8f58'),
  strawLight: mat('#e2be80'), ink: mat('#242239'),
  wall: mat('#eedcc3'), stone: mat('#92959f'), stoneLight: mat('#b9b7b5'),
  stoneDark: mat('#696d82'), grass: mat('#839762'), moss: mat('#628258'),
  lacquer: mat('#352336'), lacquerEdge: mat('#542e35'), bronze: mat('#9e693b'),
  foliage: [mat('#efaacc'), mat('#e48eb4'), mat('#ce79a8'), mat('#fcc6dc'), mat('#ae6197')],
  leaf: [mat('#6a945e'), mat('#93ae65'), mat('#437567')],
  glow: mat('#ffe4ad', { emissive: '#ffc479', emissiveIntensity: 0.65 }),
  spirit: mat('#c8adff', { emissive: '#9571ff', emissiveIntensity: 1.1 }),
  grassGlow: mat('#ffffff',{vertexColors:true,side:THREE.DoubleSide,emissive:'#70e8d5',emissiveIntensity:0}),
  window: mat('#ffe5ba', { emissive: '#ffc477', emissiveIntensity: 0.1 }),
};
const nightLights = [];
const glowGradient=new THREE.DataTexture(new Uint8Array([0,0,0,255, 0,0,0,255, 8,8,8,255, 35,35,35,255, 85,85,85,255, 150,150,150,255, 210,210,210,255, 255,255,255,255]),1,8,THREE.RGBAFormat);
glowGradient.minFilter=glowGradient.magFilter=THREE.LinearFilter;glowGradient.needsUpdate=true;M.grassGlow.emissiveMap=glowGradient;
const estate = new THREE.Group();
scene.add(estate);
const world = new THREE.Group();
world.position.set(precinct.x,precinct.y,precinct.z);
world.scale.setScalar(precinct.scale);
estate.add(world);
const cube = new THREE.BoxGeometry(1, 1, 1);
const ico = new THREE.IcosahedronGeometry(1, 0);
const ico1 = new THREE.IcosahedronGeometry(1, 1);
function mesh(geo, material, parent = world) {
  const m = new THREE.Mesh(geo, material); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function box(x, y, z, w, h, d, material, parent = world) {
  const m = mesh(cube, material, parent); m.position.set(x, y, z); m.scale.set(w, h, d); return m;
}
function ball(x, y, z, sx, sy, sz, material, parent = world, detail = false) {
  const m = mesh(detail ? ico1 : ico, material, parent); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rand(0, 0.4), rand(0, 6.28), rand(0, 0.3)); return m;
}
function cylinder(x, y, z, top, bottom, h, material, parent = world, sides = 8) {
  const m = mesh(new THREE.CylinderGeometry(top, bottom, h, sides), material, parent); m.position.set(x, y, z); return m;
}
function beam(a, b, radius, material, parent = world, endRadius = radius) {
  const av = new THREE.Vector3(...a), bv = new THREE.Vector3(...b), dv = bv.clone().sub(av);
  const m = mesh(new THREE.CylinderGeometry(endRadius, radius, dv.length(), 7), material, parent);
  m.position.copy(av.add(bv).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv.normalize()); return m;
}
function tube(points, radius, material, parent = world) {
  const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return mesh(new THREE.TubeGeometry(path, Math.max(12, points.length * 5), radius, 5, false), material, parent);
}

// The original garden is embedded in one larger triangulated hillside.
const ground=buildStand({parent:estate,scene,mesh,box,M});
const land=buildGround();
const gardenHeight=land.courtHeightAt;
mesh(land.geometry,mat('#ffffff',{vertexColors:true}),estate);
mesh(land.edge,M.moss,estate);
const lowerPond=createPond(renderer,scene,{level:site.lake,center:[0,26],radius:39,resolution:1024,
  bounds:[[-27,26,0,42],[0,17,26,55],[2,-3,25,19]]});
const lakeGeo=new THREE.PlaneGeometry(55.5,59);
lakeGeo.rotateX(-Math.PI/2);
const lake=mesh(lakeGeo,lowerPond.material,estate);
lake.position.set(0,site.lake,26);
lake.renderOrder=-1;
// Partially buried stones appear only at selected bends, never as tier outlines.
for(const [x,z,r] of [[0.75,0.0,0.42],[0.55,-3.0,0.36],[4.4,-7.05,0.56],[5.8,-9.8,0.43],[-5.7,3.1,0.35],[-0.5,-8.1,0.44],[-5.9,-11.0,0.5]])
  ball(x,gardenHeight(x,z)-r*0.13,z,r,r*0.5,r*0.8,M.stone);

// A slightly bending approach connects the bridge, seven steps and the open forecourt.
for(let row=0;row<5;row++)for(let col=0;col<3;col++) {
  const stone=box(-2.2+(col-1)*0.56+row*0.035,0.065,9.25+row*0.36,0.53,0.1,0.33,M.stoneLight);
  stone.rotation.y=-0.1;
}
for(let i=0;i<7;i++) {
  const x=-1.8-i*0.045,z=4.91-i*0.26,h=(i+1)*0.153;
  box(x,h/2,z,2.2,h,0.32,M.stone);
  box(x,h+0.025,z,2.27,0.055,0.33,M.stoneLight);
}
const approach=new THREE.CatmullRomCurve3([new THREE.Vector3(-2.07,0,3.2),new THREE.Vector3(-1.76,0,1.45),new THREE.Vector3(-1.93,0,-0.22),new THREE.Vector3(-2.47,0,-2.38)]);
// Radial joints follow both inside and outside edges of the bend.
function pavePath(path,rows,width) {
  const edge=(t,f)=>{
    const p=path.getPointAt(t),v=path.getTangentAt(t);
    return [p.x+v.z*width*(f-0.5),p.z-v.x*width*(f-0.5)];
  };
  for(let row=0;row<rows;row++) {
    const start=(row+0.027)/rows,end=(row+0.973)/rows;
    const joints=row%3===1?[0,0.45,1]:row%3===2?[0,0.26,0.63,1]:[0,0.36,0.78,1];
    for(let j=0;j<joints.length-1;j++) {
      const l=joints[j]+0.007,r=joints[j+1]-0.007;
      const corners=[edge(start,l),edge(start,r),edge(end,r),edge(end,l)];
      const h=Math.max(...corners.map(p=>gardenHeight(...p)));
      deckPrism(corners,h+0.048,0.135,(row*2+j)%7?M.stoneLight:M.stone);
    }
  }
}
pavePath(approach,13,1.57);
const rearTrail=[[-4.56,-7.78],[-4.37,-7.18],[-3.81,-6.78],[-3.18,-6.71],
  [-2.51,-6.8],[-1.91,-7.02],[-1.22,-7.07],[-0.58,-6.83],[0.02,-6.64]];
const steppingStones=[...gardenTrail,...rearTrail];
for(const [i,[x,z]] of steppingStones.entries()){
  const r=[0.349,0.325,0.368,0.341][i%4];
  const stone=cylinder(x,gardenHeight(x,z)-0.034,z,r,r+0.035,0.207,i%3===1?M.stone:M.stoneLight,world,6+i%3);
  stone.rotation.y=i*2.4;
}
const landing=walkwaySections(walkwayRoute,walkwayWidth)[0];
const landingBack=point=>[point[0]-0.61,point[1]-0.178];
deckPrism([landing.left,landing.right,landingBack(landing.right),landingBack(landing.left)],walkwayTop,0.17,M.stoneLight);
for(let i=0;i<6;i++){
  const x=0.87+0.106*i,z=-7.118-0.246*i;
  const top=[1.43,1.565,1.686,1.769,1.825,1.86][i];
  const stone=box(x,top-0.153,z,1.22,0.306,0.276,i===4?M.stone:M.stoneLight);
  stone.rotation.y=-0.37;
}

M.roof.side=THREE.DoubleSide;
const {roof,trim,mon,portico,finials,paperLantern,giboshi}=shrineCraft({mesh,box,beam,cylinder,M});
function shide(x,y,z,size,parent) {
  const paper=new THREE.Group();paper.position.set(x,y,z);parent.add(paper);
  for(let i=0;i<4;i++) {
    const fold=box((i%2-0.5)*size*0.22,-(i+0.5)*size*0.42,0,size*0.64,size*0.54,0.015,M.paper,paper);
    fold.rotation.z=i%2?0.56:-0.56;
  }
  return paper;
}
// Bind the shimenawa to an actual ring of the faceted trunk. Both the rope
// and its outer twist follow that section when the tree is bent and scaled.
function treeRope(trunk,parent) {
  const {position}=trunk.geometry.attributes;
  const sides=12,ring=[];
  for(let i=0;i<sides;i++)ring.push(new THREE.Vector3().fromBufferAttribute(position,4*(sides+1)+i));
  const center=ring.reduce((sum,p)=>sum.add(p),new THREE.Vector3()).divideScalar(sides);
  const radius=ring[0].distanceTo(center)+0.026;
  const knot=new THREE.Group();knot.position.copy(center);parent.add(knot);
  const rope=mesh(new THREE.TorusGeometry(radius,0.041,7,36),M.straw,knot);
  rope.rotation.x=Math.PI/2;
  const twist=Array.from({length:168},(_,i)=>{
    const angle=i*Math.PI*2/168,turn=angle*24;
    const r=radius+Math.sin(turn)*0.034;
    return new THREE.Vector3(Math.sin(angle)*r,Math.cos(turn)*0.034,Math.cos(angle)*r);
  });
  const path=new THREE.CatmullRomCurve3(twist,true);
  mesh(new THREE.TubeGeometry(path,192,0.014,4,true),M.strawLight,knot);
  for(let i=0;i<8;i++) {
    const a=(i+0.5)*Math.PI/4, r=radius+0.029;
    const paper=shide(r*Math.sin(a),-0.03,r*Math.cos(a),0.092,knot);
    paper.rotation.set(-0.15,a,0,'YXZ');
    const b=i*Math.PI/4;
    cylinder(r*Math.sin(b),-0.078,r*Math.cos(b),0.011,0.027,0.116,M.strawLight,knot);
  }
}
function rope(x1,x2,y,z,parent,count=5) {
  const sag=x=>y-0.22*(1-(2*(x-x1)/(x2-x1)-1)**2);
  const cable=Array.from({length:9},(_,i)=>{
    const x=x1+(x2-x1)*i/8;
    return [x,sag(x),z];
  });
  tube(cable,0.056,M.straw,parent);
  // The twist is a shallow spiral around the straw core.
  const twist=Array.from({length:127},(_,i)=>{
    const x=x1+(x2-x1)*i/126,a=i*Math.PI/3;
    return [x,sag(x)+Math.sin(a)*0.046,z+Math.cos(a)*0.046];
  });
  const path=new THREE.CatmullRomCurve3(twist.map(p=>new THREE.Vector3(...p)));
  mesh(new THREE.TubeGeometry(path,148,0.018,4,false),M.strawLight,parent);
  for(let i=0;i<count;i++) {
    const x=x1+(x2-x1)*(i+0.5)/count,h=sag(x);
    shide(x,h-0.033,z,0.157,parent);
    if(i+1<count){
      const xx=x+(x2-x1)/count/2;
      cylinder(xx,sag(xx)-0.127,z,0.021,0.048,0.224,M.strawLight,parent);
    }
  }
}
// On a sloping bank the downhill corner must reach below the soil as well.
function footingDepth(x,y,z,r) {
  const corners=[gardenHeight(x-r,z-r),gardenHeight(x+r,z-r),gardenHeight(x-r,z+r),gardenHeight(x+r,z+r)];
  return Math.max(0.105,y-Math.min(...corners)+0.055);
}
function lantern(x,y,z,parent=world,stone=true) {
  if(!stone)return paperLantern(parent,x,y,z);
  const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);
  // A flared foot, two ledges and a broad stone cap make the silhouette legible.
  const depth=parent===world?footingDepth(x,y,z,0.29):0.105;
  box(0,(0.125-depth)/2,0,0.55,0.125+depth,0.55,M.stoneDark,g);
  box(0,0.149,0,0.58,0.067,0.58,M.stoneLight,g);
  cylinder(0,0.23,0,0.17,0.265,0.12,M.stone,g);
  cylinder(0,0.49,0,0.12,0.15,0.44,M.stone,g);
  cylinder(0,0.692,0,0.25,0.137,0.102,M.stone,g);
  box(0,0.766,0,0.52,0.073,0.52,M.stoneLight,g);
  box(0,0.989,0,0.305,0.365,0.305,M.glow,g);
  for(const side of [-1,1]) {
    for(const pz of [-0.172,0.172])box(side*0.172,0.99,pz,0.053,0.4,0.055,M.stoneDark,g);
    box(side*0.161,0.99,0,0.025,0.4,0.026,M.wood,g);
    box(0,0.99,side*0.161,0.026,0.4,0.025,M.wood,g);
  }
  box(0,1.18,0,0.46,0.065,0.46,M.stone,g);
  box(0,1.226,0,0.68,0.066,0.68,M.stoneDark,g);
  cylinder(0,1.302,0,0.206,0.48,0.106,M.stone,g,4).rotation.y=Math.PI/4;
  cylinder(0,1.401,0,0.08,0.213,0.10,M.stoneLight,g,4).rotation.y=Math.PI/4;
  cylinder(0,1.455,0,0.106,0.117,0.067,M.stoneDark,g);
  cylinder(0,1.53,0,0.074,0.097,0.093,M.stone,g);
  cylinder(0,1.612,0,0,0.078,0.097,M.stoneLight,g);
  return g;
}
function shrine(x, y, z, scale = 1, main = false) {
  const grand=main&&scale>1;
  const g = new THREE.Group(); g.position.set(x,y,z); g.scale.setScalar(scale); world.add(g);
  box(0,0.12,0,3.75,0.24,2.7,M.stoneDark,g);
  box(0,0.29,0.1,3.9,0.16,2.85,M.wood,g);
  for(let i=0;i<18;i++) box((i-8.5)*0.21,0.385,0.05,0.195,0.05,2.76,M.barkLight,g);
  box(0,1.35,-0.28,3.05,1.9,1.65,M.wall,g);
  box(0,1.24,0.56,1.30,1.65,0.10,M.darkRed,g);
  for (const a of [-1,1]) {
    box(a*0.38,1.34,0.63,0.66,1.34,0.055,M.wood,g);
    for(let i=0;i<6;i++) box(a*0.38+ (i-2.5)*0.095,1.34,0.67,0.022,1.33,0.025,M.gold,g);
    box(a*1.12,1.48,0.57,0.52,0.81,0.035,M.window,g);
    for(let i=0;i<4;i++) box(a*1.12+(i-1.5)*0.13,1.48,0.6,0.035,0.86,0.04,M.red,g);
    for(let i=0;i<3;i++) box(a*1.12,1.20+i*0.27,0.60,0.59,0.035,0.04,M.red,g);
  }
  for(const px of [-1.60,-0.84,0.84,1.60]) {
    cylinder(px,1.48,0.95,0.09,0.11,2.25,M.red,g);
    cylinder(px,0.47,0.95,0.14,0.15,0.12,M.gold,g);
    box(px,2.41,0.95,0.31,0.12,0.25,M.gold,g);
    beam([px,2.12,0.95],[px+(px<0?0.27:-0.27),2.44,0.95],0.055,M.red,g);
  }
  for(const px of [-1.60,1.60]) cylinder(px,1.45,-1.04,0.09,0.11,2.22,M.red,g);
  for(const side of [-1,1]) {
    for(const zz of [-0.83,0.32]) box(side*1.55,1.32,zz,0.09,1.84,0.09,M.red,g);
    for(const yy of [0.54,0.77,1.95,2.18]) box(side*1.55,yy,-0.26,0.075,0.065,1.68,M.red,g);
    box(side*1.56,1.40,-0.27,0.055,0.86,0.92,M.wood,g);
    box(side*1.60,1.40,-0.27,0.035,0.75,0.81,M.window,g);
    for(let i=0;i<6;i++) box(side*1.63,1.40,-0.64+i*0.145,0.04,0.80,0.031,M.red,g);
    for(let i=0;i<3;i++) box(side*1.63,1.12+i*0.27,-0.27,0.04,0.035,0.87,M.red,g);
  }
  for(const xx of [-1.48,-0.72,0.72,1.48])box(xx,1.42,-1.13,0.09,1.80,0.065,M.red,g);
  for(const yy of [0.58,0.86,2.16])box(0,yy,-1.13,3.06,0.075,0.07,M.red,g);
  box(0,1.46,-1.14,1.16,0.86,0.04,M.wood,g);
  box(0,1.46,-1.17,1.06,0.75,0.03,M.window,g);
  for(let i=0;i<8;i++)box((i-3.5)*0.14,1.46,-1.20,0.029,0.78,0.035,M.red,g);
  for(const yy of [1.20,1.46,1.72])box(0,yy,-1.20,1.10,0.035,0.035,M.red,g);
  box(0,2.37,0,3.65,0.20,2.35,M.red,g);
  box(0,2.50,0,3.8,0.08,2.46,M.gold,g);
  // Gold-edged triangular gable, with a little shrine crest beneath the ridge.
  const tri = new THREE.Shape(); tri.moveTo(-1.63,0);tri.lineTo(0,0.95);tri.lineTo(1.63,0);tri.closePath();
  for(const sign of [-1,1]) {
    const face=new THREE.Group();g.add(face);
    face.position.set(0,2.53,sign*1.17);face.rotation.y=sign===1?0:Math.PI;
    mesh(new THREE.ShapeGeometry(tri),M.wall,face);
    for(const a of [-1,1]) {
      beam([0,0.885,0.03],[a*1.51,0.025,0.03],0.057,M.darkRed,face);
      for(let i=0;i<3;i++) {
        const h=0.49-i*0.104;
        box(a*(0.5+i*0.19),h/2,0.036,0.043,h,0.05,M.red,face);
      }
    }
    box(0,0.073,0.05,3.02,0.1,0.1,M.red,face);
    cylinder(0,0.435,0.07,0.225,0.225,0.035,M.gold,face,16).rotation.x=Math.PI/2;
    cylinder(0,0.435,0.094,0.189,0.189,0.024,M.darkRed,face,16).rotation.x=Math.PI/2;
    mon(face,0,0.435,0.123,0.151);
  }
  roof(g,4.6,3.15,2.55,1.07,grand?'hall':'shrine');
  if(main)finials(g,grand);
  if(grand)portico(g);
  // Carry the lantern hooks and the ends of the rope out from the posts.
  box(0,2.344,1.31,3.38,0.127,0.166,M.darkRed,g);
  rope(-1.45,1.45,2.165,1.22,g,4);
  for(const a of [-1,1]) {
    box(a*1.57,2.399,1.126,0.161,0.18,0.648,M.red,g);
    box(a*1.57,2.407,1.449,0.164,0.124,0.025,M.gold,g);
    beam([a*1.45,2.161,1.22],[a*1.45,2.31,1.30],0.033,M.straw,g);
    beam([a*1.38,2.34,1.35],[a*1.38,1.90,1.35],0.018,M.gold,g);
    lantern(a*1.38,1.64,1.35,g,false);
  }
  for(let i=0;i<3;i++) box(0,0.10+i*0.09,1.68-i*0.17,1.73,0.13,0.33,M.wood,g);
  if(main) {
    box(0,0.66,1.02,0.78,0.47,0.42,M.red,g);
    box(0,0.664,1.24,0.7,0.37,0.03,M.darkRed,g);
    mon(g,0,0.68,1.267,0.147);
    box(0,0.93,1.02,0.91,0.08,0.49,M.gold,g);
    for(let i=0;i<7;i++) box((i-3)*0.115,0.98,1.02,0.055,0.022,0.41,M.wood,g);
    beam([0,2.32,1.32],[0,2.153,1.4],0.036,M.wood,g);
    cylinder(0,2.10,1.4,0.085,0.129,0.19,M.gold,g,12);
    tube([[0,2.02,1.4],[0.03,1.71,1.43],[-0.02,1.34,1.48]],0.038,M.strawLight,g);
    cylinder(-0.02,1.24,1.48,0.05,0.087,0.22,M.red,g);
  }
  return g;
}
shrine(-2.6,1.13,-4.45,1.13,true).rotation.y=0.07;
shrine(-4.8,1.13,-9.0,0.59).rotation.y=0.18;

function torii(x,y,z,s=1) {
  const g = new THREE.Group(); g.position.set(x,y,z); g.scale.setScalar(s); world.add(g);
  for(const a of [-1,1]) {
    const p = cylinder(a*1.30,1.40,0,0.115,0.15,2.8,M.red,g); p.rotation.z=a*0.025;
    cylinder(a*1.33,0.16,0,0.20,0.22,0.31,M.roofDark,g);
    cylinder(a*1.30,2.42,0,0.15,0.15,0.10,M.gold,g);
    box(a*1.33,-0.01,0,0.46,0.12,0.43,M.stoneLight,g);
    box(a*1.33,-0.264,0,0.414,0.4,0.395,M.stone,g);
  }
  box(0,2.25,0,3.28,0.16,0.20,M.red,g);
  box(0,2.50,0,0.16,0.52,0.19,M.red,g);
  const curve=x=>2.86+0.16*(x/1.9)**4;
  trim(g,3.71,0,x=>curve(x)-0.122,0.315,0.128,M.red);
  trim(g,3.94,0,curve,0.41,0.15,M.roofDark);
  trim(g,3.9,0,x=>curve(x)+0.024,0.42,0.031,M.roofLight);
  for(const sign of [-1,1]) {
    box(sign*1.27,2.598,0,0.35,0.079,0.36,M.darkRed,g);
    box(sign*1.27,2.548,0,0.30,0.044,0.31,M.gold,g);
    box(sign*1.51,2.26,0,0.049,0.19,0.215,M.darkRed,g);
    box(0,2.44,sign*0.142,0.37,0.484,0.075,M.gold,g);
    box(0,2.44,sign*0.192,0.291,0.41,0.032,M.roofDark,g);
    mon(g,0,2.475,sign*0.22,0.133);
    box(0,2.299,sign*0.218,0.092,0.023,0.018,M.gold,g);
  }
  rope(-1.19,1.19,2.13,0.04,g,4);
  return g;
}
torii(-2.2,0.1,9.6,1.02).rotation.y=-0.12;
torii(1.48,gardenHeight(1.48,-7.95),-7.95,0.91).rotation.y=-0.25;

function rail(a,b,y,parent=world,terminals=true) {
  const d=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.ceil(d/0.60);
  for(let i=0;i<=n;i++) {
    const x=THREE.MathUtils.lerp(a[0],b[0],i/n), z=THREE.MathUtils.lerp(a[1],b[1],i/n);
    if(terminals&&(i===0||i===n)) {
      box(x,y+0.36,z,0.125,0.72,0.125,M.red,parent);
      giboshi(parent,x,y+0.72,z,0.90);
    } else {
      box(x,y+0.31,z,0.086,0.62,0.086,M.red,parent);
      box(x,y+0.593,z,0.118,0.036,0.118,M.gold,parent);
    }
  }
  for(const [h,w,t,m] of [[0.21,0.078,0.085,M.red],[0.46,0.069,0.052,M.red],[0.65,0.128,0.089,M.redLight]]){
    const cross=box((a[0]+b[0])/2,y+h,(a[1]+b[1])/2,d,t,w,m,parent);
    cross.rotation.y=Math.atan2(a[1]-b[1],b[0]-a[0]);
  }
}
// Short rails mark genuine drops; no perimeter enclosure around the garden.
// Grass banks remain open around the grove.

function corridor(x,z,length) {
  const g=new THREE.Group();g.position.set(x,1.14,z);world.add(g);
  box(0,0.10,0,1.55,0.20,length,M.wood,g);
  for(let i=0;i<Math.ceil(length/0.18);i++)box(0,0.22,-length/2+i*0.18,1.52,0.05,0.163,M.barkLight,g);
  const bays=Math.ceil(length/1.45);
  for(let i=0;i<=bays;i++)for(const a of [-1,1]) {
    const zz=-length/2+i*length/bays;
    box(a*0.64,1.15,zz,0.115,1.95,0.115,M.red,g);
    box(a*0.64,0.30,zz,0.20,0.15,0.20,M.gold,g);
    box(a*0.64,2.05,zz,0.28,0.12,0.22,M.gold,g);
    beam([a*0.64,1.76,zz],[a*0.36,2.04,zz],0.046,M.red,g);
    if(a===1&&i%2===0){
      beam([0,2.13,zz],[0,1.92,zz],0.017,M.wood,g);
      lantern(0,1.68,zz,g,false);
    }
  }
  box(0,2.13,0,1.62,0.10,length+0.12,M.red,g);
  roof(g,2.18,length+0.5,2.20,0.49);
  rail([-0.69,-length/2],[-0.69,length/2],0.20,g,false);
  box(0,0.059,length/2+0.126,1.21,0.144,0.309,M.barkLight,g);
  return g;
}
corridor(-5.05,-0.96,3.78).rotation.y=-0.08;
// One connected boardwalk: stone path -> covered gallery -> rear entrance of the water hall.
// Every bend shares a mitered section; no independent overlapping bridge stubs.
const walkSections=walkwaySections(walkwayRoute,walkwayWidth);
function deckPrism(points,top,depth,material) {
  const shape=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z)));
  const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,steps:1});geometry.rotateX(-Math.PI/2);
  const deck=mesh(geometry,material);deck.position.y=top-depth;return deck;
}
const mix=(a,b,t)=>[THREE.MathUtils.lerp(a[0],b[0],t),THREE.MathUtils.lerp(a[1],b[1],t)];
for(let i=0;i<walkSections.length-1;i++) {
  const a=walkSections[i],b=walkSections[i+1],length=Math.hypot(b.center[0]-a.center[0],b.center[1]-a.center[1]);
  deckPrism([a.left,a.right,b.right,b.left],walkwayTop-0.07,0.10,M.wood);
  const boards=Math.ceil(length/0.17);
  for(let j=0;j<boards;j++) {
    const gap=0.008/length,t0=j/boards+gap,t1=(j+1)/boards-gap;
    deckPrism([mix(a.left,b.left,t0),mix(a.right,b.right,t0),mix(a.right,b.right,t1),mix(a.left,b.left,t1)],walkwayTop,0.07,M.barkLight);
  }
  for(const side of ['left','right'])beam([a[side][0],walkwayTop-0.2,a[side][1]],[b[side][0],walkwayTop-0.2,b[side][1]],0.075,M.wood);
  const bays=Math.ceil(length/1.12);
  for(let j=0;j<bays;j++) {
    const t=j/bays,left=mix(a.left,b.left,t),right=mix(a.right,b.right,t),center=mix(left,right,0.5);
    const feet=[mix(left,center,0.15),mix(right,center,0.15)];
    for(const [x,z] of feet) {
      const bottom=Math.min(walkwayTop-0.20,Math.max(0,gardenHeight(x,z)-0.34)),top=walkwayTop-0.12;
      cylinder(x,(top+bottom)/2,z,0.075,0.09,top-bottom,M.wood);
    }
    beam([feet[0][0],walkwayTop-0.15,feet[0][1]],[feet[1][0],walkwayTop-0.15,feet[1][1]],0.085,M.wood);
  }
  // Only the exposed outer bank has a railing, leaving the landward side open.
  if(i>0)rail(a.right,b.right,walkwayTop,world,false);
}

// A worship hall stands above the eastern water, with open verandas and visible braced piles.
const waterHall=new THREE.Group();waterHall.position.set(waterHallPose.x,0,waterHallPose.z);waterHall.rotation.y=waterHallPose.angle;world.add(waterHall);
box(0,1.13,0,3.22,0.19,3.25,M.wood,waterHall);
for(let i=0;i<23;i++)box((i-11)*0.138,1.25,0,0.125,0.06,3.22,M.barkLight,waterHall);
for(const x of [-1.36,0,1.36])for(const z of [-1.4,0,1.4]) {
  cylinder(x,0.53,z,0.095,0.13,1.17,M.wood,waterHall,12);
  cylinder(x,0.06,z,0.18,0.21,0.16,M.stoneDark,waterHall,10);
}
for(const z of [-1.4,1.4])for(const x of [-1.36,0]) {
  beam([x,0.25,z],[x+1.36,1.08,z],0.06,M.wood,waterHall);
  beam([x+1.36,0.25,z],[x,1.08,z],0.06,M.wood,waterHall);
}
const floatingShrine=shrine(0,1.27,-0.12,0.69,true);waterHall.add(floatingShrine);
rail([-1.53,-1.50],[-1.53,1.50],1.28,waterHall);
rail([1.53,-1.50],[1.53,1.5],1.28,waterHall);
rail([-1.53,1.5],[1.53,1.5],1.28,waterHall,false);
rail([-1.53,-1.50],[-0.70,-1.50],1.28,waterHall,false);
rail([0.70,-1.50],[1.53,-1.50],1.28,waterHall,false);
// The rear opening meets the route; the front veranda ends cleanly inside its railing.

lantern(-1.28,1.30,1.21,waterHall);
const waterside=new THREE.Group();waterside.position.set(pavilionCenter[0],walkwayTop,pavilionCenter[1]);waterside.rotation.y=waterHallPose.angle;world.add(waterside);
for(const x of [-0.63,0.63])for(const z of [-0.92,0.92])box(x,0.96,z,0.1,1.92,0.1,M.red,waterside);
for(const z of [-0.92,0.92])box(0,1.85,z,1.48,0.13,0.14,M.darkRed,waterside);
box(0,1.93,0,0.138,0.14,2.01,M.wood,waterside);
beam([0,1.95,0],[0,1.72,0],0.02,M.gold,waterside);
roof(waterside,1.86,2.6,1.93,0.51);
lantern(0,1.5,0,waterside,false);

// Sacred sakura: blue energy remains inside irregular bark fissures; roots stay solid and dark.
M.sacredBark=mat('#ffffff',{...sacredBarkTextures(),emissive:'#248be9',emissiveIntensity:0.16});
M.sacredFace=mat('#ffffff',{...sacredFaceTextures(),emissive:'#3aaff2',emissiveIntensity:0.18});
const crowns=cherryCrowns(world,mat,M);
function sakura(x,y,z,size=1,sacred=false) {
  const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(size);world.add(g);
  const bend=([px,py,pz])=>sacred?[px*1.23-py*0.16,py*0.93,pz*1.13]:[px,py,pz];
  const branch=(points,radii,material=M.bark)=>mesh(branchGeometry(points,radii,Math.max(6,points.length*3),sacred?12:10),material,g);
  const trunk=branch([[0,-0.03,0],[0.17,1.4,0],[-0.18,2.6,0.03],[0.22,3.74,-0.06],[0.45,4.3,0]],sacred?[0.48,0.34,0.27,0.15,0.02]:[0.38,0.29,0.22,0.13,0.015],sacred?M.sacredBark:M.bark);
  branch([[0.10,1.66,0],[-0.50,2.15,0.1],[-0.96,2.52,0.15],[-1.62,3.16,0.1]],[0.21,0.16,0.12,0.018]);
  branch([[-0.96,2.52,0.15],[-1.31,2.75,0.53],[-1.52,2.91,0.9]],[0.10,0.065,0.012]);
  branch([[-0.11,2.44,0],[0.5,2.73,0.09],[1,3,0.15],[1.75,3.48,0.36]],[0.21,0.15,0.1,0.015],sacred?M.sacredBark:M.bark);
  branch([[0.1,3.25,0],[-0.18,3.62,-0.4],[-0.62,3.75,-0.8]],[0.12,0.08,0.012]);
  branch([[0.03,2,0],[0.28,2.5,-0.48],[0.48,2.96,-1.1]],[0.16,0.095,0.02]);
  branch([[-0.1,2.65,0],[-0.36,2.95,0.46],[-0.5,3.22,1]],[0.12,0.08,0.012]);
  if(sacred) {
    branch([[0.1,1.82,0.03],[0.91,2,0.48],[1.85,2.65,0.7]],[0.24,0.15,0.025],M.sacredBark);
    branch([[-0.16,2.55,0],[-1.26,2.74,0.55],[-2.04,3.02,0.68]],[0.19,0.09,0.018]);
  }
  for(let i=0;i<7;i++) {
    const a=i*6.28/7+(sacred?0.29:0);
    const r=sacred?(Math.sin(a)>0.7?0.61:0.86+(i%3)*0.09):0.85+(i%3)*0.17;
    const dx=Math.cos(a)*r,dz=Math.sin(a)*r*0.75;
    const endHeight=sacred?(gardenHeight(x+dx*size*1.23,z+dz*size*1.13)-y)/(size*0.93)-0.06:-0.048;
    branch([[0,0.42,0],[Math.cos(a)*0.42,0.14,Math.sin(a)*0.35],[dx,endHeight,dz]],[0.21,0.13,0.01]);
  }

  if(sacred) {
    treeRope(trunk,g);
    // The knotted trunk suggests the shrine's characteristic kitsune face.
    const knot=mesh(new THREE.SphereGeometry(1,16,12),M.sacredFace,g);
    knot.position.set(0,2.216,0.259);knot.scale.set(0.40,0.50,0.291);knot.rotation.x=0.354;
    for(const a of [-1,1]) {
      branch([[a*0.28,2.45,0.24],[a*0.38,2.73,0.17],[a*0.48,2.95,0.04]],[0.14,0.085,0.012]);
      branch([[a*0.23,2.123,0.4],[a*0.12,2.026,0.5],[0,1.996,0.57]],[0.103,0.089,0.04]);
    }
  }
  const clusters = [[0.4,4.22,0,0.97],[-0.6,3.87,-0.65,0.91],[1.58,3.57,0.32,0.84],[-1.58,3.21,0.15,0.84],[-1.49,3.08,0.94,0.69],[0.49,3.23,-1.12,0.88],[-0.44,3.52,0.97,0.84],[0.41,3.89,0.55,0.97]];
  if(sacred) {
    branch([[1.68,2.55,0.66],[2.08,2.82,0.79],[2.24,2.9,1.08]],[0.065,0.034,0.008]);
    branch([[-1.39,2.78,0.56],[-1.88,3.18,0.72],[-2.49,3.09,0.83]],[0.078,0.051,0.014]);
    branch([[-0.34,3.68,-0.63],[-1.11,3.81,-0.73],[-1.61,3.92,-0.67]],[0.077,0.043,0.01]);
    clusters.push([2.11,2.86,0.83,0.66],[-2.24,3.10,0.75,0.68],[-1.59,3.89,-0.71,0.67]);
    // Apply the same affine bend to bark, rope, kitsune knot and roots.
    g.updateMatrix();
    g.matrix.multiply(new THREE.Matrix4().set(1.23,-0.16,0,0, 0,0.93,0,0, 0,0,1.13,0, 0,0,0,1));
    g.matrixAutoUpdate=false;
  }
  for(const [cx,cy,cz,r] of clusters) {
    const [bx,by,bz]=bend([cx,cy,cz]);
    // Let the upper crown rise above the ridge. Keep the lower fans tucked
    // against their branches to preserve the opening around the fox's eyes.
    const rise=sacred?Math.max(0,cy-3.15):0;
    const radius=r*(1+0.15*rise);
    crowns.cluster([x+bx*size,y+(by+0.31*rise)*size,z+bz*size],size,radius,sacred);
  }
}
sakura(2.0,gardenHeight(2,-9.7),-9.7,2.52,true);
sakura(-5.91,0.065,8.95,0.75);
sakura(4.55,0.33,5.8,0.64);
sakura(-5.85,gardenHeight(-5.85,-5.9),-5.9,0.67);
sakura(-0.5,gardenHeight(-0.5,0.95),0.95,0.47);
crowns.build();

const pondGeo=pondSurface();
const pond=createPond(renderer,scene,{level:eastWater,center:[-1,-6],radius:16,resolution:640,
  bounds:[[-11.5,-2.5,9.5,7.5],[-3,-19,9.5,-1]]});
const water=mesh(pondGeo,pond.material);water.position.y=waterLevel;water.castShadow=false;
water.renderOrder=-1;
// Loose groups of boulders leave breathing room between the coves and grassy banks.
const pondPoints=pondShape.getSpacedPoints(150);
pondPoints.forEach((p,i)=>{
  if(gardenHeight(p.x,p.y)>0.11||i%9>3||Math.hypot(p.x+2.2,p.y-9.15)<1.17)return;
  const size=rand(0.18,0.43);
  ball(p.x+rand(-0.12,0.12),0.10,p.y,size,rand(0.12,0.27),size*rand(0.7,1.25),i%4===0?M.moss:M.stone);
});
for(const [x,z,r] of islands) {
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;ball(x+Math.cos(a)*r,0.12,z+Math.sin(a)*r*0.82,rand(0.17,0.28),0.21,0.23,M.stoneDark);}
  const lawn=ball(x,0.137,z,r*1.04,0.27,r*0.85,M.moss,world,true);
  lawn.rotation.set(0,0,0);
}
function archedBridge(x,z,length,width,rotation) {
  const bridge=new THREE.Group();bridge.position.set(x,0.20,z);bridge.rotation.y=rotation;world.add(bridge);
  const height=x=>0.39*Math.cos(x/length*Math.PI);
  const count=Math.ceil(length/0.15);
  for(let i=0;i<count;i++) {
    const a=(i/count-0.5)*length,b=((i+1)/count-0.5)*length,dh=height(b)-height(a);
    const board=box((a+b)/2,(height(a)+height(b))/2,0,Math.hypot(b-a,dh)-0.008,0.10,width,M.barkLight,bridge);
    board.rotation.z=Math.atan2(dh,b-a);
  }
  for(const end of [-1,1]) {
    box(end*(length/2-0.031),-0.102,0,0.29,0.156,width+0.32,M.stone,bridge);
    box(end*(length/2+0.038),-0.018,0,0.165,0.122,width+0.17,M.wood,bridge);
  }
  for(const pz of [-width/2-0.01,width/2+0.01]) {
    for(let i=0;i<=8;i++) {
      const px=(i/8-0.5)*length,h=height(px);
      if(i%4===0) {
        box(px,h+0.376,pz,0.138,0.842,0.138,M.red,bridge);
        giboshi(bridge,px,h+0.796,pz);
        box(px,h+0.094,pz,0.151,0.073,0.151,M.darkRed,bridge);
      } else {
        box(px,h+0.32,pz,0.082,0.68,0.082,M.red,bridge);
        box(px,h+0.608,pz,0.114,0.041,0.114,M.gold,bridge);
      }
    }
    trim(bridge,length,pz,height,0.158,0.185,M.wood,24);
    trim(bridge,length,pz,x=>height(x)+0.404,0.082,0.079,M.red,24);
    trim(bridge,length,pz,x=>height(x)+0.724,0.128,0.10,M.redLight,24);
    trim(bridge,length,pz,x=>height(x)+0.731,0.14,0.023,M.darkRed,24);
  }
}
archedBridge(-2.0,7.0,4.2,1.55,1.47);
// Leave water visible between the individual tobi-ishi.
const crossing=[[4.54,9.31,0.235],[4.74,8.79,0.204],[4.88,8.29,0.245],
  [4.69,7.77,0.213],[4.37,7.36,0.197],[4.18,6.85,0.221]];
for(const [i,[x,z,r]] of crossing.entries()) {
  const step=cylinder(x,0.117,z,r,r+0.043,0.184+0.012*(i%3),i%3===1?M.stone:M.stoneLight,world,6+i%3);
  step.rotation.y=i*1.25;
  step.scale.z=0.86;
}

const reeds=new THREE.Group();world.add(reeds);
for(const [x,z] of [[-6.1,5.1],[0.8,9.8],[6.25,1.8],[5.85,-5.3]])for(let i=0;i<9;i++) {
  const px=x+rand(-0.2,0.2),pz=z+rand(-0.2,0.2),h=rand(0.38,0.75);beam([px,0.12,pz],[px+rand(-0.08,0.08),h,pz],0.015,M.moss,reeds);cylinder(px,h,pz,0.035,0.035,0.11,M.gold,reeds);
}
const koi=pondKoi({world,mat,mesh,ball,M});
const rippleMaterial = new THREE.MeshBasicMaterial({color:'#e0eeee',transparent:true,opacity:0.36,side:THREE.DoubleSide,depthWrite:false});
const ripples=[];
for(const [x,z] of [[0.2,7.8],[2.65,3.7],[3.0,7.9],[5.5,0.1],[5.05,-6.46]]) {
  for(let i=0;i<2;i++){const m=mesh(new THREE.RingGeometry(0.19+i*0.14,0.202+i*0.14,40),rippleMaterial.clone());m.rotation.x=-Math.PI/2;m.position.set(x,0.11,z);m.castShadow=false;ripples.push(m);}
}

function fox(x,y,z,rotation=0) {
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rotation;world.add(g);
  const depth=footingDepth(x,y,z,0.44);
  box(0,(0.20-depth)/2,0,0.60,0.20+depth,0.64,M.stoneDark,g);
  box(0,0.24,0,0.66,0.09,0.70,M.stoneLight,g);
  ball(0,0.59,-0.05,0.20,0.34,0.23,M.stoneLight,g);
  ball(0,0.95,0.07,0.19,0.21,0.18,M.stoneLight,g);
  const snout=cylinder(0,0.9,0.25,0.02,0.105,0.23,M.stoneLight,g,4);snout.rotation.x=Math.PI/2;
  for(const a of [-1,1]) {
    const ear=cylinder(a*0.115,1.18,0.045,0,0.105,0.27,M.stoneLight,g,3);ear.rotation.z=a*-0.18;
    box(a*0.12,0.47,0.12,0.065,0.39,0.08,M.stoneLight,g);
    ball(a*0.12,0.99,0.21,0.026,0.016,0.009,M.darkRed,g);
  }
  tube([[0.0,0.44,-0.10],[0.26,0.47,-0.24],[0.32,0.75,-0.25],[0.24,0.87,-0.16]],0.085,M.stoneLight,g);
  const bib=mesh(new THREE.ConeGeometry(0.14,0.24,3),M.red,g);bib.position.set(0,0.77,0.16);bib.rotation.z=Math.PI;
}
fox(-4.17,0.07,9.56,0.58);fox(-0.19,0.07,9.84,-0.63);
fox(-0.22,gardenHeight(-0.22,-8.14),-8.14,0.45);fox(3.23,gardenHeight(3.23,-7.84),-7.84,-0.62);
const stoneLamps=[[-3.7,10.45],[-0.5,10.6],[-3.37,4.47],[-0.76,2.53],[-3.91,-2.39],
  [0.66,-4.52],[4.43,-10.08],[-0.5,-10.5],[-2.63,-7.58]];
for(const [x,z] of stoneLamps)lantern(x,gardenHeight(x,z),z);

// A small ema rack faces the walk without blocking the steps.
const ema=new THREE.Group();ema.position.set(-3.74,gardenHeight(-3.74,-0.95),-0.95);ema.rotation.y=0.92;world.add(ema);
for(const a of [-1,1]) {box(a*0.66,0.70,0,0.11,1.40,0.12,M.red,ema);box(a*0.66,0.05,0,0.26,0.1,0.30,M.stone,ema);}
trim(ema,1.78,0,x=>1.49+0.09*x**4,0.44,0.095,M.roofDark);
trim(ema,1.80,0,x=>1.4+0.09*x**4,0.45,0.043,M.gold);
for(const y of [0.60,1.03]) {
  box(0,y,0,1.42,0.06,0.08,M.wood,ema);
  for(let i=0;i<5;i++) {
    const x=(i-2)*0.265;
    for(const s of [-1,1])beam([x+s*0.034,y,0.04],[x,y-0.11,0.07],0.009,M.red,ema);
    const plaque=new THREE.Group();ema.add(plaque);
    plaque.position.set(x,y-0.106,0.055);plaque.rotation.z=rand(-0.14,0.14);
    const shape=new THREE.Shape([[-0.108,-0.2],[-0.108,-0.04],[0,0.013],[0.108,-0.04],[0.108,-0.2]].map(p=>new THREE.Vector2(...p)));
    mesh(new THREE.ExtrudeGeometry(shape,{depth:0.04,bevelEnabled:false}),i%3?M.goldLight:M.straw,plaque);
    mon(plaque,0,-0.108,0.045,0.068,(i+y)>3?M.red:M.wood);
  }
}
const basin=new THREE.Group();basin.position.set(-4.16,gardenHeight(-4.16,2.26),2.26);basin.rotation.y=0.08;world.add(basin);
box(0,-0.055,0,1.71,0.17,1.3,M.stone,basin);
box(0,0.18,0,0.90,0.36,0.65,M.stone,basin);box(0,0.375,0,0.75,0.035,0.49,mat('#62b4ac'),basin);
for(const a of [-1,1]) {box(a*0.44,0.42,0,0.11,0.14,0.73,M.stoneLight,basin);box(0,0.42,a*0.33,0.94,0.14,0.10,M.stoneLight,basin);}
// A bamboo spout pours into the open half of the stone water basin.
cylinder(-0.246,0.482,-0.444,0.062,0.073,0.937,M.moss,basin);
for(const y of [0.34,0.66,0.91])cylinder(-0.246,y,-0.444,0.075,0.074,0.021,M.straw,basin);
beam([-0.246,0.85,-0.516],[-0.246,0.78,-0.162],0.048,M.strawLight,basin);
beam([-0.246,0.78,-0.16],[-0.246,0.779,-0.154],0.033,M.wood,basin);
beam([-0.246,0.78,-0.158],[-0.246,0.388,-0.126],0.012,mat('#bde6dc'),basin);
for(const z of [-0.055,0.178])beam([-0.453,0.514,z],[0.453,0.514,z],0.024,M.straw,basin);
for(const x of [0.04,0.25]) {
  beam([x,0.555,-0.143],[x+0.049,0.555,0.402],0.016,M.strawLight,basin);
  cylinder(x,0.568,-0.155,0.076,0.074,0.09,M.strawLight,basin);
  cylinder(x,0.614,-0.155,0.058,0.058,0.004,M.bronze,basin);
}
for(const x of [-0.65,0.65])for(const z of [-0.48,0.48]){
  box(x,0.93,z,0.09,1.87,0.09,M.red,basin);
  box(x,0.1,z,0.164,0.158,0.164,M.stoneDark,basin);
  box(x,1.762,z,0.18,0.075,0.18,M.gold,basin);
}
for(const z of [-0.48,0.48])box(0,1.842,z,1.6,0.115,0.136,M.darkRed,basin);
roof(basin,1.90,1.52,1.84,0.48);

// Rounded garden stones, azalea shrubs, individually folded blades and flower stars.
const grassTransforms=[], flowerTransforms=[];
const instanceDummy=new THREE.Object3D();
function tuft(x,z,s=1) {
  for(let i=0;i<5;i++) {
    const px=x+rand(-0.10,0.10)*s,pz=z+rand(-0.10,0.10)*s;
    instanceDummy.rotation.set(rand(-0.4,0.4),rand(0,6.28),rand(-0.4,0.4));
    const h=rand(0.16,0.32)*s;
    // The stream extends beyond the pond outline. Cull only after sampling
    // each blade, keeping the seed of the rest of the garden unchanged.
    if(inSpillway(px,pz))continue;
    instanceDummy.position.set(px,gardenHeight(px,pz)+0.385*h,pz);
    instanceDummy.scale.set(0.038*s,h,0.022*s);instanceDummy.updateMatrix();grassTransforms.push(instanceDummy.matrix.clone());
  }
}

function inSpillway(x,z) {
  return x>5.79&&Math.abs(z-7.57)<0.9;
}

const unplanted=[
  [-2.6,-4.45,2.65,1.9],[-5.02,-0.95,1.08,2.4],[-4.8,-9,1.4,1.25],
  [-4.16,2.26,1.0,0.83],[-3.74,-0.95,0.72,0.87],[-2.16,9.9,1.61,1.25],[-1.95,4.3,1.35,0.95],
];
const stoneBases=[...stoneLamps,[-4.17,9.56],[-0.19,9.84],[-0.22,-8.14],[3.23,-7.84],[0.31,-8.24],[2.65,-7.66]];
const approachSamples=approach.getPoints(32);
function plantingSpace(x,z) {
  if(isWater(x,z,gardenHeight)||Math.abs(x)>6.88||z<-12.5||z>10.78)return false;
  if(unplanted.some(([cx,cz,hx,hz])=>Math.abs(x-cx)<hx&&Math.abs(z-cz)<hz))return false;
  if(stoneBases.some(([sx,sz])=>Math.hypot(sx-x,sz-z)<0.53))return false;
  if(steppingStones.some(([sx,sz])=>Math.hypot(sx-x,sz-z)<0.5))return false;
  if(approachSamples.some(p=>Math.hypot(x-p.x,z-p.z)<0.92))return false;
  if(pathDistance(x,z,[0.35,-5.8],[1.30,-8.23])<0.8)return false;
  for(let i=0;i<walkwayRoute.length-1;i++)if(pathDistance(x,z,walkwayRoute[i],walkwayRoute[i+1])<0.93)return false;
  return true;
}
for(let i=0;i<700;i++) {
  const x=rand(-6.9,6.9),z=rand(-12.65,10.65);
  if(!plantingSpace(x,z))continue;
  tuft(x,z,rand(0.6,1.25));
}
const grassMesh=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,3),M.moss,grassTransforms.length);
grassTransforms.forEach((m,i)=>grassMesh.setMatrixAt(i,m));grassTransforms.length=0;world.add(grassMesh);
for(const [x,z,s] of [[-6.7,2.8,0.4],[-6.5,9.4,0.35],[-4.6,10.3,0.38],[6.7,2.8,0.45],[6.5,9.9,0.40],[2.8,10.3,0.3],[-0.7,-10.8,0.73],[3.8,-10.7,0.6],[-6.5,-7.3,0.50],[5.6,-8.5,0.55],[-4.75,5.55,0.30],[4.55,5.8,0.45]]) {
  const y=gardenHeight(x,z);
  ball(x,y+s*0.3,z,s,s*0.68,s*0.75,M.stone);
  ball(x-0.28,y+0.13,z+0.2,s*0.6,s*0.28,s*0.55,M.moss);
}
for(const [x,z,s] of [[-6.3,10.3,0.40],[6.2,10.2,0.47],[2.8,10.5,0.33],[-3.3,0.5,0.37],[0.72,-3.65,0.34],[-3.49,-7.58,0.33],[-5.85,-7.3,0.38],[5.8,-8.6,0.40],[-3.5,-11.5,0.5],[3.6,-11.4,0.50],[-6.65,-2.5,0.3],[6.8,-2.5,0.3]]) {
  const y=gardenHeight(x,z);
  for(let i=0;i<5;i++) ball(x+rand(-0.25,0.25),y+s*0.6+rand(0,0.16),z+rand(-0.22,0.22),s,s*0.7,s,M.leaf[i%3]);
  for(let i=0;i<14;i++) {instanceDummy.position.set(x+rand(-s,s),y+s+rand(-0.05,0.18),z+rand(-s,s));instanceDummy.rotation.set(rand(0,2),rand(0,6),0);instanceDummy.scale.setScalar(rand(0.035,0.065));instanceDummy.updateMatrix();flowerTransforms.push(instanceDummy.matrix.clone());}
}
const flowerMesh=new THREE.InstancedMesh(ico,M.foliage[3],flowerTransforms.length);flowerTransforms.forEach((m,i)=>flowerMesh.setMatrixAt(i,m));world.add(flowerMesh);

// Scattered petals and a slow, quiet shower. Animation respects reduced-motion.
const petalShape=new THREE.Shape();petalShape.moveTo(0,-0.07);petalShape.quadraticCurveTo(0.07,0.02,0.026,0.07);petalShape.lineTo(0,0.048);petalShape.lineTo(-0.026,0.07);petalShape.quadraticCurveTo(-0.07,0.02,0,-0.07);
const petalGeo=new THREE.ShapeGeometry(petalShape,3);
M.petal=mat('#f6c1db',{side:THREE.DoubleSide,emissive:'#dc99c0',emissiveIntensity:0});
const scattered=new THREE.InstancedMesh(petalGeo,M.petal,550);
for(let i=0;i<550;i++) {
  const x=rand(-6.8,6.8),z=rand(-12.3,10.5);
  let y=gardenHeight(x,z)+0.04;
  if(isWater(x,z,gardenHeight))y=0.115;
  if(x>-5.3&&x<0.1&&z<-2.6&&z>-6.4)y=-2;
  instanceDummy.position.set(x,y,z);instanceDummy.rotation.set(-Math.PI/2,0,rand(0,6.28));instanceDummy.scale.setScalar(rand(0.45,0.85));instanceDummy.updateMatrix();scattered.setMatrixAt(i,instanceDummy.matrix);
}world.add(scattered);
const falling=new THREE.InstancedMesh(petalGeo,M.petal,85);falling.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(falling);
const petals=Array.from({length:85},()=>({x:rand(-5.8,5.8),y:rand(0.4,11.8),z:rand(-11.5,9.5),speed:rand(0.16,0.34),phase:rand(0,6.28),s:rand(0.6,1.0)}));
const motes=new THREE.InstancedMesh(ico,M.spirit,36);
motes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(motes);
const fireflies=Array.from({length:motes.count},()=>{
  const m=new THREE.Object3D();
  m.position.set(rand(-5.6,5.6),rand(2.0,6.5),rand(-11,8.5));
  m.rotation.set(rand(0,0.4),rand(0,6.28),rand(0,0.3));
  return {m,y:m.position.y,phase:rand(0,6.28)};
});

// Clumps of fine grass and paired luminous leaves echo the shrine's cyan ground vegetation.
// No luminous flowers or point source remain under the ordinary foreground sakura.
function pathDistance(x,z,a,b) {
  const dx=b[0]-a[0],dz=b[1]-a[1],t=THREE.MathUtils.clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);
  return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
}
function canPlantGlow(x,z) {
  return !inSpillway(x,z)&&plantingSpace(x,z)&&Math.hypot(x-4.55,z-5.8)>=1.65&&Math.hypot(x-2,z+9.7)>=1.35;
}
// Stratified, jittered coverage puts small clumps across the lawns without forming a grid.
const meadowPatches=[];
for(let z=-12.1;z<10.8;z+=2.05)for(let x=-6.5;x<6.6;x+=2.15) {
  for(let attempt=0;attempt<9;attempt++) {
    const px=THREE.MathUtils.clamp(x+rand(-0.65,0.65),-6.75,6.75),pz=THREE.MathUtils.clamp(z+rand(-0.65,0.65),-12.35,10.65);
    if(!canPlantGlow(px,pz)||meadowPatches.some(p=>Math.hypot(p[0]-px,p[1]-pz)<1.4))continue;
    meadowPatches.push([px,pz,rand(0.65,0.87)]);break;
  }
}
// Most of the meadow is ordinary grass. Widely separated accents contain just one luminous plant.
const glowPatches=[];
const accentCandidates=meadowPatches.filter(([x,z])=>Math.hypot(x-2,z+9.7)>2.6);
while(glowPatches.length<14&&accentCandidates.length) {
  accentCandidates.sort((a,b)=>{
    const distance=p=>glowPatches.length?Math.min(...glowPatches.map(q=>Math.hypot(p[0]-q[0],p[1]-q[1]))):0;
    return distance(b)-distance(a);
  });
  glowPatches.push(accentCandidates.shift());
}
let ordinaryPlantCount=0,luminousPlantCount=0;
for(const patch of meadowPatches)for(let plant=0;plant<8;plant++) {
  const [cx,cz,scale]=patch;
  const x=cx+(plant?rand(-0.48,0.48):0),z=cz+(plant?rand(-0.48,0.48):0);if(!canPlantGlow(x,z))continue;
  const luminous=plant===0&&glowPatches.includes(patch);
  if(luminous)luminousPlantCount++;else ordinaryPlantCount++;
  const green=M.leaf[(plant+Math.floor(Math.abs(cx)))%M.leaf.length];
  const g=new THREE.Group();g.position.set(x,gardenHeight(x,z)-0.012,z);g.scale.setScalar(scale*rand(0.65,1));world.add(g);
  for(let i=0;i<7;i++) {
    const leaf=mesh(bladeGeometry(rand(0.28,0.62),rand(0.025,0.052),rand(0.10,0.27)),luminous&&i%3?M.grassGlow:green,g);
    leaf.rotation.y=i*2.4+rand(-0.2,0.2);
  }
  // Small pointed leaf pairs on taller stems keep the silhouette botanical.
  for(let stem=0;stem<2;stem++) {
    const px=rand(-0.10,0.10),pz=rand(-0.10,0.10),h=rand(0.42,0.70);
    beam([px,0,pz],[px+0.045,h,pz],0.008,M.moss,g);
    for(let tier=0;tier<2;tier++)for(const side of [-1,1]) {
      const leaf=mesh(bladeGeometry(0.16,0.038,0.04),luminous?M.grassGlow:green,g);
      leaf.position.set(px+0.02,h-0.17+tier*0.13,pz);leaf.rotation.z=side*0.92;leaf.rotation.y=stem*1.7;
    }
  }
}
function nightLight(x,y,z,color,power,range) {
  const light=new THREE.PointLight(color,0,range*precinct.scale,2);
  light.position.copy(courtPoint(x,y,z));scene.add(light);
  nightLights.push({light,power:power*precinct.scale**2});
}
for(const [x,y,z,power] of [
  [-3.7,1.08,10.45,1.22],[-0.5,1.08,10.6,1.22],[-5.0,2.76,-0.49,1.76],
  [pavilionCenter[0],2.78,pavilionCenter[1],1.55],[-2.45,3.18,-2.32,2.14],
  [4.24,2.47,2.67,1.45],[-0.76,2.1,2.53,1.15],[4.43,gardenHeight(4.43,-10.08)+1,-10.08,0.83],
  [-2.63,2.20,-7.58,1.13],
])nightLight(x,y,z,'#ffae62',power,4.15);
// No point light sits against the sacred trunk: it must not resemble a luminous bulb.
// A few short-range sources support the plant accents without spotlighting entire clumps.
const grassLightPatches=[];
const lightCandidates=glowPatches.filter(([x,z])=>Math.hypot(x-4.55,z-5.8)>2.5&&Math.hypot(x-2,z+9.7)>3.2);
while(grassLightPatches.length<3&&lightCandidates.length) {
  lightCandidates.sort((a,b)=>{
    const distance=p=>grassLightPatches.length?Math.min(...grassLightPatches.map(q=>Math.hypot(p[0]-q[0],p[1]-q[1]))):0;
    return distance(b)-distance(a);
  });
  grassLightPatches.push(lightCandidates.shift());
}
for(const [x,z] of grassLightPatches)nightLight(x,gardenHeight(x,z)+0.25,z,'#74e5d4',0.115,1.25);
plantWaterGarden({world,M,mesh,mat,cylinder,beam,ball,gardenHeight});
const kit={estate,M,mat,mesh,box,cylinder,beam,ball,land,roof,paperLantern,mon,giboshi,torii,lantern};
const garden=gardenCraft(kit);
lakesideBuildings(kit,garden);
const floweringLedges=lakeDetails(kit,garden,lowerPond);
woodland(kit,floweringLedges);
const banks=plantBanks(kit,garden);

// Bake stationary pieces by material; keep fish, ripples and particles independent.
// This preserves the detail while avoiding thousands of draw calls every frame.
// Both mirrors see only layer 0. Keep the water and small
// moving objects out of its reflection and the cached shadow map.
for(const root of [water,lake,falling,motes,koi.school,grassMesh,scattered,flowerMesh,...ripples])root.traverse(object=>{
  object.layers.set(1);
  object.castShadow=false;
});
const batches=new Map();
estate.updateMatrixWorld(true);
const lampCount=gardenLighting(estate,world,M,lowerPond.night);
estate.traverse(object=>{
  if(!object.isMesh||object.isInstancedMesh||object.layers.isEnabled(1))return;
  const key=`${object.material.uuid}:${object.castShadow}:${object.receiveShadow}`;
  if(!batches.has(key))batches.set(key,{material:object.material,cast:object.castShadow,receive:object.receiveShadow,objects:[]});
  batches.get(key).objects.push(object);
});
for(const batch of batches.values()) {
  const geometries=batch.objects.map(object=>{
    const g=object.geometry.index?object.geometry.toNonIndexed():object.geometry.clone();
    // MeshToonMaterial uses geometry normals: disconnected triangles give actual planar shading.
    if(batch.material===M.bark||batch.material===M.sacredBark||batch.material===M.sacredFace)g.computeVertexNormals();
    if(!batch.material.vertexColors)g.deleteAttribute('color');
    if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
    g.applyMatrix4(object.matrixWorld);return g;
  });
  const combined=new THREE.Mesh(mergeGeometries(geometries),batch.material);
  if(M.leaf.includes(batch.material)||batch.material===M.grassGlow)combined.layers.set(1);
  combined.castShadow=batch.cast;combined.receiveShadow=batch.receive;estate.add(combined);
  batch.objects.forEach(object=>object.removeFromParent());geometries.forEach(g=>g.dispose());
}
batches.clear();
function pruneEmptyGroups(root) {
  for(const child of [...root.children])if(child.isGroup) {
    pruneEmptyGroups(child);
    if(child.children.length===0)root.remove(child);
  }
}
pruneEmptyGroups(estate);

const dayCycle=createDayCycle({renderer,scene,camera,sun,ambient,rim,materials:M,nightLights,pond,lowerPond,ground,motes});

// Fit the actual composition and reserve screen space for the clock, including short screens.
const framingCamera=new THREE.OrthographicCamera();
let redraw=true;
function resetCamera() {
  controls.enableDamping=false;controls.update();controls.enableDamping=true;
  camera.position.copy(homePosition);camera.zoom=1;controls.target.copy(homeTarget);
  camera.updateProjectionMatrix();controls.update();
}
const tour=gardenWalk(canvas,controls,resetCamera,()=>{redraw=true;});
controls.addEventListener('change',()=>{redraw=true;});
canvas.addEventListener('webglcontextrestored',()=>{redraw=true;renderer.shadowMap.needsUpdate=true;});
const framePoints=[];
for(const x of [-29.2,29.2])for(const z of [-37.3,60.73])framePoints.push(new THREE.Vector3(x,site.bottom,z));
for(const p of [[-19,29,-21],[3,29,-22],[20,22,-24],[10,19,-32],[-11,18,-33],[-26,10,-26],[26,9,-23]])framePoints.push(new THREE.Vector3(...p));
function resize() {
  redraw=true;
  const w=innerWidth,h=innerHeight;
  const atHome=camera.position.distanceToSquared(homePosition)<1e-6&&controls.target.distanceToSquared(homeTarget)<1e-6&&camera.zoom===1;
  homePosition.copy(initialView(w/h));
  if(atHome) {camera.position.copy(homePosition);controls.update();}
  framingCamera.position.copy(homePosition);framingCamera.lookAt(homeTarget);framingCamera.updateMatrixWorld(true);
  const frameBounds=new THREE.Box3().setFromPoints(framePoints.map(p=>p.clone().applyMatrix4(framingCamera.matrixWorldInverse)));
  const topMargin=Math.min(32,h*0.037);
  const bottomMargin=h-document.querySelector('.time-control').getBoundingClientRect().top+Math.min(22,h*0.035);
  const spanX=frameBounds.max.x-frameBounds.min.x,spanY=frameBounds.max.y-frameBounds.min.y;
  const unitsPerPixel=Math.max(spanX/Math.max(1,w-Math.min(50,w*0.064)),spanY/Math.max(1,h-topMargin-bottomMargin));
  const viewHeight=unitsPerPixel*h,viewWidth=unitsPerPixel*w;
  const cx=(frameBounds.min.x+frameBounds.max.x)/2;
  const extra=Math.max(0,(h-topMargin-bottomMargin)*unitsPerPixel-spanY)/2;
  camera.left=cx-viewWidth/2;camera.right=cx+viewWidth/2;camera.top=frameBounds.max.y+topMargin*unitsPerPixel+extra;camera.bottom=camera.top-viewHeight;
  camera.near=0.1;camera.far=390;camera.updateProjectionMatrix();renderer.setSize(w,h);dayCycle.resize(w,h);tour.resize(w,h);
}
window.addEventListener('resize',resize);resize();
canvas.addEventListener('keydown',(event)=>{
  if(tour.active||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='].includes(event.key))return;
  event.preventDefault();
  redraw=true;
  if(['+','=','-'].includes(event.key)) camera.zoom=THREE.MathUtils.clamp(camera.zoom*(event.key==='-'?0.9:1.1),controls.minZoom,controls.maxZoom);
  else {
    const spherical=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    if(event.key==='ArrowLeft')spherical.theta-=0.12;if(event.key==='ArrowRight')spherical.theta+=0.12;
    if(event.key==='ArrowUp')spherical.phi-=0.08;if(event.key==='ArrowDown')spherical.phi+=0.08;
    spherical.phi=THREE.MathUtils.clamp(spherical.phi,controls.minPolarAngle,controls.maxPolarAngle);camera.position.copy(new THREE.Vector3().setFromSpherical(spherical).add(controls.target));
  }
  camera.updateProjectionMatrix();controls.update();
});
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const clock=new THREE.Clock();let elapsed=0;
// Fade particles by shrinking their silhouette before they reach the lens.
// The animated instances are expressed in the shrine's local coordinates.
const localEye=new THREE.Vector3();
function particleSize(p,size) {
  if(!tour.active)return size;
  return size*THREE.MathUtils.smoothstep(p.distanceToSquared(localEye),0.56,3.24);
}
function animate() {
  const dt=Math.min(clock.getDelta(),0.10);
  if(tour.active)tour.update(dt);
  else controls.update();
  const lightChanged=dayCycle.update(dt,reducedMotion.matches);
  if(reducedMotion.matches&&!redraw&&!lightChanged)return;
  redraw=false;
  if(!reducedMotion.matches)elapsed+=dt;
  const t=elapsed;
  if(tour.active)localEye.copy(tour.camera.position).sub(world.position).divideScalar(precinct.scale);
  for(let i=0;i<petals.length;i++) {
    const p=petals[i];const yy=0.3+((p.y-t*p.speed-0.3)%11.5+11.5)%11.5;
    instanceDummy.position.set(p.x+Math.sin(t*0.35+p.phase)*0.38,yy,p.z+Math.sin(t*0.25+p.phase)*0.3);
    instanceDummy.rotation.set(t*0.7+p.phase,t*0.35+p.phase,p.phase);
    instanceDummy.scale.setScalar(particleSize(instanceDummy.position,p.s));
    instanceDummy.updateMatrix();falling.setMatrixAt(i,instanceDummy.matrix);
  }
  falling.instanceMatrix.needsUpdate=true;
  koi.update(t);
  ripples.forEach((r,i)=>{r.scale.setScalar(1+Math.sin(t*0.7+i)*0.13);r.material.opacity=0.24+Math.sin(t*0.7+i)*0.09;});
  fireflies.forEach(({m,y,phase},i)=>{
    m.position.y=y+Math.sin(t*0.7+phase)*0.12;
    m.scale.setScalar(particleSize(m.position,0.026));
    m.updateMatrix();motes.setMatrixAt(i,m.matrix);
  });
  motes.instanceMatrix.needsUpdate=true;
  dayCycle.render(tour.active?tour.camera:camera);
}
renderer.setAnimationLoop(animate);
document.addEventListener('visibilitychange',()=>{renderer.setAnimationLoop(document.hidden?null:animate);clock.getDelta();});
// Read-only diagnostic hook for verifying that the actual 3D scene is healthy.
window.__narukami={
  get objects(){return estate.children.length;},
  get glowPatchCount(){return glowPatches.length;},
  get lampCount(){return lampCount;},
  get meadow(){return {patches:meadowPatches.length,ordinaryPlants:ordinaryPlantCount,luminousPlants:luminousPlantCount,banks};},
  get drawCalls(){return renderer.info.render.calls;},
  get triangles(){return renderer.info.render.triangles;},
  get time(){return dayCycle.snapshot;},
  get walk(){return tour.state;},
  get camera(){
    if(tour.active) {
      const eye=tour.camera;
      return {position:eye.position.toArray(),target:eye.getWorldDirection(new THREE.Vector3()).add(eye.position).toArray(),zoom:eye.zoom};
    }
    return {position:camera.position.toArray(),target:controls.target.toArray(),zoom:camera.zoom};
  },
};
