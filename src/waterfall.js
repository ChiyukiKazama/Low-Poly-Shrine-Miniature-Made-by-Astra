import * as THREE from 'three';
import { courtPoint,eastWater,randomStream } from './estate-layout.js';

// The spring is built in upper-garden units. Reuse its lip coordinates
// for both the surrounding foam and the small volume of drifting spray.
export const springLedges=[
  [4.56,1.33,-7.85,0.33],[4.59,1.31,-7.58,0.37],[4.62,1.24,-7.43,0.39],
  [4.70,0.72,-7.25,0.32],[4.85,0.695,-7.04,0.49],[4.92,0.63,-6.85,0.54],
  [5.02,0.098,-6.60,0.43],[5.11,0.093,-6.43,0.65],
];
export const springMouth=courtPoint(...springLedges[6]);

// x, elevation, z, half width. The flat run on the shelf feeds both
// branches. A projecting rock interrupts the narrower one halfway down.
const feeder=[
  [7.78,eastWater-0.014,3.38,1.08],[8.31,eastWater+0.012,3.37,1.03],
  [9.13,8.37,3.41,1.27],[9.67,8.27,3.38,1.29],[10.18,7.99,3.44,1.32],
  [10.66,7.32,3.52,1.25],[11.02,6.31,3.64,1.11],
  [11.27,5.12,3.68,1.05],[11.42,4.51,3.72,1.26],
];
const shelf=[
  [10.87,4.64,3.61,1.51],[11.66,4.66,3.68,1.68],[12.16,4.55,3.67,1.65],
  [12.51,4.41,3.6,1.59],
];
const mainDrop=[
  [11.65,4.62,3.05,0.86],[12.16,4.57,3.04,0.98],[12.64,4.42,2.99,1.02],
  [13.11,4.12,3.01,1.04],[13.46,3.51,3.04,1.01],[13.81,2.46,3.12,0.92],
  [14.11,1.12,3.18,0.84],[14.25,0.39,3.21,1.03],[14.33,-0.1,3.25,1.22],
];
const sideDrop=[
  [11.69,4.62,4.76,0.44],[12.1,4.56,4.75,0.62],[12.47,4.36,4.77,0.59],
  [12.79,3.94,4.82,0.54],[13.17,2.89,4.89,0.45],[13.32,2.36,4.92,0.51],
  [13.79,2.21,5.02,0.63],[14.17,1.93,5.09,0.61],[14.45,1.42,5.14,0.47],
  [14.66,0.53,5.23,0.43],[14.77,-0.08,5.29,0.61],
];
export const impacts=[
  {x:11.46,y:4.65,z:3.69,r:1.21},
  {x:14.32,y:0.02,z:3.24,r:1.21},
  {x:13.48,y:2.34,z:4.96,r:0.51},
  {x:14.73,y:0.02,z:5.27,r:0.63},
];

// Non-indexed, constant-colour triangles. Each longitudinal fold has
// its own offset and crest. No repeated texture or interpolated normals.
export function cascadeGeometry(){
  const rng=randomStream(819),position=[],color=[],uv=[];
  const palette=['#23637b','#387f90','#439da8','#63bfc1','#98dcd3','#dbf8ec'].map(c=>new THREE.Color(c));
  const water=(course,columns,shades,phase,spring=false)=>{
    let travel=0;
    const rows=course.map(([x,y,z,w],i)=>{
      const prev=course[Math.max(i-1,0)];
      const drop=Math.max(0,course[0][1]-y);
      const speed=Math.sqrt(2.3**2+2*9.81*drop);
      travel+=Math.hypot(x-prev[0],y-prev[1],z-prev[2])/speed;
      const after=course[Math.min(i+1,course.length-1)];
      const bend=Math.atan2(prev[1]-after[1],after[0]-prev[0]);
      const fall=Math.sin(bend);
      return columns.map(([u,ridge])=>{
        const edge=Math.abs(u)===1;
        const depth=(ridge+rng(-0.026,0.026))*w*(0.18+0.82*fall);
        const stagger=i>0&&i<course.length-1?rng(-0.135,0.135)*fall*(spring?0.16:1):0;
        const across=(u+rng(-0.042,0.042)*(edge?1:0.5))*w;
        const p=[x+fall*depth+(spring?0.03:0.095)*u,y+Math.cos(bend)*depth+stagger,z+across];
        return {p,v:travel-stagger/speed+phase,fall};
      });
    });
    function triangle(a,b,c,level,band,flip){
      const tint=palette[THREE.MathUtils.clamp(level,0,5)];
      for(const [n,offset] of [[a,0],[b,1],[c,flip?1:0]]){
        if(spring)position.push(...courtPoint(-n.p[2],n.p[1],n.p[0]).toArray());
        else position.push(...n.p);
        color.push(tint.r,tint.g,tint.b);
        uv.push(band+offset,n.v);
      }
    }
    for(let i=1;i<rows.length;i++){
      const row=rows[i],prev=rows[i-1];
      for(let j=0;j<columns.length-1;j++){
        const a=prev[j],b=prev[j+1],c=row[j],d=row[j+1];
        const tint=shades[j]+(a.fall>0.33&&a.fall<0.88?1:0)-(a.fall<0.22?1:0);
        const band=j+phase;
        triangle(a,b,c,tint+(rng()<0.28?1:0),band,false);
        triangle(c,b,d,tint-(rng()<0.41?1:0),band,true);
      }
      // Dark side facets give each lip thickness in profile.
      for(const j of [0,columns.length-1]){
        const a=prev[j],b=row[j];
        const thickness=spring?0.05:0.23;
        const back=({p:[x,y,z],v,fall})=>({p:[x-thickness*fall,y-thickness*(1-fall),z],v});
        triangle(a,b,back(a),1,-2,false);
        triangle(back(a),b,back(b),0,-2,true);
      }
    }
  };
  water(feeder,[[-1,-0.025],[-0.84,0.103],[-0.43,-0.037],[-0.09,0.081],[0.12,0.03],[0.58,0.125],[0.82,-0.03],[1,0.028]],
    [3,2,1,3,2,3,4],0);
  water(shelf,[[-1,0],[-0.56,0.024],[-0.11,0.008],[0.53,0.03],[1,0]],[2,3,2,3],9);
  water(mainDrop,[[-1,-0.084],[-0.72,0.097],[-0.54,0.051],[-0.16,-0.063],[0.35,0.07],[0.69,-0.015],[0.85,0.146],[1,0.047]],
    [2,4,3,2,1,3,2],14);
  water(sideDrop,[[-1,-0.05],[-0.66,0.098],[-0.32,-0.042],[0.25,0.143],[0.74,0.023],[1,0.09]],[4,2,3,2,4],22);
  // Rotate the spring so it runs down the same local +x axis as the falls.
  water(springLedges.map(([x,y,z,w])=>[z,y,-x,w/2]),
    [[-1,0],[-0.58,0.12],[0.04,-0.04],[0.69,0.06],[1,-0.02]],[3,2,1,3],29,true);
  const geometry=new THREE.BufferGeometry();
  for(const [name,data,size] of [['position',position,3],['color',color,3],['uv',uv,2]])
    geometry.setAttribute(name,new THREE.Float32BufferAttribute(data,size));
  geometry.computeVertexNormals();
  return geometry;
}

// One octahedron per drop. Flight time comes from the height of the arc,
// so the little side cascade throws a shorter, quicker spray.
function spray(estate,mat,time){
  const geometry=new THREE.OctahedronGeometry(1,0),flight=[];
  const launches=[],rng=randomStream(1830);
  for(const {x,y,z,r} of impacts){
    for(let i=0;i<Math.round(r*26);i++){
      const x0=x+rng(0.01,0.28)*r,z0=z+rng(-0.96,0.96)*r;
      const size=rng(0.014,0.045)*Math.sqrt(r);
      launches.push(new THREE.Matrix4().makeScale(size,size*1.48,size).setPosition(x0,y+0.1,z0));
      const duration=Math.sqrt(8*r*rng(0.24,0.94)/9.81);
      flight.push(rng(0.22,1.14)*r,rng(-0.72,0.72)*r,duration,rng());
    }
  }
  geometry.setAttribute('flight',new THREE.InstancedBufferAttribute(new Float32Array(flight),4));
  const material=mat('#ddfffb',{emissive:'#6196aa',emissiveIntensity:0.33});
  material.onBeforeCompile=shader=>{
    shader.uniforms.sprayTime=time;
    shader.vertexShader='attribute vec4 flight;uniform float sprayTime;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',`
        float u=fract(sprayTime/flight.z+flight.w);
        float arc=u*(1.0-u);
        transformed*=smoothstep(0.0,0.12,arc);
        vec4 drop=instanceMatrix*vec4(transformed,1.);
        drop.xyz+=vec3(u*flight.x,4.905*flight.z*flight.z*arc,u*flight.y);
        vec4 mvPosition=modelViewMatrix*drop;
        gl_Position=projectionMatrix*mvPosition;
      `);
  };
  const drops=new THREE.InstancedMesh(geometry,material,launches.length);
  launches.forEach((m,i)=>drops.setMatrixAt(i,m));
  drops.computeBoundingSphere();
  drops.boundingSphere.radius+=2.2;
  drops.layers.set(1);
  estate.add(drops);
}

export function waterfall({estate,mesh,mat,M},pond) {
  const rng=randomStream(73519);
  const cascade=mat('#ffffff',{vertexColors:true,side:THREE.DoubleSide});
  cascade.onBeforeCompile=shader=>{
    shader.uniforms.flowTime=pond.time;
    shader.uniforms.dusk=pond.night;
    shader.vertexShader='varying vec2 flow;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nflow=uv;');
    shader.fragmentShader='varying vec2 flow; uniform float flowTime, dusk;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        // Short, tapered travelling reflections follow the flight time of
        // each fold, accelerating after the crest. Keep the planes legible.
        float band=floor(flow.x);
        float seed=fract(0.673*band+0.23*band*band);
        float t=fract((flow.y-flowTime*0.83)*(1.33+0.73*seed)+seed*9.0);
        float width=max(0.0,1.0-abs(t-0.62)*6.73);
        float crossSection=abs(fract(flow.x)-0.23-0.52*seed-0.14*(t-0.6));
        float stripe=step(crossSection,width*(0.083+0.15*seed))*step(0.0,band);
        vec3 white=mix(vec3(1.15,1.47,1.35),vec3(0.14,0.37,0.56),dusk);
        outgoingLight+=diffuseColor.rgb*mix(vec3(0.04,0.16,0.13),vec3(0.012,0.086,0.18),dusk);
        outgoingLight=mix(outgoingLight,white,0.71*stripe);
        #include <opaque_fragment>
      `);
  };
  mesh(cascadeGeometry(),cascade,estate).castShadow=false;
  spray(estate,mat,pond.time);

  // A broken lip of slate supports the pool, with a separate, lower
  // step under the side channel. Broad caps catch the afternoon light.
  const slate=['#485267','#575369','#655f73','#707181','#62677a'].map(c=>mat(c));
  function ledge(x,y,z,rx,height,rz,index,moss=false){
    const positions=[],rings=[[],[],[]],n=7;
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n+rng(-0.16,0.16),r=rng(0.89,1.11);
      const dx=Math.cos(a)*r*rx,dz=Math.sin(a)*r*rz;
      rings[0].push([x+0.83*dx,y-height,z+0.84*dz]);
      rings[1].push([x+dx,y-height*rng(0.12,0.29),z+dz]);
      rings[2].push([x+0.72*dx,y+rng(-0.065,0.04)*Math.min(height,1),z+0.74*dz]);
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      positions.push(...rings[2][j],...rings[2][i],x,y+0.03,z);
      positions.push(...rings[0][i],...rings[0][j],x,y-height,z);
      for(let k=0;k<2;k++){
        const lo=rings[k],hi=rings[k+1];
        positions.push(...lo[i],...hi[i],...lo[j],...hi[i],...hi[j],...lo[j]);
      }
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.computeVertexNormals();mesh(geometry,slate[index],estate);
    if(moss){
      const cap=mesh(new THREE.IcosahedronGeometry(1,0),M.moss,estate);
      cap.position.set(x,y,z);
      cap.scale.set(0.85*rx,Math.min(0.26,height*0.22),0.79*rz);
      cap.rotation.y=rng(0,3);
    }
  }
  for(const rock of [
    [9.51,7.89,3.41,0.71,3.94,1.86,1],[10.15,6.83,3.68,0.86,4.34,1.73,0],
    [10.65,5.61,3.39,0.56,2.89,1.62,2],[11.18,4.37,3.66,1.53,5.16,2.12,0],
    [11.87,4.46,3.47,1.08,2.19,1.94,2],[12.03,3.57,3.36,1.16,4.75,1.8,1],
    [12.71,3.96,3.34,0.56,1.13,1.28,0],[12.81,2.95,3.49,0.66,3.54,1.42,0],
    [12.5,4.64,4.18,0.44,0.79,0.38,3,true],[13.14,2.11,4.87,0.93,2.92,0.99,2],
    [13.27,2.19,4.36,0.64,1.89,0.38,0],[13.8,0.64,2.05,0.58,1.39,0.73,0,true],
    [14.01,0.41,5.86,0.95,1.51,0.43,2,true],[14.52,0.24,6.3,0.48,0.83,0.61,3],
    [13.29,1.12,4.11,0.73,1.89,0.95,4],[13.27,2.38,5.54,0.61,2.71,0.51,1,true],
    [11.04,4.87,1.47,0.9,4.11,0.85,3,true],[11.41,4.7,5.97,0.95,3.53,0.83,2,true],
    [12.38,3.93,1.42,0.94,3.21,0.86,1,true],[12.88,2.79,1.31,0.95,3.19,0.87,4,true],
    [13.14,1.37,5.65,1.05,2.09,0.88,3,true],[13.47,1.18,1.62,0.87,1.62,0.79,2,true],
    [11.54,5.96,-0.34,1.27,6.75,1.46,4,true],[12.81,3.62,-0.29,1.24,4.11,1.23,2,true],
    [14.33,1.78,-0.1,1.28,2.41,1.38,3,true],[15.06,0.67,0.45,1.05,1.61,0.88,4,true],
    [11.22,3.76,7.01,0.88,4.24,0.87,2,true],[11.71,1.34,7.17,1.09,1.93,0.95,4,true],
  ])ledge(...rock);
  // Faceted foam, quiet pools of aerated water, and broken ripples.
  const foam=[mat('#8bc6c2'),mat('#c1e4db'),mat('#f1f9e8')];
  const fleck=new THREE.IcosahedronGeometry(1,0);
  const piece=(geometry,material,x,y,z)=>{
    const m=mesh(geometry,material,estate);
    m.castShadow=false;m.position.set(x,y,z);
    return m;
  };
  for(const {x,y,z,r} of impacts){
    for(let i=0;i<18;i++){
      const t=(i+0.45)/9-1,h=rng(0.095,0.284)*Math.sqrt(r);
      const lump=piece(fleck,foam[i%3?1:2],x+rng(-0.05,0.4)*r,y+0.33*h,z+t*r);
      lump.scale.set(h*1.41,h*0.83,h*1.33);
      lump.rotation.set(rng(-0.41,0.33),i*2.4,0.12);
    }
    if(y>1)continue;
    for(let i=0;i<3;i++){
      const pool=piece(new THREE.CircleGeometry(1,12),foam[i],x,0.012+i*0.005,z);
      pool.rotation.x=-Math.PI/2;
      pool.scale.set(r*(0.94-i*0.23),r*(1.21-i*0.12),1);
    }
    for(let i=0;i<6;i++){
      const radius=1.07+0.194*i,start=rng(-1.3,0.61);
      const arc=new THREE.RingGeometry(radius-rng(0.023,0.048),radius,6,1,start,rng(0.34,0.97));
      const ring=piece(arc,foam[i%2],x,0.033,z);
      ring.rotation.x=-Math.PI/2;ring.scale.set(0.97*r,0.91*r,1);
    }
  }
}
