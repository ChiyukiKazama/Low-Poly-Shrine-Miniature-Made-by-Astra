// World-space x/z outlines: the display plinth stays rectangular, the landscape does not.
export const terraceOutline = [[-6.55,-11.9],[-2.6,-12.1],[0.8,-11.8],[5.7,-11.9],[6.3,-10],[5.1,-7.2],[3.9,-6.2],[2,-6.5],[0.8,-4.6],[1.2,-2.4],[0.25,-0.6],[0.9,1.2],[-0.2,2.8],[-1.2,3.6],[-3,3.65],[-4.2,2.7],[-5.9,3.3],[-6.6,0.5]];
export function contains(outline,x,z) {
  let inside=false;
  for(let i=0,j=outline.length-1;i<outline.length;j=i++) {
    const [ax,az]=outline[i], [bx,bz]=outline[j];
    if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside;
  }
  return inside;
}
function smooth(a,b,x){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}
export function shoreDistance(x,z) {
  let distance=Infinity;
  for(let i=0;i<terraceOutline.length;i++) {
    const [ax,az]=terraceOutline[i],[bx,bz]=terraceOutline[(i+1)%terraceOutline.length];
    const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
    distance=Math.min(distance,Math.hypot(x-ax-dx*t,z-az-dz*t));
  }
  return distance*(contains(terraceOutline,x,z)?1:-1);
}
export function gardenHeight(x,z) {
  // A single continuous field: broad grassy banks and a rounded rear knoll.
  const shore=smooth(-0.18,1.45,shoreDistance(x,z));
  const hill=0.87*Math.exp(-1.5*(((x-2)/3.5)**2+((z+9.7)/3.9)**2));
  const undulation=0.055*Math.sin(x*1.2+z*0.46)*Math.sin(z*0.8);
  let height=0.065+shore*(1.065+hill+undulation);
  // Only the building footprints are level; their shoulders blend into the slope.
  for(const [cx,cz,hx,hz,y] of [[-2.6,-4.45,2.15,1.45,1.13],[-5.02,-0.95,0.74,1.96,1.13],[-4.8,-9,1.08,0.75,1.13]]) {
    const d=Math.hypot(Math.max(0,Math.abs(x-cx)-hx),Math.max(0,Math.abs(z-cz)-hz));
    const weight=1-smooth(0,0.8,d);
    height=height*(1-weight)+y*weight;
  }
  return height;
}
