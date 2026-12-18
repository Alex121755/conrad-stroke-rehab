// A visual study in relative units. Axes: screen right, up, toward the frontal camera.
// No inferred internals, attachment under the sleeve, or hidden drive mechanism.
function buildStudy() {
  const pi=Math.PI, tau=2*pi, {sin,cos}=Math;
  const add=(a,b)=>a.map((x,i)=>x+b[i]), mul=(a,s)=>a.map(x=>x*s);
  const sub=(a,b)=>add(a,mul(b,-1)), unit=a=>mul(a,1/(Math.hypot(...a)||1));
  const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
  const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
  const parts=[];
  let part;
  function group(name){part={name,vertices:[],indices:[]};parts.push(part)}
  // Materials are sRGB and a surface code for the studio shader.
  const steel=[.71,.76,.81,1], dark=[.133,.149,.176,0], edge=[.21,.235,.27,0],
    black=[.076,.083,.102,0], mesh=[.43,.52,.63,2], strap=[.095,.102,.122,3],
    liner=[.91,.895,.85,3], carbon=[.185,.2,.225,4], ivory=[.94,.938,.902,0], graphite=[.17,.185,.21,3];
  function surface(m,n,mat,point,normal,sign=1) {
    const start=part.vertices.length/10;
    for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
      let u=i/m,v=j/n;
      const p=point(u,v);
      let N=normal?normal(u,v):unit(cross(sub(point(u+.0001,v),point(u-.0001,v)),sub(point(u,v+.0001),point(u,v-.0001))));
      if(Math.hypot(...N)<.01){
        // At the center of a radial fan use the limiting surface normal.
        const t=v? v-.0002 : .0002;
        N=unit(cross(sub(point(u+.0001,t),point(u-.0001,t)),sub(point(u,t+.0001),point(u,t-.0001))));
      }
      part.vertices.push(...p,...mul(N,sign),...mat);
      if(i&&j){
        let a=start+i*(n+1)+j;
        triangle(a-n-2,a-1,a);
        triangle(a-n-2,a,a-n-1);
      }
    }
  }
  // Reflections and inward-facing linings need consistent glTF winding.
  function triangle(a,b,c){
    const v=part.vertices;
    const pos=i=>v.slice(i*10,i*10+3);
    const N=cross(sub(pos(b),pos(a)),sub(pos(c),pos(a)));
    if(Math.hypot(...N)<1e-10)return;
    const dot=N.reduce((s,x,i)=>s+x*v[a*10+3+i],0);
    if(dot<0)part.indices.push(a,c,b);
    else part.indices.push(a,b,c);
  }
  // Swept round stock and hollow tubes, including end faces.
  function rod(a,b,r,mat,bore=0,n=32){
    const w=unit(sub(b,a)), e=unit(cross(w,Math.abs(w[1])<.9?Y:X)), f=cross(w,e);
    const dir=u=>add(mul(e,cos(tau*u)),mul(f,sin(tau*u)));
    for(const k of bore?[r,bore]:[r])
      surface(n,1,mat,(u,v)=>add(v?b:a,mul(dir(u),k)),u=>mul(dir(u),k===r?1:-1));
    for(const p of [a,b])surface(n,1,mat,(u,v)=>add(p,mul(dir(u),v?r:bore)),()=>mul(w,p===a?-1:1));
  }
  function curve(pts,r,mat){
    // Smooth centerline through illustrative landmarks.
    const at=i=>pts[Math.max(0,Math.min(i,pts.length-1))];
    function path(t) {
      let i=Math.floor(t),k=t-i;
      return at(i).map((b,j)=>{
        let a=at(i-1)[j],c=at(i+1)[j],d=at(i+2)[j];
        return b+.5*k*((c-a)+k*((2*a-5*b+4*c-d)+k*(3*b-a-3*c+d)));
      });
    }
    let e;
    const rings=[],steps=(pts.length-1)*7;
    for(let i=0;i<=steps;i++){
      let t=i/7,w=unit(sub(path(t+.001),path(t-.001)));
      e=e?unit(cross(cross(w,e),w)):unit(cross(w,Math.abs(w[1])<.9?Y:X));
      rings.push([path(t),e,cross(w,e)]);
    }
    const radial=(u,v)=>{let [,a,b]=rings[Math.round(u*steps)];return add(mul(a,cos(tau*v)),mul(b,sin(tau*v)))};
    surface(steps,16,mat,(u,v)=>add(rings[Math.round(u*steps)][0],mul(radial(u,v),r)),radial);
  }
  // A rounded profile extruded along the third axis, with rolled edges.
  const identity=p=>p;
  function plate(center,W,H,D,R,mat,map=identity,bevel=.18){
    const pt=(u,z,inset)=>{
      u=(u+1)%1;
      let k=Math.min(3,Math.floor(u*4)),t=(u*4-k)*1.04;
      function arc(q,s){
        let a=(q+s)*pi/2;
        return [(W/2-R)*(q===0||q===3?1:-1)+(R-inset)*cos(a),
          (H/2-R)*(q<2?1:-1)+(R-inset)*sin(a),z];
      }
      return t<=1?arc(k,t):add(mul(arc(k,1),1-(t-1)*25),mul(arc((k+1)%4,0),(t-1)*25));
    };
    const world=p=>add(center,map(p));
    const handed=map===back||map===seat?-1:1;
    const edgePt=(u,v)=>pt(u,(D/2-bevel)*2*(v-.5),0);
    surface(104,1,mat,(u,v)=>world(edgePt(u,v)),null,handed);
    for(let s of [-1,1]){
      surface(104,6,mat,(u,v)=>world(pt(u,s*(D/2-bevel+bevel*sin(v*pi/2)),bevel*(1-cos(v*pi/2)))),null,s*handed);
      surface(104,map===back||map===seat?12:1,mat,(u,v)=>{
        const [x,y,z]=pt(u,s*D/2,bevel);
        return world([x*v,y*v,z]);
      },null,-s*handed);
    }
  }
  group('Chair | context only');
  const back=([x,y,z])=>[z+y*.21+x*x*.003,y,x];
  const seat=([x,y,z])=>[x,z+x*x*.001,y];
  plate([21,20,0],48,38,2.1,2.2,mesh,back,.65);
  plate([-5,-1,0],51,49,3.4,4,mesh,seat,1.3);
  for(let s of [-1,1]){
    const z=s*24.6;
    curve([[-31,-6,z],[-12,-6,z],[15,-6,z],[18,-4,z],[21,5,z],[26.9,29,z],[29,39,z]],.82,steel);
    rod([29,39,z],[29,39,z+s*.58],.91,steel);
    curve([[-22,-5,z],[-21,1,z],[-18,15,z],[-16,18,z],[-11,19,z],[18,19,z],[26,19,z]],.82,steel);
    curve([[-18,14,z],[-16,18,z],[-12,19,z],[-5,19,z],[11,19,z]],1.28,dark);
    rod([11,19,z],[11.45,19,z],1.31,black);
    rod([24,19,z],[26,19,z],1.18,steel);
    rod([25,19,z],[25,19,z+1.4*s],.65,edge);
  }
  group('Early assembly | upright and visible housing');
  // Side-image coordinates. The old post and mount set a drawing scale.
  // Keep the inherited illustrative z planes. No depth from the photo.
  const side=(x,y,z=-24.6)=>[15+(x-256)/3.5,19+(193-y)/3.5,z];
  const post=(a,b,r,mat)=>rod(side(256,a),side(256,b),r,mat,0,48);
  post(196,189,1.34,steel);
  post(191,82,.79,dark);
  post(91,81,1.94,black);
  post(83,69,2.75,dark);
  // Slightly swept case outline, soft shoulders and flatter lower edge.
  const shell=([x,y,z])=>[x+y*.115,y+.032*x,z];
  plate(side(248.5,55),13.05,12.85,5.8,3.7,dark,shell,.68);
  plate(side(248.5,55,-21.58),12.94,12.74,.46,3.64,black,shell,.19);
  // Bright spots read as flat patches only. No screw type, recess or shaft.
  for(const [x,y,r] of [[248.5,55,.67],[232,69,.32],[236,36,.26]]){
    surface(36,1,steel,(u,v)=>add(side(x,y,-21.34),[r*v*cos(tau*u),r*v*sin(tau*u),0]),()=>Z);
  }
  // The other oblique view shows a dark round side face and a pale hub.
  // Restrict bright accents to the visible face, without modeling bolts.
  const disc=side(249,55,-27.52);
  rod(disc,add(disc,[0,0,-.32]),6.06,edge,0,80);
  rod(add(disc,[0,0,-.32]),add(disc,[0,0,-.55]),.91,ivory,0,6);
  const spot=(p,n,r,mat=steel)=>{
    const a=unit(cross(n,Math.abs(n[1])>.9?X:Y)),b=cross(n,a);
    surface(32,1,mat,(u,v)=>add(p,add(mul(a,r*v*cos(u*tau)),mul(b,r*v*sin(u*tau)))),()=>n);
  };
  spot(add(disc,[0,0,-.56]),mul(Z,-1),.39);
  for(const [x,y] of [[2.1,4.65],[4.7,-1.7]])spot(add(disc,[x,y,-.33]),mul(Z,-1),.29);
  // Short colour strokes at the visible crown only. No returns or terminals.
  const traces=[
    [[.81,.35,.24,0],[[239,35],[242,29],[246,25],[251,24],[256,26],[261,29]]],
    [[.94,.73,.35,0],[[237,38],[239,30],[245,25],[251,26],[254,32]]],
    [[.24,.52,.5,0],[[248,33],[250,32],[253,31]]]
  ];
  for(const [mat,points] of traces)curve(points.map(([x,y])=>side(x,y,-24)),.17,mat);

  // Retain the old chair and post as context, rotating their reference
  // frame together. P registers frontal silhouettes in drawing units.
  // z offsets separate overlapping surfaces, not measured depths.
  const P=(x,y,z)=>[(x-210)/10,(874-y)/10,z];
  const mount=P(10,684,-20);
  const rotate=([x,y,z])=>[x*cos(2.08)+z*sin(2.08),y,z*cos(2.08)-x*sin(2.08)];
  for(const {vertices:v} of parts)for(let i=0;i<v.length;i+=10){
    const point=add(mount,rotate(sub(v.slice(i,i+3),[15,19,-24.6])));
    const dir=rotate(v.slice(i+3,i+6));
    for(let j=0;j<3;j++){v[i+j]=point[j];v[i+j+3]=dir[j]}
  }

  // Local orthonormal frames for the visible rail and bracket outlines.
  const frame=(origin,along,face=Z)=>{
    const a=unit(along),b=unit(cross(face,a)),n=cross(a,b);
    const map=([x,y,z])=>add(add(mul(a,x),mul(b,y)),mul(n,z));
    return {a,b,n,map,at:(x,y,z)=>add(origin,map([x,y,z]))};
  };
  function slab(f,offset,w,h,d,r,m,bevel=.1){
    plate(f.at(...offset),w,h,d,r,m,f.map,bevel);
  }
  function span(a,b,width,depth,r,m,bevel){
    const f=frame(mul(add(a,b),.5),sub(b,a));
    slab(f,[0,0,0],Math.hypot(...sub(b,a)),width,depth,r,m,bevel);
    return f;
  }
  // Open strips. The ends stop where the strap or cradle turns out of sight.
  function wrap(f,start,end,radius,width,t,m){
    const radial=u=>add(mul(f.b,cos(u)),mul(f.n,sin(u)));
    const arc=u=>start+(end-start)*u;
    const roll=Math.min(.17,t*.43);
    const pt=(u,x,r)=>add(f.at(x,0,0),mul(radial(arc(u)),r));
    for(const sign of [-1,1]){
      const r=radius+sign*t/2;
      surface(64,1,m,(u,v)=>pt(u,(v-.5)*(width-2*roll),r),u=>mul(radial(arc(u)),sign));
      surface(64,1,m,(u,v)=>pt(u,sign*width/2,radius+(t-2*roll)*(v-.5)),()=>mul(f.a,sign));
      for(const side of [-1,1]){
        const norm=(u,v)=>add(mul(f.a,side*sin(v*pi/2)),mul(radial(arc(u)),sign*cos(v*pi/2)));
        const center=u=>pt(u,side*(width/2-roll),r-sign*roll);
        surface(64,5,m,(u,v)=>add(center(u),mul(norm(u,v),roll)),norm);
      }
      const endAngle=sign>0?1:0;
      const n=mul(cross(f.a,radial(arc(endAngle))),sign);
      surface(1,1,m,(u,v)=>pt(endAngle,(u-.5)*(width-2*roll),radius+t*(v-.5)),()=>n);
      for(const side of [-1,1]){
        surface(5,1,m,(u,v)=>pt(endAngle,side*(width/2-roll+roll*sin(u*pi/2)),
          radius+(t-2*roll+2*roll*cos(u*pi/2))*(v-.5)),()=>n);
      }
    }
  }
  const start=P(27,337,-16.3),tip=P(141,556,2.85);
  const arm=t=>add(start,mul(sub(tip,start),t));
  rod(start,tip,.65,carbon,0,48);
  rod(arm(0),arm(.075),.91,black);
  rod(arm(.89),tip,.86,black);

  group('Early assembly | upper arm, elbow and forearm · external forms only');
  const upper=frame(P(222,558,-.1),[.35,-.94,.18]);
  // White outer shell, black webbing, visible return and edge loop.
  wrap(upper,1.92,3.88,5.77,10.5,.86,ivory);
  wrap(upper,1.49,2.02,5.88,8.54,.36,strap);
  wrap(upper,.36,1.12,5.78,8.55,.43,strap);
  wrap(upper,1.43,1.59,6.07,8.62,.23,graphite);
  for(const s of [-1,1]){
    const point=u=>upper.at(s*4.14,5.84*cos(u),5.84*sin(u));
    curve([point(1.07),point(1.26),point(1.48)],.135,steel);
  }
  // Visible outer plates on the upper arm. Keep internal joints open.
  const lug=frame(P(173,550,3.27),[.36,-.94,.18]);
  slab(lug,[0,0,0],5.12,2.62,1.83,.42,black,.16);
  const root=frame(P(158,554,3.86),[1,.03,.17]);
  plate(root.at(0,0,0),5.55,4.4,1.47,.83,dark,
    ([x,y,z])=>root.map([x,y*(.79+.074*x),z]),.19);
  spot(root.at(-1.57,.19,.75),root.n,.75,black);
  spot(root.at(-1.57,.19,.765),root.n,.46,edge);
  spot(root.at(2.13,-.94,.76),root.n,.25);
  const lower=frame(P(180,597,4.3),[.36,-.94,.17]);
  slab(lower,[0,0,0],3.16,3.74,1.43,.4,dark,.15);
  slab(lower,[.44,-1.26,.79],2.46,2.3,.3,.32,edge,.1);
  spot(lower.at(-.89,1.06,.73),lower.n,.21);
  // The foreground outline narrows below the lower pad. No pivot shafts.
  const elbow=span(P(173,619,4.25),P(199,720,7.15),4.25,3.04,2.04,dark,.31);
  slab(elbow,[0,0,1.57],9.83,4.01,.42,1.96,black,.17);
  spot(elbow.at(2.64,0,1.79),elbow.n,.65,edge);
  spot(elbow.at(2.64,0,1.8),elbow.n,.41,black);
  const base=span(P(212,712,7.3),P(300,744,11.2),5.47,5.18,.87,dark,.35);
  slab(base,[-1.34,0,2.64],3.57,4.2,.37,.46,edge,.15);
  slab(base,[-1.54,-.04,2.89],1.93,2.69,.2,.23,steel,.06);
  // Only the light and dark areas are identifiable on the small side panel.
  slab(base,[-2.82,.13,2.86],.58,2.46,.09,.15,black,.034);
  slab(base,[-.39,.05,2.86],.45,3.15,.09,.12,dark,.034);
  slab(base,[2.44,0,.03],3.5,5.54,5.28,.53,black,.18);
  // Parallel exposed edges, sleeve break and the end face of the long rail.
  const rail=frame(P(296,745,11.2),[.83,-.39,.63]);
  slab(rail,[9.37,.42,-1.58],18.74,3.08,4.42,.42,dark,.26);
  for(const [a,b,r,m] of [[0,10.34,1.24,black],[10.34,10.58,1.17,edge],[10.58,18.8,1.24,black]]){
    rod(rail.at(a,-.46,.73),rail.at(b,-.46,.73),r,m,0,48);
  }
  spot(rail.at(18.82,-.46,.73),rail.a,.89,edge);
  spot(rail.at(18.84,-.46,.73),rail.a,.65,black);
  // The broad wrist flap is also visible from above in the mechanical clip.
  const wrist=frame(rail.at(9.15,1.56,-5.15),rail.a);
  wrap(wrist,-1.47,1.51,4.08,8.03,.47,strap);
  wrap(wrist,-.92,1.24,4.4,7.7,.22,graphite);
  for(const z of [-1,1]){
    const r=z*4.06;
    rod(wrist.at(-4.25,.38,r),wrist.at(4.25,.38,r),.58,black);
  }


  group('EEG harness | separate study · integration proposed only');
  // Open crown segments following the visible rear and lateral bands.
  // No complete cap, inferred electrode map, or leads to the arm.
  const origin=[23,57,-16];
  const dome=(x,z)=>add(origin,[x,Math.sqrt(Math.max(.1,1-(x/11.2)**2-(z/10.4)**2))*11.8,z]);
  const normal=p=>unit(sub(p,origin));
  function ribbon(points,width,mat,lift=0){
    const path=u=>{
      let t=Math.min(points.length-1.00001,Math.max(0,u*(points.length-1)));
      const i=Math.floor(t),a=points[i],b=points[i+1];
      const [x,z]=add(a,mul(sub(b,a),t-i));return dome(x,z);
    };
    const at=(u,v,h)=>{
      const p=path(u),n=normal(p);
      const side=unit(cross(n,sub(path(u+.001),path(u-.001))));
      return add(p,add(mul(n,lift+h),mul(side,width*(v-.5))));
    };
    for(const sign of [-1,1]){
      surface(52,6,mat,(u,v)=>at(u,v,sign*.1),u=>mul(normal(path(u)),sign));
      surface(52,1,mat,(u,v)=>at(u,sign>0?1:0,(v-.5)*.2),u=>mul(unit(sub(at(u,1,0),at(u,0,0))),sign));
    }
    for(let i=1;i<13;i++){
      const p=at(i/13,.5,.108);spot(p,normal(p),.125,black);
    }
  }
  ribbon([[-10.6,2],[-6,3],[0,3.2],[5,3],[10.4,2.9]],1.51,graphite);
  ribbon([[-8.6,6.2],[-5,6.7],[1,6.5],[6,6.5],[9.3,5.4]],1.43,dark);
  ribbon([[-2.7,10],[-2.4,6.7],[-2,3],[-1,-2],[.5,-6.7]],1.54,graphite,.24);
  ribbon([[-8.6,6.2],[-6,3],[-1,-2],[5,-4.8]],1.56,dark,.18);
  ribbon([[7.1,7.75],[6,6.5],[5,3],[3.8,-2],[3.3,-6.4]],1.6,graphite,.25);
  ribbon([[-2,3],[3.8,-2],[8.5,-5]],1.45,dark,.38);
  for(const [x,z,r,m] of [[-2.4,6.7,.82,ivory],[-2,3,.69,ivory],[-1,-2,1.09,black],[5,3,1.23,black],[3.8,-2,1.08,black],[6,6.5,1,black]]){
    const p=dome(x,z),n=normal(p);
    rod(p,add(p,mul(n,.62)),r,m);
    if(m===black)rod(add(p,mul(n,.62)),add(p,mul(n,.91)),r*.71,dark);
  }
  return parts;
}
