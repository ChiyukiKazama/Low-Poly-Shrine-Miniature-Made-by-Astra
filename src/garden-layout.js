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
  // Level the foundations and the approach to the steps.
  for(const [cx,cz,hx,hz,y] of [
    [-2.6,-4.45,2.15,1.45,1.13],[-5.02,-0.95,0.74,1.96,1.13],[-4.8,-9,1.08,0.75,1.13],
    [-4.16,2.08,0.80,0.65,1.08],[-2.02,2.37,1.05,0.87,1.075],
    [-0.12,-3.92,0.44,1.44,1.1],
  ]) {
    const d=Math.hypot(Math.max(0,Math.abs(x-cx)-hx),Math.max(0,Math.abs(z-cz)-hz));
    const weight=1-smooth(0,0.8,d);
    height=height*(1-weight)+y*weight;
  }
  // Keep the soil just under the stone risers and round it off toward the bank.
  const apron=1-smooth(0.92,1.77,Math.abs(x+2.07-(z-3.3)*0.16));
  const bank=0.065+1.01*(1-smooth(3.03,4.91,z));
  height+=apron*smooth(2.52,3.13,z)*(bank-height);
  const landing=1-smooth(0.44,1.08,Math.abs(z+6.61));
  height+=landing*(1-smooth(0.48,1.34,Math.abs(x-0.68)))*(1.235-height);
  // Work in the rotated stair frame. Across each riser the ground stays
  // level, irrespective of the angle between the stairs and the shore.
  const along=(x-0.87)*0.362-(z+7.118)*0.932;
  const across=(x-0.87)*0.932+(z+7.118)*0.362;
  const trail=(1-smooth(0.63,1.48,Math.abs(across)))*smooth(-0.6,-0.1,along)*(1-smooth(1.42,2.08,along));
  height+=trail*(1.235+0.555*smooth(-0.09,1.2,along)-height);
  return height;
}
