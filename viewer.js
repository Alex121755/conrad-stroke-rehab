(() => {
  const viewer=document.querySelector('.viewer');
  const canvas=viewer.querySelector('canvas');
  const status=viewer.querySelector('[role=status]');
  const toggle=viewer.querySelector('#eeg');
  const shells=viewer.querySelector('#covers');
  const full=viewer.querySelector('#expand');
  const caption=viewer.querySelector('.description');
  const staticCaption=caption.textContent;
  const mechanical='Early mechanical study · Hidden joints and cable routes omitted.';
  const canvasLabel=canvas.getAttribute('aria-label');
  const dialog=document.querySelector('dialog');
  function fallback(){
    viewer.classList.remove('initial','ready','with-eeg','detail');
    viewer.setAttribute('aria-label','Concept illustration of proposed EEG connection and exterior covers');
    viewer.querySelector('.description').textContent=staticCaption;
    status.textContent='Static concept illustration shown.';
    document.body.classList.remove('has-study');
    canvas.removeAttribute('tabindex');
    if(dialog.open)dialog.close();
    document.querySelectorAll('[data-expand]').forEach(link=>{
      link.onclick=null;
      link.removeAttribute('aria-haspopup');
    });
  }
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
  if(!gl) return; // Static preview, caption and model notes are available without WebGL.
  try{initialize()}catch(error){fallback();console.warn('Using static study.',error)}
  function initialize(){
    const program=gl.createProgram();
    function shader(kind,source){
      const s=gl.createShader(kind);
      gl.shaderSource(s,'#version 300 es\n'+source);
      gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program,s);
    }
    shader(gl.VERTEX_SHADER,`
      precision highp float;
      in vec3 vertex, normal;
      in vec4 material;
      uniform mat3 view;
      uniform vec2 scale;
      uniform vec3 center;
      out vec3 p, n;
      out vec4 m;
      void main(){
        p=vertex; m=material; n=view*normal;
        vec3 q=view*(p-center);
        gl_Position=vec4(q.xy*scale,-q.z*.007,1.);
      }`);
    shader(gl.FRAGMENT_SHADER,`
      precision highp float;
      in vec3 p,n;
      in vec4 m;
      out vec4 color;
      uniform int part;
      uniform vec2 frame;
      float sq(float x){return x*x;}
      float strip(float t,float width){return exp(-sq(t/width));}
      void main(){
        vec3 N=normalize(n);
        if(N.z<0.) N=-N;
        vec3 R=reflect(vec3(0.,0.,-1.),N);
        vec3 key=normalize(vec3(-.58,.85,.51));
        float light=max(.0,dot(N,key));
        float rim=pow(1.-clamp(N.z,0.,1.),3.);
        float softbox=strip(R.x+.54,.34)*strip(R.y-.63,.65);
        float edge=strip(R.x-.82,.13)*strip(R.y,.85);
        vec3 ice=vec3(.76,.875,1.);
        vec3 c=m.rgb*(.53+.61*light+.17*N.y);
        c+=ice*(.10*softbox+.095*edge+.16*rim);
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
        if(m.a==0.){
          float panel=strip((p.y-57.)-.68*(p.x+18.),6.)+.6*strip(p.y+.33*p.x-16.,5.);
          c+=ice*(.091*panel+.104*softbox+.105*edge+.021*grain);
          c+=ice*(.034+.04*N.y);
          if(m.r>.7)c=m.rgb*(.79+.24*light+.09*N.y)+.10*ice*rim;
        }
        if(m.a==1.){
          float studio=.35+.38*smoothstep(-.18,.34,R.y)+.53*strip(R.y-.47,.26)
            +.61*strip(R.y+.51,.14)+.44*strip(R.x+.73,.17);
          c=m.rgb*studio+.23*rim;
        }
        if(m.a>=2. && m.a<=4.){
          vec2 uv=vec2(p.x-.33*p.z,p.y+p.z*.4);
          if(m.a==4.)uv=vec2(uv.x+uv.y,uv.x-uv.y);
          uv*=vec2(25.,17.);
          vec2 threads=cos(uv)*clamp(1.65-fwidth(uv)*.46,0.,1.);
          c+=.037*threads.x*threads.y+.026*threads.x+.047*rim+.036*grain;
          if(m.a==4.)c+=.14*strip(R.x-.35,.39)+.052*threads.y;
        }
        // Pearl polymer, fine-grained trim and the symbolic blue signal.
        if(m.a==6. || m.a==7.){
          float keyLight=max(0.,dot(N,normalize(vec3(-.38,.68,.63))));
          float fill=max(0.,dot(N,normalize(vec3(.62,-.42,.66))));
          float gloss=strip(R.y-.68,.28)*strip(R.x+.41,.41);
          float side=strip(R.x-.83,.16)*strip(R.y+.15,.75);
          c=m.rgb*(.57+.43*keyLight+.145*fill+.088*N.y);
          c+=ice*(.085*rim+.10*gloss+.062*side+.016*grain);
          if(m.a==7.)c+=ice*(.055*keyLight+.053*gloss+.054*rim);
        }
        if(m.a==5.)c=m.rgb+vec3(.06,.055,.0)*light;
        if(part==2){
          // Soft contact shading at the external overlaps only.
          float shadow=strip(length(p-vec3(-3.,25.6,4.)),3.5)
            +strip(length(p-vec3(.4,16.8,7.)),3.)
            +strip(length(p-vec3(17.,12.,14.)),4.);
          c*=1.-.29*shadow;
          if(m.r>.75)c*=.99-.22*strip(p.x+4.,1.65);
          if(m.a==1.)c=mix(c,vec3(.69,.72,.75),.39)+.13*strip(p.y-13.8-.38*p.x,.48);
          if(m.a==0. && m.r<.4)c+=ice*(.067*strip(.52*p.x+p.y-21.,1.5)+.05*strip(p.y-35.+p.x*.33,2.1));
        }
        if(part==3){
          // Distinguish the soft textile and darker pads in the open harness.
          c+=ice*.052*strip(p.y-67.,2.8);
          if(m.a==3.)c+=.026*cos(p.z*37.)*clamp(1.5-fwidth(p.z)*15.,0.,1.);
        }
        float alpha=1.;
        if(part==0){
          // Render the support chair as a pale, fading context layer.
          vec2 screen=gl_FragCoord.xy/frame;
          float fade=smoothstep(0.,.28,screen.y)*smoothstep(0.,.15,min(screen.x,1.-screen.x));
          alpha=fade*(m.a==2.?.26:.4);
          c=mix(vec3(.79,.85,.93),c,.54);
        }
        color=vec4(c*alpha,alpha);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    const original=buildStudy();
    const additions=buildConcept(original);
    const parts=original.concat(additions).map(({vertices,indices})=>{
      const vao=gl.createVertexArray();
      gl.bindVertexArray(vao);
      function upload(target,data){
        gl.bindBuffer(target,gl.createBuffer()); gl.bufferData(target,data,gl.STATIC_DRAW);
      }
      upload(gl.ARRAY_BUFFER,new Float32Array(vertices));
      upload(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(indices));
      for(let [name,count,offset] of [['vertex',3,0],['normal',3,12],['material',4,24]]){
        const a=gl.getAttribLocation(program,name);
        gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a,count,gl.FLOAT,false,40,offset);
      }
      return {vao,count:indices.length};
    });
    const uniform=name=>gl.getUniformLocation(program,name);
    const view=uniform('view'),scale=uniform('scale'),center=uniform('center');
    const frame=uniform('frame'),part=uniform('part');
    const proposedEEG=original.length;
    const signal=proposedEEG+1;
    const shellMeshes=additions.map((item,i)=>({parent:item.parent,index:proposedEEG+i})).filter(item=>item.parent!==undefined);
    const views={
      assembly:{center:[0,36,0],width:78,height:77,yaw:.105,pitch:.13},
      housing:{center:[-19,58,-18],width:36,height:32,yaw:.36,pitch:.24},
      upper:{center:[-1,30,2],width:29,height:24,yaw:.32,pitch:.21},
      cuff:{center:[12,14,13],width:40,height:31,yaw:-.07,pitch:.59},
      eeg:{center:[23,64,-16],width:31,height:27,yaw:.19,pitch:.84}
    };
    let mode,yaw,pitch,zoom;

    function reset(target='assembly'){
      mode=target;
      updateLegend();
      ({yaw,pitch}=views[mode]);zoom=1;
    }
    function updateLegend(){
      const showShells=shells.getAttribute('aria-pressed')==='true';
      const linked=mode==='assembly' && toggle.checked;
      const subject=mode==='eeg'?'Separate EEG harness study':linked?'Proposed EEG to hardware connection':showShells?'Concept covers on the early assembly':'Early mechanical assembly study';
      caption.textContent= mode==='eeg'?'EEG harness · Filmed separately. Integration is proposed.':
        linked ? 'Proposed EEG → hardware signal'+(showShells?' · Concept covers':'')+' · Integration unverified':
        showShells?'Concept covers · Illustrative fit only. Hidden joints and cable routes omitted.':mechanical;
      shells.disabled=mode==='eeg';
      viewer.setAttribute('aria-label',subject);
      canvas.setAttribute('aria-label',mode==='assembly'?(linked||showShells?subject:canvasLabel):
        ({cuff:'Forearm rail',housing:'Rear housing',upper:'Upper arm',eeg:'Separate EEG harness'})[mode]+' detail');
    }
    reset();
    function draw(){
      if(gl.isContextLost()||!viewer.classList.contains('ready'))return;
      const dpr=Math.min(2.5,Math.max(1.5,devicePixelRatio));
      const w=Math.round(canvas.clientWidth*dpr),h=Math.round(canvas.clientHeight*dpr);
      if(!w||!h)return;
      if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
      const preset=views[mode];
      viewer.classList.toggle('with-eeg',toggle.checked && mode==='assembly');
      viewer.classList.toggle('detail',mode!=='assembly');
      viewer.classList.toggle('initial',mode==='assembly'&&yaw===preset.yaw&&pitch===preset.pitch&&zoom===1);
      gl.viewport(0,0,w,h);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(frame,w,h);
      function camera(x,y,pivot,k,width,height){
        const a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y);
        const mat=[a,b*d,-b*c, 0,c,d, b,-a*d,a*c];
        gl.uniformMatrix3fv(view,false,mat);
        gl.uniform3fv(center,pivot);
        gl.uniform2f(scale,2*k/width,2*k/height);
        return mat;
      }
      function render(i){
        gl.uniform1i(part,i);
        gl.bindVertexArray(parts[i].vao);
        gl.drawElements(gl.TRIANGLES,parts[i].count,gl.UNSIGNED_INT,0);
      }
      // Keep the full diagonal in view through elevation changes at 1×.
      const envelope=mode==='assembly'?Math.max(0,Math.sin(pitch)-.13):0;
      const k=zoom*Math.min(w/preset.width,h/(preset.height+envelope*19));
      // Pull back toward the chair as the viewer zooms out.
      const wide=mode==='assembly'?Math.max(0,(1-zoom)/.4):0;
      const pivot=preset.center.map((v,i)=>v+wide*([ 3,30,-10 ][i]-v));
      const mat=camera(yaw,pitch,pivot,k,w,h);
      if(mode==='assembly'){
        render(0);
        gl.clear(gl.DEPTH_BUFFER_BIT);
      }
      if(mode==='eeg')render(3);
      else{
        if(mode!=='cuff')render(1);
        if(mode!=='housing')render(2);
        if(shells.getAttribute('aria-pressed')==='true'){
          for(const item of shellMeshes){
            const relevant=mode==='assembly' || (mode==='housing' && item.parent<=2) ||
              (mode==='upper' && [2,4].includes(item.parent)) || (mode==='cuff' && item.parent===6);
            if(relevant)render(item.index);
          }
        }
        if(mode==='assembly' && toggle.checked){
          render(proposedEEG);
          render(signal);
        }
      }
      if(viewer.classList.contains('initial'))viewer.querySelectorAll('[data-point]').forEach(el=>{
        const [x,y,z]=el.dataset.point.split(',').map((v,i)=>Number(v)-preset.center[i]);
        el.style.left=50+100*k/w*(x*mat[0]+z*mat[6])+'%';
        el.style.top=50-100*k/h*(x*mat[1]+y*mat[4]+z*mat[7])+'%';
      });
    }
    function change(dx,dy,dz=0){
      yaw+=dx;pitch=Math.min(1.3,Math.max(-.4,pitch+dy));zoom=Math.max(.6,Math.min(2,zoom+dz));draw();
    }
    let drag;
    canvas.onpointerdown=e=>{
      if(e.button!==0)return;
      canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];
    };
    canvas.onpointermove=e=>{
      if(!drag||!canvas.hasPointerCapture(e.pointerId))return;
      change((drag[0]-e.clientX)*.011,(e.clientY-drag[1])*.009);
      drag=[e.clientX,e.clientY];
    };
    canvas.onlostpointercapture=()=>drag=null;
    const keys={ArrowLeft:[-.26,0],ArrowRight:[.26,0],ArrowUp:[0,.14],ArrowDown:[0,-.14],'+':[0,0,.15],'-':[0,0,-.15]};
    canvas.onkeydown=e=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return;
      if(Object.hasOwn(keys,e.key)){e.preventDefault();change(...keys[e.key])}
      if(e.key==='Home'){e.preventDefault();reset();draw()}
    };
    viewer.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>change(...keys[b.dataset.key]));
    viewer.querySelector('#reset').onclick=()=>{reset();draw();status.textContent='View reset.'};
    viewer.querySelectorAll('[data-focus],.return').forEach(button=>button.onclick=()=>{
      reset(button.dataset.focus);draw();canvas.focus({preventScroll:true});
      status.textContent=canvas.getAttribute('aria-label');
    });
    toggle.onchange=()=>{
      if(mode!=='assembly')reset();
      updateLegend();draw();
      status.textContent=caption.textContent;
    };
    shells.onclick=()=>{
      shells.setAttribute('aria-pressed',String(shells.getAttribute('aria-pressed')!=='true'));
      updateLegend();draw();
      status.textContent=caption.textContent;
    };
    // Use a native dialog so focus stays inside the enlarged viewer, including on mobile.
    const home=viewer.parentElement;
    let opener;
    function expand(){
      if(dialog.open){dialog.close();return}
      opener=document.activeElement;
      dialog.append(viewer);dialog.showModal();
      full.setAttribute('aria-label','Close expanded view');full.focus();draw();
    }
    dialog.onclose=()=>{
      home.append(viewer);full.setAttribute('aria-label','Expand model');opener?.focus({preventScroll:true});draw();
    };
    full.onclick=expand;
    document.querySelectorAll('[data-expand]').forEach(a=>a.onclick=e=>{e.preventDefault();expand()});
    document.querySelectorAll('a[data-expand]').forEach(link=>link.setAttribute('aria-haspopup','dialog'));
    canvas.tabIndex=0;
    viewer.classList.add('ready');
    document.body.classList.add('has-study');
    canvas.addEventListener('webglcontextlost',fallback);
    draw();
    new ResizeObserver(draw).observe(canvas);
  }
})();
