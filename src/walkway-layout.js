// One route terminates on the stone approach and the water hall's rear doorway.
export const waterHallPose={x:4.35,z:1.5,angle:-0.22};
export function hallPoint(x,z) {
  const {x:cx,z:cz,angle}=waterHallPose;
  return [cx+Math.cos(angle)*x+Math.sin(angle)*z,cz-Math.sin(angle)*x+Math.cos(angle)*z];
}
export const walkwayRoute=[[0.67,-6.61],[3.45,-5.8],hallPoint(0,-5.95),hallPoint(0,-1.625)];
export const pavilionCenter=hallPoint(0,-4.40);
export const walkwayWidth=1.28;
export const walkwayTop=1.28;

// Shared miter sections make adjacent segments meet at exactly the same seam.
export function walkwaySections(points,width) {
  const directions=points.slice(1).map((p,i)=>{
    const dx=p[0]-points[i][0],dz=p[1]-points[i][1],d=Math.hypot(dx,dz);return [dx/d,dz/d];
  });
  return points.map((p,i)=>{
    const a=directions[Math.max(0,i-1)],b=directions[Math.min(i,directions.length-1)];
    const na=[a[1],-a[0]],nb=[b[1],-b[0]],sum=[na[0]+nb[0],na[1]+nb[1]],d=Math.hypot(...sum);
    const m=[sum[0]/d,sum[1]/d],extent=width/2/(m[0]*nb[0]+m[1]*nb[1]);
    return {center:p,left:[p[0]-m[0]*extent,p[1]-m[1]*extent],right:[p[0]+m[0]*extent,p[1]+m[1]*extent]};
  });
}
