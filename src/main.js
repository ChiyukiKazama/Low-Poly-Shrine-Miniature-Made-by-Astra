import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createDayCycle } from './day-cycle.js';
import './style.css';
import { contains, gardenHeight } from './garden-layout.js';
import { branchGeometry, bladeGeometry, sacredBarkTextures, sacredFaceTextures } from './organic-geometry.js';
import { waterHallPose, walkwayRoute, pavilionCenter, walkwayWidth, walkwayTop, walkwaySections } from './walkway-layout.js';

// Every object is modeled here; the garden has no remote asset dependencies.
const canvas = document.querySelector('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.17;
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera();
const homePosition = new THREE.Vector3(19, 19, 27);
const homeTarget = new THREE.Vector3(0, 2.6, -1.2);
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
controls.maxZoom = 2.8;
controls.minPolarAngle = 0.17;
controls.maxPolarAngle = Math.PI * 0.48;
controls.rotateSpeed = 0.65;
controls.zoomSpeed = 0.7;
controls.update();

const ambient = new THREE.HemisphereLight('#fff2e7', '#746d98', 2.5);
scene.add(ambient);
const sun = new THREE.DirectionalLight('#fff0d9', 3.1);
sun.position.set(-8, 17, 9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 21, bottom: -20, near: 1, far: 80 });
sun.shadow.normalBias = 0.025;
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
  red: mat('#b94951'), redLight: mat('#db7370'), darkRed: mat('#823d52'),
  roof: mat('#55516f'), roofLight: mat('#77708f'), roofDark: mat('#3e3c58'),
  gold: mat('#dcb980'), goldLight: mat('#f0d7a1'), wood: mat('#735366'),
  bark: mat('#70596c'), barkLight: mat('#89687b'), paper: mat('#fff0d8'),
  wall: mat('#e9cfb6'), stone: mat('#b0adbd'), stoneLight: mat('#d0c8cc'),
  stoneDark: mat('#88879e'), grass: mat('#a5b9a0'), moss: mat('#849f93'),
  soil: mat('#8c8098'), darkSoil: mat('#686278'), edging: mat('#c5afb4'),
  foliage: [mat('#edb0d1'), mat('#e49cc7'), mat('#d28fbb'), mat('#f3c1d9'), mat('#cf91c2')],
  leaf: [mat('#93aea0'), mat('#bcc9ad'), mat('#839d97')],
  glow: mat('#ffe4ad', { emissive: '#ffc479', emissiveIntensity: 0.65 }),
  spirit: mat('#c8adff', { emissive: '#9571ff', emissiveIntensity: 1.1 }),
  bloom: mat('#c3a8ef', { emissive: '#9b75ef', emissiveIntensity: 0.1 }),
  grassGlow: mat('#ffffff',{vertexColors:true,side:THREE.DoubleSide,emissive:'#70e8d5',emissiveIntensity:0}),
  window: mat('#ffe5ba', { emissive: '#ffc477', emissiveIntensity: 0.1 }),
};
const nightLights = [];
const glowGradient=new THREE.DataTexture(new Uint8Array([0,0,0,255, 0,0,0,255, 8,8,8,255, 35,35,35,255, 85,85,85,255, 150,150,150,255, 210,210,210,255, 255,255,255,255]),1,8,THREE.RGBAFormat);
glowGradient.minFilter=glowGradient.magFilter=THREE.LinearFilter;glowGradient.needsUpdate=true;M.grassGlow.emissiveMap=glowGradient;
const world = new THREE.Group();
scene.add(world);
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

// A long rectangular plinth lets the approach, courtyard and sacred grove read in depth.
const ground = mesh(new THREE.PlaneGeometry(300, 300), new THREE.ShadowMaterial({ opacity: 0.19 }), scene);
ground.rotation.x = -Math.PI / 2; ground.position.y = -1.44; ground.castShadow = false;
box(0,-1.20,-1.0,14.15,0.34,24.10,M.darkSoil);
box(0,-0.70,-1.0,14.32,0.70,24.28,M.soil);
box(0,-0.30,-1.0,14.46,0.12,24.42,M.edging);
box(0,-0.13,-1.0,14.35,0.24,24.30,M.grass);
for(const side of [-1,1]) {
  for(let i=0;i<30;i++) {
    const z=-12.7+i*0.8;
    box(side*7.17,-0.69,z,0.045,0.61,0.755,i%5?M.soil:M.stoneDark);
  }
  for(let i=0;i<18;i++)box(-6.8+i*0.8,-0.69,-1+side*12.16,0.755,0.61,0.045,i%4?M.soil:M.stoneDark);
}
// One smooth surface replaces stacked extruded shelves and their continuous rock rims.
const terrainGeo=new THREE.PlaneGeometry(14.35,24.3,34,58);terrainGeo.rotateX(-Math.PI/2);terrainGeo.translate(0,0,-1);
const terrainColors=[],terrainPosition=terrainGeo.attributes.position;
for(let i=0;i<terrainPosition.count;i++) {
  const x=terrainPosition.getX(i),z=terrainPosition.getZ(i),y=gardenHeight(x,z);
  terrainPosition.setY(i,y);
  const slope=Math.hypot(gardenHeight(x+0.1,z)-gardenHeight(x-0.1,z),gardenHeight(x,z+0.1)-gardenHeight(x,z-0.1))/0.2;
  // Broad related hues follow moisture and sun exposure, rather than random rainbow faces.
  const warmth=(Math.sin(x*0.46+z*0.19)+Math.cos(z*0.37-0.8)+2)/4;
  const moisture=(Math.sin(x*0.38-z*0.28+1)+1)/2;
  const color=new THREE.Color('#a2b59b').lerp(new THREE.Color('#c0c49b'),warmth*0.58);
  color.lerp(new THREE.Color('#789d95'),moisture*0.34+Math.min(0.14,slope*0.12));
  const groveTint=Math.exp(-((x-2)**2+(z+9.7)**2)/17);
  color.lerp(new THREE.Color('#b6acb3'),groveTint*0.16);
  color.multiplyScalar(0.98+0.025*Math.sin(x*1.9+z)*Math.cos(z*1.25));terrainColors.push(color.r,color.g,color.b);
}
terrainGeo.setAttribute('color',new THREE.Float32BufferAttribute(terrainColors,3));terrainGeo.computeVertexNormals();
// Duplicate triangle vertices so every triangle has one normal and one restrained color.
const facetedTerrain=terrainGeo.toNonIndexed();terrainGeo.dispose();
const facetColors=facetedTerrain.attributes.color;
for(let i=0;i<facetColors.count;i+=3) {
  const r=(facetColors.getX(i)+facetColors.getX(i+1)+facetColors.getX(i+2))/3;
  const g=(facetColors.getY(i)+facetColors.getY(i+1)+facetColors.getY(i+2))/3;
  const b=(facetColors.getZ(i)+facetColors.getZ(i+1)+facetColors.getZ(i+2))/3;
  const tint=1+0.018*Math.sin(i*1.713);
  for(let j=0;j<3;j++)facetColors.setXYZ(i+j,r*tint,g*tint,b*tint);
}
facetedTerrain.computeVertexNormals();
const terrainMaterial=mat('#ffffff',{vertexColors:true});mesh(facetedTerrain,terrainMaterial);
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
const approach=new THREE.CatmullRomCurve3([new THREE.Vector3(-2.1,1.2,3.35),new THREE.Vector3(-1.5,1.2,1.7),new THREE.Vector3(-1.9,1.2,-0.2),new THREE.Vector3(-2.5,1.2,-2.4)]);
for(let row=0;row<15;row++) {
  const t=row/14,p=approach.getPoint(t),tangent=approach.getTangent(t),angle=Math.atan2(tangent.x,tangent.z);
  for(let col=-1;col<=1;col++) {
    const stone=box(p.x+Math.cos(angle)*col*0.52,gardenHeight(p.x+Math.cos(angle)*col*0.52,p.z-Math.sin(angle)*col*0.52)+0.055,p.z-Math.sin(angle)*col*0.52,0.49,0.065,0.38,(row+col)%5?M.stoneLight:M.stone);
    stone.rotation.y=angle+rand(-0.025,0.025);
  }
}
// Flat stones climb the grassy knoll without constructing another raised terrace.
for(let i=0;i<10;i++) {
  const x=0.35+i*0.105,z=-5.8-i*0.27,y=gardenHeight(x,z);
  const stone=box(x,y+0.045,z,1.32,0.085,0.29,M.stoneLight);
  stone.rotation.x=Math.atan2(gardenHeight(x,z-0.1)-gardenHeight(x,z+0.1),0.2);
  stone.rotation.y=-0.12;
}

// Roof surfaces are curved in both axes: lifted eaves, pronounced ridge and tile ribs.
function roof(parent, width, depth, y, rise) {
  const nx = 20, nz = 12;
  function height(x, z) {
    const u = Math.abs(x) / (width / 2), v = Math.abs(z) / (depth / 2);
    return y + rise * Math.pow(1 - u, 1.6) + 0.19 * Math.pow(u, 9) + 0.17 * Math.pow(v, 8) * Math.pow(u, 2);
  }
  const pos = [], idx = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = (i / nx - 0.5) * width, z = (j / nz - 0.5) * depth;
    pos.push(x, height(x,z), z);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i; idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const rm = mesh(g, M.roof, parent); rm.material.side = THREE.DoubleSide;
  for (let k = 0; k <= 22; k++) {
    const z = (k / 22 - 0.5) * depth;
    const points = [];
    for (let i = 0; i <= 20; i++) { const x = (i / 20 - 0.5) * width; points.push([x, height(x,z) + 0.018, z]); }
    tube(points, 0.022, k % 2 ? M.roofLight : M.roofDark, parent);
  }
  for (const z of [-depth / 2, depth / 2]) {
    const p = [];
    for (let i = 0; i <= 20; i++) { const x = (i / 20 - 0.5) * width; p.push([x, height(x,z), z]); }
    tube(p, 0.09, M.gold, parent);
    tube(p.map(([x,y,z]) => [x,y - 0.13,z]), 0.10, M.roofDark, parent);
  }
  for (const x of [-width / 2, width / 2]) {
    tube([[x,height(x,-depth/2),-depth/2],[x,height(x,0),0],[x,height(x,depth/2),depth/2]], 0.085, M.roofLight, parent);
  }
  tube([[0,y+rise+0.29,-depth/2-0.13],[0,y+rise+0.12,0],[0,y+rise+0.29,depth/2+0.13]],0.10,M.gold,parent);
  return height;
}
function shide(x, y, z, size, parent) {
  for (let i = 0; i < 4; i++) {
    const p = box(x + (i % 2) * size * 0.34, y - i * size * 0.42, z, size * 0.62, size * 0.6, 0.015, M.paper, parent);
    p.rotation.z = i % 2 ? -0.45 : 0.45;
  }
}
function rope(x1, x2, y, z, parent, count = 5) {
  tube([[x1,y,z],[x1*0.5,y-0.13,z],[0,y-0.24,z],[x2*0.5,y-0.13,z],[x2,y,z]],0.065,M.gold,parent);
  for(let i=0;i<count;i++) {
    const x=x1+(x2-x1)*(i+0.5)/count;
    shide(x,y-0.16,z,0.17,parent);
  }
}
function lantern(x, y, z, parent = world, stone = true) {
  const g = new THREE.Group(); g.position.set(x,y,z); parent.add(g);
  if(stone) {
    box(0,0.08,0,0.55,0.16,0.55,M.stone,g);
    box(0,0.19,0,0.38,0.08,0.38,M.stoneLight,g);
    cylinder(0,0.46,0,0.12,0.18,0.5,M.stone,g);
    box(0,0.75,0,0.45,0.12,0.45,M.stoneLight,g);
  }
  const h = stone ? 1.02 : 0;
  box(0,h,0,0.32,0.40,0.32,M.glow,g);
  for(const x of [-0.18,0.18]) for(const z of [-0.18,0.18]) box(x,h,z,0.045,0.44,0.045,stone?M.stoneDark:M.darkRed,g);
  box(0,h-0.24,0,0.45,0.07,0.45,stone?M.stone:M.gold,g);
  cylinder(0,h+0.30,0,0.12,0.40,0.20,stone?M.stone:M.roof,g,4).rotation.y=Math.PI/4;
  cylinder(0,h+0.47,0,0,0.09,0.15,M.gold,g);
  return g;
}
function shrine(x, y, z, scale = 1, main = false) {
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
  const tm=mesh(new THREE.ShapeGeometry(tri),M.wall,g);tm.position.set(0,2.53,1.05);
  for(const a of [-1,1]) beam([0,3.4,1.08],[a*1.50,2.56,1.08],0.065,M.red,g);
  cylinder(0,2.91,1.10,0.19,0.19,0.025,M.gold,g,16).rotation.x=Math.PI/2;
  const emblem = mesh(new THREE.TorusGeometry(0.105,0.028,4,12),M.darkRed,g); emblem.position.set(0,2.91,1.13);
  roof(g,4.6,3.15,2.55,1.07);
  for(const zz of [-0.90,0.90]) {
    beam([-0.43,3.56,zz],[0.43,4.25,zz],0.075,M.gold,g);
    beam([0.43,3.56,zz],[-0.43,4.25,zz],0.075,M.gold,g);
  }
  for(let i=0;i<5;i++) { const b= cylinder(0,3.80,-0.8+i*0.4,0.085,0.085,0.62,M.gold,g); b.rotation.z=Math.PI/2; }
  rope(-1.45,1.45,2.24,1.20,g);
  for(const a of [-1,1]) { beam([a*1.32,2.34,1.35],[a*1.32,1.90,1.35],0.018,M.gold,g); lantern(a*1.32,1.64,1.35,g,false); }
  for(let i=0;i<3;i++) box(0,0.10+i*0.09,1.68-i*0.17,1.73,0.13,0.33,M.wood,g);
  if(main) {
    box(0,0.66,1.02,0.78,0.47,0.42,M.red,g);
    box(0,0.93,1.02,0.91,0.08,0.49,M.gold,g);
    for(let i=0;i<7;i++) box((i-3)*0.115,0.98,1.02,0.055,0.022,0.41,M.wood,g);
    tube([[0,2.30,1.3],[0.03,1.91,1.30],[-0.02,1.34,1.36]],0.032,M.goldLight,g);
    cylinder(-0.02,1.24,1.36,0.085,0.025,0.22,M.red,g);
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
    box(a*1.30,0.015,0,0.46,0.07,0.43,M.stoneLight,g);
  }
  box(0,2.25,0,3.28,0.16,0.20,M.red,g);
  box(0,2.50,0,0.16,0.52,0.19,M.red,g);
  tube([[-1.89,2.99,0],[-1.52,2.86,0],[0,2.78,0],[1.52,2.86,0],[1.89,2.99,0]],0.135,M.roofDark,g);
  tube([[-1.85,2.86,0],[-1.50,2.73,0],[0,2.65,0],[1.50,2.73,0],[1.85,2.86,0]],0.095,M.red,g);
  tube([[-1.87,3.075,0],[-1.51,2.96,0],[0,2.88,0],[1.51,2.96,0],[1.87,3.075,0]],0.033,M.gold,g);
  box(0,2.44,0.14,0.32,0.46,0.075,M.gold,g);
  box(0,2.44,0.185,0.24,0.36,0.025,M.roofDark,g);
  for(let i=0;i<3;i++) ball(0,2.55-i*0.11,0.21,0.037,0.035,0.01,M.gold,g);
  rope(-1.19,1.19,2.13,0.04,g,4);
  return g;
}
torii(-2.2,0.1,9.6,1.02).rotation.y=-0.12;
torii(1.48,gardenHeight(1.48,-7.95),-7.95,0.91).rotation.y=-0.25;

function rail(a,b,y,parent=world) {
  const d=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.ceil(d/0.60);
  for(let i=0;i<=n;i++) {
    const x=THREE.MathUtils.lerp(a[0],b[0],i/n), z=THREE.MathUtils.lerp(a[1],b[1],i/n);
    box(x,y+0.31,z,0.105,0.62,0.105,M.red,parent);
    box(x,y+0.65,z,0.15,0.07,0.15,M.roofDark,parent);
  }
  for(const h of [0.24,0.53]) beam([a[0],y+h,a[1]],[b[0],y+h,b[1]],0.048,M.red,parent);
  beam([a[0],y+0.66,a[1]],[b[0],y+0.66,b[1]],0.055,M.redLight,parent);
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
    if(a===1&&i%2===0)lantern(0,1.68,zz,g,false);
  }
  box(0,2.13,0,1.62,0.10,length+0.12,M.red,g);
  roof(g,2.18,length+0.5,2.20,0.49);
  rail([-0.69,-length/2],[-0.69,length/2],0.20,g);
  return g;
}
corridor(-5.02,-0.95,4.1).rotation.y=-0.12;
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
      const bottom=Math.min(walkwayTop-0.20,gardenHeight(x,z)-0.045),top=walkwayTop-0.12;
      cylinder(x,(top+bottom)/2,z,0.075,0.09,top-bottom,M.wood);
    }
    beam([feet[0][0],walkwayTop-0.15,feet[0][1]],[feet[1][0],walkwayTop-0.15,feet[1][1]],0.085,M.wood);
  }
  // Only the exposed outer bank has a railing, leaving the landward side open.
  if(i>0)rail(a.right,b.right,walkwayTop);
}
const entry=walkwayRoute[0];
const sill=box(entry[0],walkwayTop-0.035,entry[1],0.40,0.08,1.32,M.stoneLight);
sill.rotation.y=-Math.atan2(walkwayRoute[1][1]-entry[1],walkwayRoute[1][0]-entry[0]);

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
rail([-1.53,1.5],[1.53,1.5],1.28,waterHall);
rail([-1.53,-1.50],[-0.70,-1.50],1.28,waterHall);
rail([0.70,-1.50],[1.53,-1.50],1.28,waterHall);
// The rear opening meets the route; the front veranda ends cleanly inside its railing.

lantern(-1.28,1.30,1.21,waterHall);
const waterside=new THREE.Group();waterside.position.set(pavilionCenter[0],walkwayTop,pavilionCenter[1]);waterside.rotation.y=waterHallPose.angle;world.add(waterside);
for(const x of [-0.63,0.63])for(const z of [-0.92,0.92])box(x,0.96,z,0.1,1.92,0.1,M.red,waterside);
roof(waterside,1.86,2.6,1.93,0.51);
lantern(0,1.5,0,waterside,false);

// Sacred sakura: blue energy remains inside irregular bark fissures; roots stay solid and dark.
M.sacredBark=mat('#ffffff',{...sacredBarkTextures(),emissive:'#248be9',emissiveIntensity:0.16});
M.sacredFace=mat('#ffffff',{...sacredFaceTextures(),emissive:'#3aaff2',emissiveIntensity:0.18});
M.sacredFoliage=M.foliage.map(m=>{const c=m.clone();c.emissive.set('#7954b0');c.emissiveIntensity=0;return c;});
const blossomBatches = [...M.foliage,...M.sacredFoliage].map(m => ({ material:m, transforms:[] }));
function addBlossom(x,y,z,sx,sy,sz,palette) {
  const transform = new THREE.Object3D(); transform.position.set(x,y,z); transform.scale.set(sx,sy,sz); transform.rotation.set(rand(-0.4,0.4),rand(0,6.28),rand(-0.3,0.3)); transform.updateMatrix();
  blossomBatches[palette].transforms.push(transform.matrix.clone());
}
function sakura(x,y,z,size=1,sacred=false) {
  const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(size);world.add(g);
  const bend=([px,py,pz])=>sacred?[px*1.23-py*0.16,py*0.93,pz*1.13]:[px,py,pz];
  const branch=(points,radii,material=M.bark)=>mesh(branchGeometry(points,radii,Math.max(6,points.length*3),sacred?12:10),material,g);
  branch([[0,-0.03,0],[0.17,1.4,0],[-0.18,2.6,0.03],[0.22,3.74,-0.06],[0.45,4.3,0]],sacred?[0.48,0.34,0.27,0.15,0.02]:[0.38,0.29,0.22,0.13,0.015],sacred?M.sacredBark:M.bark);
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
    const a=i*6.28/7,r=0.85+(i%3)*0.17;
    branch([[0,0.42,0],[Math.cos(a)*0.42,0.14,Math.sin(a)*0.35],[Math.cos(a)*r,0.025,Math.sin(a)*r*0.75]],[0.21,0.13,0.01]);
  }

  if(sacred) {
    const collar = mesh(new THREE.TorusGeometry(0.37,0.05,5,18),M.gold,g); collar.rotation.x=Math.PI/2;collar.position.y=1.10;
    for(const a of [-1,0,1]) shide(a*0.26,1.08,0.31,0.13,g);
    // The knotted trunk suggests the shrine's characteristic kitsune face.
    const knot=mesh(new THREE.SphereGeometry(1,14,10),M.sacredFace,g);knot.position.set(0,2.20,0.20);knot.scale.set(0.40,0.50,0.28);
    for(const a of [-1,1]) {
      branch([[a*0.28,2.45,0.24],[a*0.38,2.73,0.17],[a*0.48,2.95,0.04]],[0.14,0.085,0.012]);
      branch([[a*0.23,2.16,0.38],[a*0.12,2.05,0.5],[0,2.01,0.57]],[0.11,0.095,0.04]);
    }
  }
  const clusters = [[0.4,4.22,0,1.0],[-0.6,3.87,-0.65,0.90],[1.5,3.57,0.32,0.95],[-1.58,3.21,0.15,0.90],[-1.43,3.11,0.98,0.75],[0.49,3.35,-1.12,0.87],[-0.44,3.48,0.97,0.88],[0.34,3.83,0.55,1.02]];
  if(sacred) {
    clusters.push([1.95,2.81,0.73,0.65],[-2.0,3.12,0.65,0.63]);
    // Apply the same affine bend to bark, rope, kitsune knot and roots.
    g.updateMatrix();
    g.matrix.multiply(new THREE.Matrix4().set(1.23,-0.16,0,0, 0,0.93,0,0, 0,0,1.13,0, 0,0,0,1));
    g.matrixAutoUpdate=false;
  }
  for(const [cx,cy,cz,r] of clusters) {
    for(let j=0;j<15;j++) {
      const angle=rand(0,Math.PI*2), radius=Math.sqrt(rand())*r*0.75;
      const lx=cx+Math.cos(angle)*radius, ly=cy+rand(-0.15,0.38), lz=cz+Math.sin(angle)*radius;
      const s=rand(0.37,0.64)*r;
      const [bx,by,bz]=bend([lx,ly,lz]);
      addBlossom(x+bx*size,y+by*size,z+bz*size,s*size*(sacred?1.20:1),rand(0.24,0.40)*size,s*size,Math.floor(rand(0,5))+(sacred?5:0));
    }
  }
}
sakura(2.0,gardenHeight(2,-9.7),-9.7,2.05,true);
sakura(-5.65,0.08,9.05,0.79);
sakura(4.55,0.33,5.8,0.64);
sakura(-5.85,gardenHeight(-5.85,-5.9),-5.9,0.67);
sakura(-0.5,gardenHeight(-0.5,0.95),0.95,0.47);
for(const batch of blossomBatches) {
  const inst=new THREE.InstancedMesh(ico1,batch.material,batch.transforms.length);
  batch.transforms.forEach((m,i)=>inst.setMatrixAt(i,m));inst.castShadow=true;inst.receiveShadow=true;world.add(inst);
}

// One large irregular water body wraps the southern approach and the eastern headland.
const pondShape=new THREE.Shape();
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
const islands=[[4.55,5.8,1.03],[-4.75,5.55,0.55],[4.95,-4.6,0.47]];
for(const [x,z,r] of islands){const hole=new THREE.Path();hole.absellipse(x,z,r,r*0.82,0,Math.PI*2,true);pondShape.holes.push(hole);}
const pondGeo=new THREE.ShapeGeometry(pondShape,48);pondGeo.rotateX(Math.PI/2);
const waterMaterial=new THREE.MeshPhysicalMaterial({color:'#78b9ba',roughness:0.24,metalness:0.12,transparent:true,opacity:0.89,side:THREE.DoubleSide,clearcoat:0.9});
const water=mesh(pondGeo,waterMaterial);water.position.y=0.095;water.castShadow=false;
const waterOutline=pondShape.getPoints(48).map(p=>[p.x,p.y]);
function isWater(x,z){return contains(waterOutline,x,z)&&gardenHeight(x,z)<0.10&&!islands.some(([ix,iz,r])=>((x-ix)/r)**2+((z-iz)/(r*0.82))**2<1.15);}
// Loose groups of boulders leave breathing room between the coves and grassy banks.
const pondPoints=pondShape.getSpacedPoints(150);
pondPoints.forEach((p,i)=>{
  if(gardenHeight(p.x,p.y)>0.11||i%9>3)return;
  const size=rand(0.18,0.43);
  ball(p.x+rand(-0.12,0.12),0.10,p.y,size,rand(0.12,0.27),size*rand(0.7,1.25),i%4===0?M.moss:M.stone);
});
for(const [x,z,r] of islands) {
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;ball(x+Math.cos(a)*r,0.12,z+Math.sin(a)*r*0.82,rand(0.17,0.28),0.21,0.23,M.stoneDark);}
  ball(x,0.14,z,r,0.28,r*0.82,M.moss);
}
// A narrow cascade brings the grove's rocky edge down to the eastern pool.
const foamMaterial=new THREE.MeshBasicMaterial({color:'#c9edeb',transparent:true,opacity:0.55,side:THREE.DoubleSide});
for(let i=0;i<5;i++) {
  const x=4.45+i*0.14;
  tube([[x,gardenHeight(x,-7.15)+0.025,-7.15],[x+0.08,gardenHeight(x+0.08,-6.93)+0.025,-6.93],[x+0.17,0.18,-6.65]],0.045+i%2*0.015,foamMaterial);
}
for(let i=0;i<7;i++)ball(4.4+rand(0,0.9),0.12,-6.6+rand(-0.15,0.2),0.1,0.025,0.1,foamMaterial);


function archedBridge(x,z,length,width,rotation) {
  const bridge=new THREE.Group();bridge.position.set(x,0.20,z);bridge.rotation.y=rotation;world.add(bridge);
  const count=Math.ceil(length/0.15);
  for(let i=0;i<=count;i++){const px=(i/count-0.5)*length,h=0.39*Math.cos(px/length*Math.PI);const p=box(px,h,0,length/count-0.012,0.10,width,M.barkLight,bridge);p.rotation.z=-0.39*Math.sin(px/length*Math.PI);}
  for(const pz of [-width/2-0.04,width/2+0.04]) {
    for(let i=0;i<9;i++){const px=(i/8-0.5)*length,h=0.39*Math.cos(px/length*Math.PI);box(px,h+0.37,pz,0.09,0.74,0.09,M.red,bridge);box(px,h+0.76,pz,0.16,0.075,0.16,M.gold,bridge);}
    for(const offset of [-0.10,0.35,0.73]){const pts=[];for(let i=0;i<=20;i++){const px=(i/20-0.5)*length;pts.push([px,0.39*Math.cos(px/length*Math.PI)+offset,pz]);}tube(pts,offset<0?0.095:0.047,offset<0?M.wood:M.red,bridge);}
  }
}
archedBridge(-2.0,7.0,4.2,1.55,1.47);
// Unequal stepping stones meander from the east bank to the sakura island.
for(let i=0;i<7;i++) {
  const z=9.1-i*0.4,x=4.5+Math.sin(i*0.7)*0.43;
  cylinder(x,0.16,z,0.23+(i%3)*0.035,0.29,0.15,M.stoneLight,world,6);
}

const reeds=new THREE.Group();world.add(reeds);
for(const [x,z] of [[-6.1,5.1],[0.8,9.8],[6.25,1.8],[5.85,-5.3]])for(let i=0;i<9;i++) {
  const px=x+rand(-0.2,0.2),pz=z+rand(-0.2,0.2),h=rand(0.38,0.75);beam([px,0.12,pz],[px+rand(-0.08,0.08),h,pz],0.015,M.moss,reeds);cylinder(px,h,pz,0.035,0.035,0.11,M.gold,reeds);
}
const koi=[];
for(let i=0;i<12;i++) {
  const g=new THREE.Group();world.add(g);
  ball(0,0,0,0.07,0.028,0.18,i%2?M.paper:M.redLight,g);
  ball(0,0,0.16,0.10,0.018,0.07,M.paper,g);
  ball(0,0.02,-0.055,0.049,0.015,0.063,M.red,g);
  koi.push({g,phase:i*1.26,side:i%2?1:-1});
}
const rippleMaterial = new THREE.MeshBasicMaterial({color:'#e0eeee',transparent:true,opacity:0.36,side:THREE.DoubleSide,depthWrite:false});
const ripples=[];
for(const [x,z] of [[0.2,7.8],[2.65,3.7],[3.0,7.9],[5.5,0.1],[4.7,-6.4]]) {
  for(let i=0;i<2;i++){const m=mesh(new THREE.RingGeometry(0.19+i*0.14,0.202+i*0.14,40),rippleMaterial.clone());m.rotation.x=-Math.PI/2;m.position.set(x,0.11,z);m.castShadow=false;ripples.push(m);}
}

function fox(x,y,z,rotation=0) {
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rotation;world.add(g);
  box(0,0.1,0,0.60,0.20,0.64,M.stoneDark,g);box(0,0.24,0,0.66,0.09,0.70,M.stoneLight,g);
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
fox(-3.85,0.07,9.45,0.1);fox(-0.52,0.07,9.7,-0.3);
fox(0.23,gardenHeight(0.23,-8.02),-8.02,0.1);fox(2.72,gardenHeight(2.72,-7.9),-7.9,-0.4);
for(const [x,y,z] of [[-3.7,0.06,10.45],[-0.5,0.06,10.6],[-3.05,0.07,4.8],[-0.9,1.14,2.5],[-3.8,1.14,-2.4],[0.3,1.14,-5.7],[3.8,1.98,-9.0],[-0.5,1.98,-10.5],[-6.0,1.14,-10.7]])lantern(x,gardenHeight(x,z),z);

// Ema prayer plaques and a little purification pavilion on the right.
const ema=new THREE.Group();ema.position.set(-3.45,gardenHeight(-3.45,-1.8),-1.8);ema.rotation.y=-0.25;world.add(ema);
for(const a of [-1,1]) {box(a*0.66,0.70,0,0.11,1.40,0.12,M.red,ema);box(a*0.66,0.05,0,0.26,0.1,0.30,M.stone,ema);}
box(0,1.38,0,1.68,0.10,0.24,M.roof,ema);
for(const y of [0.60,1.03]) {
  box(0,y,0,1.42,0.06,0.08,M.wood,ema);
  for(let i=0;i<5;i++) {
    const x=(i-2)*0.265;beam([x,y,0],[x,y-0.10,0.035],0.01,M.gold,ema);
    const p=box(x,y-0.23,0.035,0.205,0.22,0.05,M.goldLight,ema);p.rotation.z=rand(-0.10,0.10);
    for(let j=0;j<2;j++) box(x+(j-0.5)*0.055,y-0.22,0.065,0.012,0.095,0.01,M.wood,ema);
  }
}
const basin=new THREE.Group();basin.position.set(-4.05,gardenHeight(-4.05,2.2),2.2);world.add(basin);
box(0,0.18,0,0.90,0.36,0.65,M.stone,basin);box(0,0.375,0,0.75,0.035,0.49,waterMaterial,basin);
for(const a of [-1,1]) {box(a*0.44,0.42,0,0.11,0.14,0.73,M.stoneLight,basin);box(0,0.42,a*0.33,0.94,0.14,0.10,M.stoneLight,basin);}
beam([-0.40,0.52,0.1],[0.40,0.52,0.1],0.034,M.gold,basin);
beam([0.15,0.54,-0.21],[0.15,0.54,0.29],0.019,M.wood,basin);
cylinder(0.15,0.56,-0.18,0.07,0.07,0.065,M.gold,basin);
for(const x of [-0.65,0.65])for(const z of [-0.48,0.48])box(x,0.90,z,0.08,1.80,0.08,M.red,basin);
roof(basin,1.90,1.52,1.84,0.48);

// Rounded garden stones, azalea shrubs, individually folded blades and flower stars.
const grassTransforms=[], flowerTransforms=[];
const instanceDummy=new THREE.Object3D();
function tuft(x,y,z,s=1) {
  for(let i=0;i<5;i++) {
    instanceDummy.position.set(x+rand(-0.10,0.10)*s,y+0.13*s,z+rand(-0.10,0.10)*s);
    instanceDummy.rotation.set(rand(-0.4,0.4),rand(0,6.28),rand(-0.4,0.4));instanceDummy.scale.set(0.038*s,rand(0.16,0.32)*s,0.022*s);instanceDummy.updateMatrix();grassTransforms.push(instanceDummy.matrix.clone());
  }
}

for(let i=0;i<700;i++) {
  const x=rand(-6.9,6.9),z=rand(-12.65,10.65);
  if(isWater(x,z)||(x>-3.4&&x<-0.7&&z>-2.9&&z<4.9)||(x>-5.35&&x<0.1&&z>-6.2&&z<-2.75)||(x<-4.1&&x>-6.0&&z>-3.2&&z<1.5))continue;
  tuft(x,gardenHeight(x,z),z,rand(0.6,1.25));
}
const grassMesh=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,3),M.moss,grassTransforms.length);
grassTransforms.forEach((m,i)=>grassMesh.setMatrixAt(i,m));grassMesh.castShadow=true;world.add(grassMesh);
for(const [x,z,s] of [[-6.7,2.8,0.4],[-6.5,9.4,0.35],[-4.6,10.3,0.38],[6.7,2.8,0.45],[6.5,9.9,0.40],[2.8,10.3,0.3],[-0.7,-10.8,0.73],[3.8,-10.7,0.6],[-6.5,-7.3,0.50],[5.6,-8.5,0.55],[-4.75,5.55,0.30],[4.55,5.8,0.45]]) {
  const y=gardenHeight(x,z);
  ball(x,y+s*0.3,z,s,s*0.68,s*0.75,M.stone);
  ball(x-0.28,y+0.13,z+0.2,s*0.6,s*0.28,s*0.55,M.moss);
}
for(const [x,z,s] of [[-6.3,10.3,0.40],[6.2,10.2,0.47],[2.8,10.5,0.33],[-3.3,0.5,0.37],[0.15,-4.8,0.50],[-3.2,-7.0,0.42],[-5.85,-7.3,0.38],[5.8,-8.6,0.40],[-3.5,-11.5,0.5],[3.6,-11.4,0.50],[-6.65,-2.5,0.3],[6.8,-2.5,0.3]]) {
  const y=gardenHeight(x,z);
  for(let i=0;i<5;i++) ball(x+rand(-0.25,0.25),y+s*0.6+rand(0,0.16),z+rand(-0.22,0.22),s,s*0.7,s,M.leaf[i%3]);
  for(let i=0;i<14;i++) {instanceDummy.position.set(x+rand(-s,s),y+s+rand(-0.05,0.18),z+rand(-s,s));instanceDummy.rotation.set(rand(0,2),rand(0,6),0);instanceDummy.scale.setScalar(rand(0.035,0.065));instanceDummy.updateMatrix();flowerTransforms.push(instanceDummy.matrix.clone());}
}
const flowerMesh=new THREE.InstancedMesh(ico,M.foliage[3],flowerTransforms.length);flowerTransforms.forEach((m,i)=>flowerMesh.setMatrixAt(i,m));world.add(flowerMesh);

// Scattered petals and a slow, quiet shower. Animation respects reduced-motion.
const petalShape=new THREE.Shape();petalShape.moveTo(0,-0.07);petalShape.quadraticCurveTo(0.07,0.02,0.026,0.07);petalShape.lineTo(0,0.048);petalShape.lineTo(-0.026,0.07);petalShape.quadraticCurveTo(-0.07,0.02,0,-0.07);
const petalGeo=new THREE.ShapeGeometry(petalShape,3);
const petalMaterial=new THREE.MeshStandardMaterial({color:'#f6c1db',side:THREE.DoubleSide,roughness:1});
const scattered=new THREE.InstancedMesh(petalGeo,petalMaterial,550);
for(let i=0;i<550;i++) {
  const x=rand(-6.8,6.8),z=rand(-12.3,10.5);
  let y=gardenHeight(x,z)+0.04;
  if(isWater(x,z))y=0.115;
  if(x>-5.3&&x<0.1&&z<-2.6&&z>-6.4)y=-2;
  instanceDummy.position.set(x,y,z);instanceDummy.rotation.set(-Math.PI/2,0,rand(0,6.28));instanceDummy.scale.setScalar(rand(0.45,0.85));instanceDummy.updateMatrix();scattered.setMatrixAt(i,instanceDummy.matrix);
}world.add(scattered);
const falling=new THREE.InstancedMesh(petalGeo,petalMaterial,85);falling.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(falling);
const petals=Array.from({length:85},()=>({x:rand(-5.8,5.8),y:rand(0.4,11.8),z:rand(-11.5,9.5),speed:rand(0.16,0.34),phase:rand(0,6.28),s:rand(0.6,1.0)}));
const motes=new THREE.Group();world.add(motes);
for(let i=0;i<36;i++) {const m=ball(rand(-5.6,5.6),rand(2.0,6.5),rand(-11,8.5),0.026,0.026,0.026,M.spirit,motes);m.userData.phase=rand(0,6.28);m.userData.y=m.position.y;m.castShadow=false;}

// Clumps of fine grass and paired luminous leaves echo the shrine's cyan ground vegetation.
// No luminous flowers or point source remain under the ordinary foreground sakura.
function pathDistance(x,z,a,b) {
  const dx=b[0]-a[0],dz=b[1]-a[1],t=THREE.MathUtils.clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);
  return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
}
const approachSamples=approach.getPoints(32);
function canPlantGlow(x,z) {
  if(Math.abs(x)>6.88||z<-12.5||z>10.78||isWater(x,z))return false;
  if(Math.hypot(x-4.55,z-5.8)<1.65||Math.hypot(x-2,z+9.7)<1.35)return false;
  for(const [cx,cz,hx,hz] of [[-2.6,-4.45,2.65,1.9],[-5.02,-0.95,1.08,2.4],[-4.8,-9,1.4,1.25],[-4.05,2.2,1.0,0.88],[-3.45,-1.8,0.95,0.5],[-2.1,9.9,1.2,1.25],[-1.95,4.3,1.35,0.95]])
    if(Math.abs(x-cx)<hx&&Math.abs(z-cz)<hz)return false;
  if(approachSamples.some(p=>Math.hypot(x-p.x,z-p.z)<0.92))return false;
  if(pathDistance(x,z,[0.35,-5.8],[1.30,-8.23])<0.8)return false;
  for(let i=0;i<walkwayRoute.length-1;i++)if(pathDistance(x,z,walkwayRoute[i],walkwayRoute[i+1])<0.93)return false;
  return true;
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
  const g=new THREE.Group();g.position.set(x,gardenHeight(x,z)+0.015,z);g.scale.setScalar(scale*rand(0.65,1));world.add(g);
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
  const light=new THREE.PointLight(color,0,range,2);light.position.set(x,y,z);scene.add(light);nightLights.push({light,power});
}
for(const [x,y,z] of [[-3.7,1.75,10.45],[-0.5,1.75,10.6],[-5.0,3.0,-0.5],[pavilionCenter[0],3.0,pavilionCenter[1]],[-2.6,3.0,-3.0],[4.35,2.6,1.5]])nightLight(x,y,z,'#ffb96f',2.8,5.5);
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
for(const [x,z] of grassLightPatches)nightLight(x,gardenHeight(x,z)+0.25,z,'#74e5d4',0.18,1.25);

// Bake stationary pieces by material; keep fish, ripples and particles independent.
// This preserves the detail while avoiding thousands of draw calls every frame.
const dynamicObjects=new Set([falling,motes,...koi.map(k=>k.g),...ripples]);
const batches=new Map();
world.updateMatrixWorld(true);
world.traverse(object=>{
  if(!object.isMesh||object.isInstancedMesh)return;
  for(let p=object;p&&p!==world;p=p.parent)if(dynamicObjects.has(p))return;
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
  combined.castShadow=batch.cast;combined.receiveShadow=batch.receive;world.add(combined);
  batch.objects.forEach(object=>object.removeFromParent());geometries.forEach(g=>g.dispose());
}

const dayCycle=createDayCycle({renderer,scene,camera,sun,ambient,rim,materials:M,nightLights,waterMaterial,ground,motes});

// Fit the actual composition and reserve screen space for the clock, including short screens.
const framingCamera=new THREE.PerspectiveCamera();
framingCamera.position.copy(homePosition);framingCamera.lookAt(homeTarget);framingCamera.updateMatrixWorld(true);
const framePoints=[];
for(const x of [-7.5,7.5])for(const z of [-13.2,11.3])framePoints.push(new THREE.Vector3(x,-1.45,z));
for(const x of [-5.7,7.2])for(const z of [-13.8,-6.2])framePoints.push(new THREE.Vector3(x,11.5,z));
for(const p of framePoints)p.applyMatrix4(framingCamera.matrixWorldInverse);
const frameBounds=new THREE.Box3().setFromPoints(framePoints);
function resize() {
  const w=innerWidth,h=innerHeight;
  const topMargin=28,bottomMargin=h<500?116:140;
  const spanX=frameBounds.max.x-frameBounds.min.x,spanY=frameBounds.max.y-frameBounds.min.y;
  const unitsPerPixel=Math.max(spanX/Math.max(240,w-54),spanY/Math.max(180,h-topMargin-bottomMargin));
  const viewHeight=unitsPerPixel*h,viewWidth=unitsPerPixel*w;
  const cx=(frameBounds.min.x+frameBounds.max.x)/2;
  const extra=Math.max(0,(h-topMargin-bottomMargin)*unitsPerPixel-spanY)/2;
  camera.left=cx-viewWidth/2;camera.right=cx+viewWidth/2;camera.top=frameBounds.max.y+topMargin*unitsPerPixel+extra;camera.bottom=camera.top-viewHeight;
  camera.near=0.1;camera.far=180;camera.updateProjectionMatrix();renderer.setSize(w,h);dayCycle.resize(w,h);
}
window.addEventListener('resize',resize);resize();
canvas.addEventListener('keydown',(event)=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','=','0'].includes(event.key))return;
  event.preventDefault();
  if(event.key==='0') {camera.position.copy(homePosition);camera.zoom=1;controls.target.copy(homeTarget);}
  else if(['+','=','-'].includes(event.key)) camera.zoom=THREE.MathUtils.clamp(camera.zoom*(event.key==='-'?0.9:1.1),controls.minZoom,controls.maxZoom);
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
function animate() {
  const dt=Math.min(clock.getDelta(),0.05);if(!reducedMotion.matches)elapsed+=dt;
  const t=elapsed;
  for(let i=0;i<petals.length;i++) {
    const p=petals[i];const yy=0.3+((p.y-t*p.speed-0.3)%11.5+11.5)%11.5;
    instanceDummy.position.set(p.x+Math.sin(t*0.35+p.phase)*0.38,yy,p.z+Math.sin(t*0.25+p.phase)*0.3);
    instanceDummy.rotation.set(t*0.7+p.phase,t*0.35+p.phase,p.phase);instanceDummy.scale.setScalar(p.s);instanceDummy.updateMatrix();falling.setMatrixAt(i,instanceDummy.matrix);
  }
  falling.instanceMatrix.needsUpdate=true;
  for(const {g,phase,side} of koi) {const a=t*0.17+phase;g.position.set((side>0?4.8:0.5)+Math.cos(a)*0.83,0.083,(side>0?-0.15:7.6)+Math.sin(a)*1.25);g.rotation.y=-a;}
  ripples.forEach((r,i)=>{r.scale.setScalar(1+Math.sin(t*0.7+i)*0.13);r.material.opacity=0.24+Math.sin(t*0.7+i)*0.09;});
  motes.children.forEach(m=>{m.position.y=m.userData.y+Math.sin(t*0.7+m.userData.phase)*0.12;});
  dayCycle.update(dt,reducedMotion.matches);controls.update();dayCycle.render();
}
renderer.setAnimationLoop(animate);
document.addEventListener('visibilitychange',()=>{renderer.setAnimationLoop(document.hidden?null:animate);clock.getDelta();});
// Read-only diagnostic hook for verifying that the actual 3D scene is healthy.
window.__narukami={get objects(){return world.children.length;},get glowPatchCount(){return glowPatches.length;},get meadow(){return {patches:meadowPatches.length,ordinaryPlants:ordinaryPlantCount,luminousPlants:luminousPlantCount};},get drawCalls(){return renderer.info.render.calls;},get triangles(){return renderer.info.render.triangles;},get time(){return dayCycle.snapshot;},get camera(){return {position:camera.position.toArray(),target:controls.target.toArray(),zoom:camera.zoom};}};
