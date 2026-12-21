// Independent display of the original exterior meshes. No edits to the model,
// baked transforms, or assumptions about hidden mechanical connections.
(() => {
  const openers = document.querySelectorAll('.separate, .split-shortcut, [data-highlight]');
  if (!document.querySelector('#study.ready')) return;
  const panel = document.querySelector('#exploded');
  const stage = panel.querySelector('.split-stage');
  const guides = stage.querySelector('.guides');
  const slider = panel.querySelector('#spread');
  const toggle = panel.querySelector('#split-toggle');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v,lo=0,hi=1) => Math.max(lo,Math.min(v,hi));
  const ease = t => t*t*(3-2*t);
  // Each range is a contiguous block of triangles in buildStudy(). Positions
  // and offsets are drawing units. The dashed lines show display displacement.
  const groups = [
    {name:'Rear housing',   mesh:1, start:2304,   end:28812,  anchor:[-19,60,-18], move:[-12,10,-3], label:[6,-10]},
    {name:'Upright',       mesh:1, start:0,      end:2304,   anchor:[-20,38,-20], move:[-14,-5,-6],label:[-7,-6]},
    {name:'Diagonal support',mesh:1,start:28812,  end:30156,  anchor:[-12,43,-7], move:[-1,3,-2], label:[-6,-4]},
    {name:'Upper-arm brace',mesh:2,start:0,      end:75408,  anchor:[0,31,1], move:[7,19,6], label:[10,4]},
    {name:'Elbow plate',   mesh:2, start:75408,  end:93072,  anchor:[-2,20,6], move:[-6,2,6], label:[-6,2]},
    {name:'Rail base',     mesh:2, start:93072,  end:145488, anchor:[5,14,10], move:[-4,-6,3], label:[-8,-4]},
    {name:'Forearm rail',  mesh:2, start:145488, end:156144, anchor:[16,10,16], move:[11,0,6], label:[3,8]},
    {name:'Wrist flap',    mesh:2, start:156144, end:175608, anchor:[19,12,12], move:[10,22,-1], label:[8,4]},
  ];
  let showLink,showCovers;
  let render, canvas, spread = 0, selected = -1, yaw = 0, pitch = 0;
  let frame = 0, target = 0, drag;
  const list = panel.querySelector('.group-list');
  const note = panel.querySelector('#split-note');
  panel.querySelector('.split-header').after(note);
  list.setAttribute('role','group');
  list.setAttribute('aria-label','Highlight a group');
  // Fixed camera angles avoid dragging and remain aligned as the parts move.
  // Reset and Home return to the original animated perspective.
  const presets = document.createElement('div');
  presets.className='split-presets';
  presets.setAttribute('role','group');
  presets.setAttribute('aria-label','Camera views');
  panel.querySelector('.split-orbit').before(presets);
  const angles = {Front:[0,0], Side:[Math.PI/2,0], Top:[0,Math.PI/2]};
  let fixedCamera=false;
  for (const [label,angle] of Object.entries(angles)) {
    const button = document.createElement('button');
    button.type='button';
    button.dataset.view=label;
    button.textContent=label;
    button.onclick=()=>{
      fixedCamera=true;
      [yaw,pitch]=angle;
      refresh();
    };
    presets.append(button);
  }

  function prepare() {
    // Reuse positions, normals and material values without rebuilding geometry by hand.
    const {original,proposal}=studyGeometry();
    const harness = original.length, arrow = harness+1;
    const meshes = original.concat(proposal);
    for (const id of [1,2]) {
      const ranges = groups.filter(g => g.mesh === id).sort((a,b) => a.start-b.start);
      let count = 0;
      for (const g of ranges) {
        if (g.start !== count || g.end % 3) throw Error('Invalid study ranges');
        count = g.end;
      }
      if (count !== meshes[id].indices.length) throw Error('Review mesh ranges after geometry changes');
    }
    canvas = document.createElement('canvas');
    canvas.tabIndex = 0;
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-describedby','split-help split-note');
    const gl = canvas.getContext('webgl2',{alpha:true, antialias:true, preserveDrawingBuffer:true});
    if (!gl) throw Error('Additional 3D view unavailable');
    const program = gl.createProgram();
    function shader(type,text) {
      const s = gl.createShader(type);
      gl.shaderSource(s, '#version 300 es\n'+text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program,s);
      gl.deleteShader(s);
    }
    shader(gl.VERTEX_SHADER,`
      layout(location=0) in vec3 position;
      layout(location=1) in vec3 normal;
      layout(location=2) in vec4 material;
      uniform mat3 view;
      uniform vec3 shift;
      uniform vec3 linkDelta;
      uniform vec2 endpoints;
      uniform vec2 size;
      out vec3 n, local;
      out vec4 m;
      void main() {
        n=view*normal; local=position; m=material;
        // Only the symbolic dashes change span. All hardware moves rigidly.
        float along=clamp((position.x-endpoints.x)/(endpoints.y-endpoints.x),0.,1.);
        vec3 p=view*(position+shift+along*linkDelta);
        gl_Position=vec4(p.xy*size,-p.z*.007,1.);
      }`);
    shader(gl.FRAGMENT_SHADER,`
      precision highp float;
      in vec3 n,local;
      in vec4 m;
      uniform float accent, brightness;
      out vec4 color;
      void main() {
        vec3 N=normalize(n);
        if(N.z<0.) N=-N;
        float light=dot(N, normalize(vec3(-.52,.86,.62)));
        float soft=dot(N, normalize(vec3(.72,-.45,.67)));
        vec3 reflected=reflect(vec3(0.,0.,-1.),N);
        float gloss=pow(max(0.,dot(reflected,normalize(vec3(-.45,.8,.3)))),12.);
        vec3 base=m.rgb*(.79+.42*light);
        if(m.a==1.) base+=.29*(.5+.5*cos(14.*reflected.y));
        if(m.a>=2. && m.a<=4.) {
          vec2 st=(local.xy-local.z*vec2(.34,-.5))*18.;
          vec2 weave=cos(st)*clamp(1.4-fwidth(st)*.25,0.,1.);
          base+=.024*weave.x*weave.y;
        }
        vec3 ice=vec3(.41,.82,1.);
        base+=ice*(.17*gloss+.15*max(light,0.))+.115*vec3(.41,.52,.93)*max(soft,0.);
        float rim=pow(1.-clamp(N.z,0.,1.),2.3);
        // Cool grazing light keeps the dark exterior edges visible on navy.
        base+=ice*(.24+.62*rim)*pow(1.-clamp(N.z,0.,1.),.7);
        base+=vec3(.105,.13,.16)*max(0.,1.-m.r);
        base+=ice*(accent*.84*rim+.14*max(N.y,0.))+accent*vec3(.015,.26,.35);
        if (m.a==5.) base=vec3(.19,.90,1.);
        if (m.a==6.) base=m.rgb*(.65+.37*light)+.14*gloss+.20*ice*rim;
        color=vec4(base*brightness,1.);
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    const buffers = {};
    for (const id of [1,2,...proposal.map((_,i)=>harness+i)]) {
      const {vertices,indices} = meshes[id];
      gl.bindVertexArray(buffers[id]=gl.createVertexArray());
      function upload(type,data) {
        gl.bindBuffer(type,gl.createBuffer());
        gl.bufferData(type,data,gl.STATIC_DRAW);
      }
      upload(gl.ARRAY_BUFFER,vertices);
      upload(gl.ELEMENT_ARRAY_BUFFER,indices);
      for (const [loc,count,offset] of [[0,3,0],[1,3,12],[2,4,24]]) {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc,count,gl.FLOAT,false,40,offset);
      }
    }
    const uniform = key => gl.getUniformLocation(program,key);
    const view=uniform('view'), size=uniform('size'), shift=uniform('shift');
    const accent=uniform('accent'), brightness=uniform('brightness');
    const linkDelta=uniform('linkDelta');
    gl.uniform2f(uniform('endpoints'),...proposal[1].endpoints.map(p=>p[0]));
    stage.append(canvas);
    groups.forEach((group,i) => {
      const num = String(i+1).padStart(2,'0');
      const line = document.createElementNS('http://www.w3.org/2000/svg','line');
      const marker = document.createElement('span');
      marker.className = 'marker';
      marker.setAttribute('aria-hidden','true');
      marker.textContent = num;
      const button = document.createElement('button');
      button.type = 'button';
      const number = document.createElement('span');
      number.textContent = num;
      button.append(number,group.name);
      button.setAttribute('aria-pressed','false');
      button.onclick = () => {
        selected = selected===i ? -1 : i;
        refresh();
      };
      list.append(button);
      guides.append(line);
      stage.append(marker);
      Object.assign(group,{line,marker,button});
    });
    canvas.addEventListener('webglcontextlost',unavailable,{once:true});
    canvas.onpointerdown = e => {
      if (e.button!==0) return;
      canvas.setPointerCapture(e.pointerId);
      drag=[e.clientX,e.clientY];
    };
    canvas.onpointermove = e => {
      if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
      turn((drag[0]-e.clientX)*.01,(e.clientY-drag[1])*.009);
      drag=[e.clientX,e.clientY];
    };
    canvas.onlostpointercapture = () => drag=null;
    canvas.onkeydown = e => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const keys={ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,.16],ArrowDown:[0,-.16],Home:[0,0]};
      if (Object.hasOwn(keys,e.key)) {
        e.preventDefault();
        turn(...keys[e.key]);
      }
    };
    new ResizeObserver(refresh).observe(stage);

    return function draw(){
      const w=stage.clientWidth,h=stage.clientHeight;
      if(!w || !h || gl.isContextLost()) return;
      const dpr=Math.min(2,devicePixelRatio);
      if (canvas.width!==Math.round(w*dpr)) canvas.width=Math.round(w*dpr);
      if (canvas.height!==Math.round(h*dpr)) canvas.height=Math.round(h*dpr);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const phase=ease(spread);
      const arc=Math.sin(Math.PI*phase);
      const x=fixedCamera ? yaw : yaw+.105+.083*phase+.17*arc;
      const y=fixedCamera ? pitch : pitch+.13+.08*phase+.09*arc;
      const a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y);
      const extra=showCovers ? 13*phase : 0;
      const k=Math.min(w/(80+32*phase+extra),h/(79+18*phase+extra+16*Math.abs(Math.sin(pitch))));
      const matrix=[a,b*d,-b*c, 0,c,d, b,-a*d,a*c];
      const center=36+3*phase;
      gl.uniformMatrix3fv(view,false,matrix);
      gl.uniform2f(size,2*k/w,2*k/h);
      const project=([X,Y,Z])=>[w*.5+k*(a*X+b*Z),h*.5-k*(b*d*X+c*(Y-center)-a*d*Z)];
      const occupied=[];
      const offsets=[];
      groups.forEach(({mesh,start,end,anchor,move,label,line,marker},i) => {
        // Slightly stagger the same reversible motion on the way out and back.
        const t=clamp((spread-.024*i)/.832);
        const offset=move.map(v=>v*ease(t));
        offsets.push(offset);
        gl.bindVertexArray(buffers[mesh]);
        gl.uniform3f(shift,offset[0],offset[1]-center,offset[2]);
        gl.uniform1f(accent,selected===i ? 1 : .53*Math.sin(t*Math.PI));
        gl.uniform1f(brightness,selected<0 || selected===i ? 1 : .55);
        gl.drawElements(gl.TRIANGLES,end-start,gl.UNSIGNED_INT,start*4);

        const from=project(anchor),to=project(anchor.map((v,j)=>v+offset[j]));
        line.setAttribute('x1',from[0]);line.setAttribute('y1',from[1]);
        line.setAttribute('x2',to[0]);line.setAttribute('y2',to[1]);
        line.style.opacity=selected<0 || selected===i ? phase : .15;
        const mx=clamp(to[0]+k*label[0],15,w-15),my=clamp(to[1]-k*label[1],15,h-15);
        const clear=occupied.every(([x,y])=>Math.hypot(mx-x,my-y)>28);
        const show=selected===i || (selected<0 && clear && Math.abs(yaw)<.5 && Math.abs(pitch)<.42);
        if(show)occupied.push([mx,my]);
        marker.style.left=mx+'px';marker.style.top=my+'px';
        marker.style.opacity=selected===i ? 1 : show ? ease(clamp((spread-.65)/.35)) : 0;
        marker.classList.toggle('lit',selected===i);
      });

      function overlay(id,offset,parent=-1){
        gl.bindVertexArray(buffers[id]);
        gl.uniform3f(shift,offset[0],offset[1]-center,offset[2]);
        gl.uniform1f(accent,selected>=0 && selected===parent ? .85 : 0);
        gl.uniform1f(brightness,selected<0 || selected===parent ? 1 : .54);
        gl.drawElements(gl.TRIANGLES,meshes[id].indices.length,gl.UNSIGNED_INT,0);
      }
      if(showCovers){
        const lift=ease(clamp(spread*1.65));
        proposal.forEach((item,i)=>{
          if (item.parent===undefined) return;
          overlay(harness+i,item.lift.map((v,j)=>offsets[item.parent][j]+v*lift),item.parent);
        });
      }
      if(showLink){
        const destination=offsets[0];
        const source=[6*phase,destination[1],destination[2]];
        overlay(harness,source);
        gl.uniform3fv(linkDelta,destination.map((v,j)=>v-source[j]));
        overlay(arrow,source,0);
        gl.uniform3f(linkDelta,0,0,0);
      }
    };
  }

  function refresh(){
    if (!panel.open || !render) return;
    slider.value=Math.round(spread*100);
    slider.setAttribute('aria-valuetext', spread===0 ? 'Together' : spread===1 ? 'Fully separated' : slider.value+'% spread');
    toggle.textContent=target ? 'Reassemble' : 'Explode';
    groups.forEach((g,i)=>g.button.setAttribute('aria-pressed',String(selected===i)));
    for (const button of presets.children) {
      const [x,y]=angles[button.dataset.view];
      button.setAttribute('aria-pressed',String(fixedCamera && yaw===x && pitch===y));
    }
    render();
  }
  function turn(dx,dy){
    if (!dx && !dy) {
      fixedCamera=false;
      yaw=pitch=0;
    } else {
      const limit=fixedCamera ? Math.PI/2 : 1;
      yaw+=dx;
      pitch=clamp(pitch+dy,-limit,limit);
    }
    refresh();
  }
  function animate(to){
    cancelAnimationFrame(frame);
    target=to;
    const start=spread, time=performance.now();
    const duration=motion.matches ? 0 : 1450*Math.abs(to-start);
    function tick(now){
      const t=duration ? clamp((now-time)/duration) : 1;
      spread=start+(to-start)*t;
      refresh();
      frame=t<1 ? requestAnimationFrame(tick) : 0;
    }
    tick(time);
  }
  function unavailable(){
    cancelAnimationFrame(frame);
    frame=0;
    render=null;
    panel.classList.add('unavailable');
    note.textContent='This browser could not display the exploded view. Close this window to continue exploring the assembly.';
    if (panel.open) panel.querySelector('#split-close').focus();
  }
  function openStudy({currentTarget:opener}){
    // Keep a visible, dismissible message if a second WebGL context fails.
    opener.focus({preventScroll:true});
    if (panel.classList.contains('unavailable')) return panel.showModal();
    try {
      if (!render) render=prepare();
      fixedCamera=false;
      yaw=pitch=spread=0;
      selected=opener.hasAttribute('data-highlight') ? Number(opener.dataset.highlight) : -1;
      showLink=document.querySelector('#eeg').checked;
      showCovers=document.querySelector('#covers').getAttribute('aria-pressed')==='true';
      canvas.setAttribute('aria-label',showLink
        ? 'EEG harness and signal arrow to the arm support in eight exterior groups'
        : 'Mechanical support in eight exterior groups with the EEG link hidden');
      note.textContent=(showLink?'EEG connected. The arrow shows signal direction. ':'Early assembly. EEG hidden. ')+
        (showCovers?'Covers are proposed. ':'')+
        'Spacing is illustrative. Attachments and disassembly order are unverified.';
      panel.showModal();
      panel.scrollTop=0;
      list.parentElement.scrollTop=0;
      animate(1);
    } catch (error) {
      console.warn('Exploded view unavailable:',error);
      unavailable();
      if (!panel.open) panel.showModal();
    }
  }
  openers.forEach(button=>{
    button.hidden=false;
    button.disabled=false;
    button.addEventListener('click',openStudy);
  });
  panel.querySelector('#split-close').onclick=()=>panel.close();
  panel.onclose=()=>{
    if (panel.open) return;
    cancelAnimationFrame(frame);
    frame=0;
  };
  panel.querySelectorAll('[data-turn]').forEach(button=>{
    button.onclick=()=>turn(Number(button.dataset.turn)*.26,0);
  });
  toggle.onclick=()=>animate(target ? 0 : 1);
  slider.oninput=()=>{
    cancelAnimationFrame(frame);
    frame=0;
    spread=slider.valueAsNumber/100;
    target=spread>=.5 ? 1 : 0;
    refresh();
  };
  motion.addEventListener('change',()=>{ if (motion.matches && frame) animate(target); });
})();
