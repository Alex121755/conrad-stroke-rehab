// Optional design study. All dimensions here are drawing units for visualization.
// The underlying four reference meshes are read-only. Each addition is its own node.
function buildConcept(study) {
  const PI=Math.PI, TAU=2*PI, {sin,cos}=Math;
  const add=(a,b)=>a.map((v,i)=>v+b[i]), mul=(a,k)=>a.map(v=>v*k);
  const sub=(a,b)=>add(a,mul(b,-1));
  const unit=a=>mul(a,1/(Math.hypot(...a)||1));
  const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
  const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
  const X=[1,0,0], Y=[0,1,0], Z=[0,0,1];
  const ice=[.89,.94,.99,6], pearl=[.96,.98,1,6], metal=[.52,.65,.78,7],
    seal=[.06,.102,.17,7], blue=[.075,.30,.86,7], cyan=[.05,.69,.90,5], signal=[.03,.26,.96,5];
  const result=[];
  let group;
  function begin(name, parent, lift) {
    const label=parent===undefined?'Schematic | ':'Proposed | ';
    group={name:label+name, parent,lift,vertices:[],indices:[]};
    result.push(group);
  }
  function frame(origin,along=X,out=Z) {
    const x=unit(along),y=unit(cross(out,x)),z=cross(x,y);
    const vec=(a,b,c)=>add(add(mul(x,a),mul(y,b)),mul(z,c));
    return {x,y,z,vec,at:(a,b,c)=>add(origin,vec(a,b,c))};
  }

  // Parametric surfaces with stable winding, including the rounded end sections.
  function skin(m,n,mat,point,normal) {
    const {vertices:v,indices}=group, start=v.length/10;
    const p=i=>v.slice(10*i,10*i+3);
    function face(a,b,c) {
      const N=cross(sub(p(b),p(a)),sub(p(c),p(a)));
      if(Math.hypot(...N)<1e-9)return;
      if(dot(N,v.slice(a*10+3,a*10+6))<0)indices.push(a,c,b);
      else indices.push(a,b,c);
    }
    for(let i=0;i<=m;i++) for(let j=0;j<=n;j++){
      const u=i/m,w=j/n;
      v.push(...point(u,w),...unit(normal(u,w)),...mat);
      if(i&&j){
        const a=start+i*(n+1)+j;
        face(a-n-2,a-1,a);face(a-n-2,a,a-n-1);
      }
    }
  }
  // A rounded rectangle extruded along the local normal with a rolled perimeter.
  function shell(f,center,w,h,d,r,b,mat) {
    const origin=f.at(...center);
    const pt=(u,v,t)=>add(origin,f.vec(u,v,t));
    for(let i=0;i<4;i++){
      const a=i*PI/2, sx=i===0||i===3?1:-1,sy=i<2?1:-1;
      const x=sx*(w/2-r),y=sy*(h/2-r);
      const angle=t=>a+PI*t/2;
      const paths=[
        {xy:(t,k)=>[x+(r-k)*cos(angle(t)),y+(r-k)*sin(angle(t))],ang:angle},
        {xy:(t,k)=>[x*(i%2?1:1-2*t)+(r-k)*cos(a+PI/2),y*(i%2?1-2*t:1)+(r-k)*sin(a+PI/2)],ang:()=>a+PI/2}
      ];
      paths.forEach(({xy,ang},side)=>{
        const m=side?1:14;
        skin(m,1,mat,(t,v)=>pt(...xy(t,0),(v-.5)*(d-2*b)),t=>f.vec(cos(ang(t)),sin(ang(t)),0));
        for(const s of [-1,1]){
          skin(m,5,mat,(t,v)=>pt(...xy(t,b*(1-cos(v*PI/2))),s*(d/2-b+b*sin(v*PI/2))),
            (t,v)=>f.vec(cos(ang(t))*cos(v*PI/2),sin(ang(t))*cos(v*PI/2),s*sin(v*PI/2)));
          skin(m,1,mat,(t,v)=>pt(...mul(xy(t,b),v),s*d/2),()=>mul(f.z,s));
        }
      });
    }
  }
  // Surface of revolution, using axial position and radius for each ring.
  function turn(center,axis,profile,mat,start=0,sweep=TAU) {
    const radialAxis=unit(cross(Math.abs(unit(axis)[1])>.95?X:Y,axis));
    const f=frame(center,radialAxis,axis);
    const radial=u=>f.vec(cos(start+u*sweep),sin(start+u*sweep),0);
    const count=Math.max(6,Math.ceil(64*sweep/TAU));
    for(let i=1;i<profile.length;i++){
      const [a,r]=profile[i-1],[b,s]=profile[i];
      skin(count,1,mat,(u,v)=>add(add(center,mul(f.z,v?b:a)),mul(radial(u),v?s:r)),
        u=>add(mul(radial(u),b-a),mul(f.z,r-s)));
    }
  }
  function collar(center,axis,r,bore,length,mat) {
    const h=length/2, bevel=Math.min(.12,length/4,(r-bore)/3);
    turn(center,axis,[[-h,bore],[-h,r-bevel],[bevel-h,r],[h-bevel,r],[h,r-bevel],[h,bore],[-h,bore]],mat);
  }

  // Tilt the existing open harness toward the viewer. This is a schematic layout.
  begin('EEG harness position for display only');
  const original=study[3];
  const tilt=.46;
  const rotate=([x,y,z])=>[x,y*cos(tilt)-z*sin(tilt),z*cos(tilt)+y*sin(tilt)];
  const place=p=>add([15.6,60,0],rotate(sub(p,[23,63,-16])));
  for(let i=0;i<original.vertices.length;i+=10){
    const v=original.vertices;
    group.vertices.push(...place(v.slice(i,i+3)),...rotate(v.slice(i+3,i+6)),...v.slice(i+6,i+10));
  }
  group.indices=original.indices.slice();

  // A dashed arrow, not a physical lead, socket, electrode or radio specification.
  begin('EEG to hardware | symbolic signal direction only');
  const edgeHeight=57+11.8*Math.sqrt(1-(10.6/11.2)**2-(2/10.4)**2);
  const from=place([12.4,edgeHeight,-14]),to=[-12.1,61,-18.2];
  group.endpoints=[from,to];
  const path=t=>add(add(mul(from,1-t),mul(to,t)),[0,5.8*sin(PI*t),0]);
  for(let i=0;i<7;i++){
    const a=path(i*.12),b=path(i*.12+.076);
    const span=Math.hypot(...sub(b,a));
    turn(a,sub(b,a),[[0,0],[.09,.33],[span-.09,.33],[span,0]],signal);
  }
  const tail=path(.83);
  turn(tail,sub(to,tail),[[0,0],[0,1.28],[.14,1.31],[Math.hypot(...sub(to,tail)),0]],signal);

  // Split rear shroud with a narrow reveal, raised bezel and recessed vent accents.
  begin('Rear housing cover and trim',0,[-17,0,9]);
  const front=[-sin(2.08),0,-cos(2.08)];
  const caseFrame=frame([-18.96,58.43,-18.13],[-cos(2.08),0,sin(2.08)],front);
  shell(caseFrame,[0,0,0],14.85,14.95,8.16,4.8,.92,seal);
  shell(caseFrame,[0,0,-2.13],15.1,15.16,4.34,4.95,.85,ice);
  shell(caseFrame,[0,0,.35],14.98,15.08,.54,4.9,.15,blue);
  shell(caseFrame,[0,0,2.61],15.24,15.32,3.86,4.98,.85,pearl);
  // A low-profile crown guard over the short wire fragments in the side view.
  shell(caseFrame,[0,7.12,.03],10.5,2.85,4.65,1.39,.56,seal);
  shell(caseFrame,[0,7.50,.03],10.03,3.48,4.31,1.72,.91,ice);
  shell(caseFrame,[0,8.25,.22],8.46,2.12,.5,1.04,.19,blue);
  const hub=caseFrame.at(0,0,4.55);
  turn(hub,front,[[-.12,0],[-.12,5.74],[.14,5.66],[.22,5.33],[.22,0]],metal);
  turn(hub,front,[[.2,0],[.2,5.22],[.39,5.08],[.4,0]],seal);
  turn(hub,front,[[.37,4.8],[.46,4.79],[.46,4.38],[.37,4.38]],blue);
  turn(hub,front,[[.45,4.77],[.49,4.77],[.49,4.4],[.45,4.4]],cyan,-.28,2.8);
  turn(hub,front,[[.35,0],[.35,3.94],[.53,3.8],[.57,0]],ice);
  for(let i=-2;i<=2;i++){
    shell(caseFrame,[i*.79,0,5.17],.34,3.45-.81*Math.abs(i),.15,.16,.05,blue);
  }
  const side=frame(caseFrame.at(7.62,0,2.48),caseFrame.z,caseFrame.x);
  for(let i=-2;i<=2;i++)shell(side,[0,i*.89,0],1.95,.34,.11,.16,.045,seal);

  // A longitudinal guide and bands follow the visible upright. No cable is inferred.
  begin('Upright cable guide and bands',1,[7,0,4]);
  const mast=frame([-20,35,-20],Y);
  shell(mast,[0,.87,0],25.75,1.56,2.18,.68,.33,ice);
  shell(mast,[0,.89,1.08],24.9,.56,.14,.26,.055,blue);
  for(const y of [23.5,46.5]){
    collar([-20.42,y,-20],Y,1.78,1.19,1.8,seal);
    collar([-20.42,y,-20],Y,1.87,1.75,.68,blue);
  }

  begin('Diagonal support trim collars',2,[-5,3,4]);
  const a=[-18.3,53.7,-16.3],b=[-6.9,31.8,2.85],axis=sub(b,a);
  for(const t of [.135,.814]){
    const p=add(a,mul(axis,t));
    collar(p,axis,1.02,.66,2.1,ice);
    collar(p,axis,1.08,1.01,.55,blue);
  }

  begin('Elbow face guard',4,[7,3,6]);
  const elbow=frame([-2.4,20.45,5.7],[2.6,-10.1,2.9]);
  shell(elbow,[0,0,1.86],10.15,4.66,.83,2.23,.28,blue);
  shell(elbow,[-.08,0,2.43],9.92,4.42,.92,2.14,.35,ice);
  const inset=elbow.at(2.6,0,2.88);
  turn(inset,elbow.z,[[-.06,0],[-.06,1.3],[.11,1.23],[.11,0]],seal);
  turn(inset,elbow.z,[[.11,.84],[.14,.84],[.14,.46],[.11,.46]],cyan);
  for(let i=0;i<3;i++)shell(elbow,[-2.96+i*.82,0,2.9],.29,2.2,.095,.14,.04,metal);

  begin('Rail cover and end bumper',6,[-2,-5,6]);
  const rail=frame([8.6,12.9,11.2],[.83,-.39,.63]);
  shell(rail,[9.7,-.3,1.98],17.93,3.84,1.3,1.35,.46,seal);
  shell(rail,[9.7,-.3,2.59],17.66,3.74,1.13,1.31,.41,pearl);
  shell(rail,[10.7,-.43,3.16],12.98,.46,.10,.21,.039,blue);
  for(let i=0;i<3;i++)shell(rail,[2.13+i*.60,-.43,3.16],.26,1.45,.12,.12,.048,metal);
  shell(rail,[18.83,-.12,-.37],1.76,4.17,6.68,.86,.57,seal);
  shell(rail,[18.86,-.12,-.37],.51,4.29,6.81,.25,.17,blue);
  return result;
}
