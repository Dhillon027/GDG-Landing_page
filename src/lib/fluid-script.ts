/**
 * Pointer "fluid distortion" background: a small WebGL2 stable-fluids simulation
 * (advection, vorticity confinement, pressure projection). Moving the pointer injects
 * velocity and Google-coloured dye; the dye swirls and fades out. Nothing is drawn
 * and no animation loop runs while the pointer is still.
 *
 * Tuning knobs are the constants on the SIM_RES / CURL / DYE_DISSIPATION line.
 * Kept as a plain JS string (String.raw, so escapes survive) so the same code also runs
 * in the single-file static preview. If WebGL2 or float render targets are unavailable,
 * it silently does nothing.
 */
export const fluidScript = String.raw`(function(){
  if(window.__gdgFluid)return;window.__gdgFluid=true;
  var d=document.documentElement;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var canvas=document.querySelector('.page-bg-ripple');
  if(!canvas)return;
  var gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false});
  if(!gl||!gl.getExtension('EXT_color_buffer_float'))return;

  var SIM_RES=128,DYE_RES=512,PRESSURE_ITER=20,CURL=28,VEL_DISSIPATION=0.6,DYE_DISSIPATION=2.2,PRESSURE_KEEP=0.8,SPLAT_FORCE=5200,SPLAT_RADIUS=0.22;
  var COLORS=[[0.26,0.52,0.96],[0.92,0.26,0.21],[0.98,0.74,0.02],[0.20,0.66,0.33]];

  var VS=['#version 300 es','precision highp float;','in vec2 aPosition;','out vec2 vUv,vL,vR,vT,vB;','uniform vec2 texelSize;',
    'void main(){vUv=aPosition*0.5+0.5;vL=vUv-vec2(texelSize.x,0.);vR=vUv+vec2(texelSize.x,0.);vT=vUv+vec2(0.,texelSize.y);vB=vUv-vec2(0.,texelSize.y);gl_Position=vec4(aPosition,0.,1.);}'].join('\n');
  var H='#version 300 es\nprecision highp float;\nprecision highp sampler2D;\nin vec2 vUv,vL,vR,vT,vB;\nout vec4 o;\n';
  var FS={
    splat:H+'uniform sampler2D uTarget;uniform float aspectRatio;uniform vec3 color;uniform vec2 point;uniform float radius;void main(){vec2 p=vUv-point;p.x*=aspectRatio;vec3 s=exp(-dot(p,p)/radius)*color;o=vec4(texture(uTarget,vUv).xyz+s,1.);}',
    advect:H+'uniform sampler2D uVelocity,uSource;uniform vec2 texelSize;uniform float dt,dissipation;void main(){vec2 c=vUv-dt*texture(uVelocity,vUv).xy*texelSize;o=texture(uSource,c)/(1.+dissipation*dt);}',
    divergence:H+'uniform sampler2D uVelocity;void main(){float L=texture(uVelocity,vL).x,R=texture(uVelocity,vR).x,T=texture(uVelocity,vT).y,B=texture(uVelocity,vB).y;vec2 C=texture(uVelocity,vUv).xy;if(vL.x<0.)L=-C.x;if(vR.x>1.)R=-C.x;if(vT.y>1.)T=-C.y;if(vB.y<0.)B=-C.y;o=vec4(0.5*(R-L+T-B),0.,0.,1.);}',
    curl:H+'uniform sampler2D uVelocity;void main(){float L=texture(uVelocity,vL).y,R=texture(uVelocity,vR).y,T=texture(uVelocity,vT).x,B=texture(uVelocity,vB).x;o=vec4(0.5*(R-L-T+B),0.,0.,1.);}',
    vorticity:H+'uniform sampler2D uVelocity,uCurl;uniform float curl,dt;void main(){float L=texture(uCurl,vL).x,R=texture(uCurl,vR).x,T=texture(uCurl,vT).x,B=texture(uCurl,vB).x,C=texture(uCurl,vUv).x;vec2 f=0.5*vec2(abs(T)-abs(B),abs(R)-abs(L));f/=length(f)+0.0001;f*=curl*C;f.y*=-1.;vec2 v=texture(uVelocity,vUv).xy+f*dt;o=vec4(clamp(v,-1000.,1000.),0.,1.);}',
    pressure:H+'uniform sampler2D uPressure,uDivergence;void main(){float L=texture(uPressure,vL).x,R=texture(uPressure,vR).x,T=texture(uPressure,vT).x,B=texture(uPressure,vB).x,div=texture(uDivergence,vUv).x;o=vec4((L+R+B+T-div)*0.25,0.,0.,1.);}',
    gradient:H+'uniform sampler2D uPressure,uVelocity;void main(){float L=texture(uPressure,vL).x,R=texture(uPressure,vR).x,T=texture(uPressure,vT).x,B=texture(uPressure,vB).x;vec2 v=texture(uVelocity,vUv).xy-vec2(R-L,T-B);o=vec4(v,0.,1.);}',
    scale:H+'uniform sampler2D uTexture;uniform float value;void main(){o=value*texture(uTexture,vUv);}',
    display:H+'uniform sampler2D uTexture;uniform float strength;void main(){vec3 c=texture(uTexture,vUv).rgb*strength;float a=clamp(max(c.r,max(c.g,c.b)),0.,1.);o=vec4(min(c,vec3(a)),a);}'
  };

  function compile(type,src){var s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s}
  var vs=compile(gl.VERTEX_SHADER,VS);
  function program(fs){
    var p=gl.createProgram();gl.attachShader(p,vs);gl.attachShader(p,compile(gl.FRAGMENT_SHADER,fs));gl.bindAttribLocation(p,0,'aPosition');gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
    var u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);
    for(var i=0;i<n;i++){var name=gl.getActiveUniform(p,i).name;u[name]=gl.getUniformLocation(p,name)}
    return {p:p,u:u};
  }
  var P;
  try{P={};for(var k in FS)P[k]=program(FS[k])}catch(e){return}

  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,-1,1,1,1,1,-1]),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array([0,1,2,0,2,3]),gl.STATIC_DRAW);
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(0);

  function fbo(w,h){
    var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);
    var f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
    gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    return {t:t,f:f,w:w,h:h,tx:[1/w,1/h],attach:function(id){gl.activeTexture(gl.TEXTURE0+id);gl.bindTexture(gl.TEXTURE_2D,t);return id}};
  }
  function dbl(w,h){var a=fbo(w,h),b=fbo(w,h);return {get read(){return a},get write(){return b},swap:function(){var x=a;a=b;b=x},w:w,h:h,tx:a.tx}}
  function res(r){var ar=gl.drawingBufferWidth/gl.drawingBufferHeight;if(ar<1)ar=1/ar;var mx=Math.round(r*ar),mn=Math.round(r);return gl.drawingBufferWidth>gl.drawingBufferHeight?[mx,mn]:[mn,mx]}

  var vel,dye,divg,curlT,pres;
  function resize(){
    canvas.width=Math.max(1,Math.floor(innerWidth));canvas.height=Math.max(1,Math.floor(innerHeight));
    var s=res(SIM_RES),dr=res(DYE_RES);
    vel=dbl(s[0],s[1]);dye=dbl(dr[0],dr[1]);divg=fbo(s[0],s[1]);curlT=fbo(s[0],s[1]);pres=dbl(s[0],s[1]);
  }
  resize();addEventListener('resize',resize);

  function blit(target){
    if(target){gl.viewport(0,0,target.w,target.h);gl.bindFramebuffer(gl.FRAMEBUFFER,target.f)}
    else{gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
    gl.drawElements(gl.TRIANGLES,6,gl.UNSIGNED_SHORT,0);
  }
  function use(prog,tx){gl.useProgram(prog.p);if(prog.u.texelSize)gl.uniform2f(prog.u.texelSize,tx[0],tx[1]);return prog.u}

  function splat(x,y,dx,dy,c){
    var ar=canvas.width/canvas.height,r=SPLAT_RADIUS/100;if(ar>1)r*=ar;
    var u=use(P.splat,vel.tx);
    gl.uniform1i(u.uTarget,vel.read.attach(0));gl.uniform1f(u.aspectRatio,ar);gl.uniform2f(u.point,x,y);gl.uniform3f(u.color,dx,dy,0);gl.uniform1f(u.radius,r);
    blit(vel.write);vel.swap();
    gl.uniform1i(u.uTarget,dye.read.attach(0));gl.uniform3f(u.color,c[0],c[1],c[2]);
    blit(dye.write);dye.swap();
  }

  function step(dt){
    gl.disable(gl.BLEND);
    var u=use(P.curl,vel.tx);gl.uniform1i(u.uVelocity,vel.read.attach(0));blit(curlT);
    u=use(P.vorticity,vel.tx);gl.uniform1i(u.uVelocity,vel.read.attach(0));gl.uniform1i(u.uCurl,curlT.attach(1));gl.uniform1f(u.curl,CURL);gl.uniform1f(u.dt,dt);blit(vel.write);vel.swap();
    u=use(P.divergence,vel.tx);gl.uniform1i(u.uVelocity,vel.read.attach(0));blit(divg);
    u=use(P.scale,vel.tx);gl.uniform1i(u.uTexture,pres.read.attach(0));gl.uniform1f(u.value,PRESSURE_KEEP);blit(pres.write);pres.swap();
    u=use(P.pressure,vel.tx);gl.uniform1i(u.uDivergence,divg.attach(0));
    for(var i=0;i<PRESSURE_ITER;i++){gl.uniform1i(u.uPressure,pres.read.attach(1));blit(pres.write);pres.swap()}
    u=use(P.gradient,vel.tx);gl.uniform1i(u.uPressure,pres.read.attach(0));gl.uniform1i(u.uVelocity,vel.read.attach(1));blit(vel.write);vel.swap();
    u=use(P.advect,vel.tx);gl.uniform1f(u.dt,dt);
    var v=vel.read.attach(0);gl.uniform1i(u.uVelocity,v);gl.uniform1i(u.uSource,v);gl.uniform1f(u.dissipation,VEL_DISSIPATION);blit(vel.write);vel.swap();
    gl.uniform1i(u.uVelocity,vel.read.attach(0));gl.uniform1i(u.uSource,dye.read.attach(1));gl.uniform1f(u.dissipation,DYE_DISSIPATION);blit(dye.write);dye.swap();
  }

  function render(){
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    var u=use(P.display,[0,0]);gl.uniform1i(u.uTexture,dye.read.attach(0));
    gl.uniform1f(u.strength,d.getAttribute('data-mode')==='light'?0.75:1.0);
    blit(null);
  }

  var running=false,last=0,lastMove=0,ci=0,hue=0,px=null,py=null;
  function loop(now){
    var dt=Math.min((now-last)/1000,0.016667);last=now;
    step(dt);render();
    if(now-lastMove<4500){requestAnimationFrame(loop)}
    else{running=false;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}
  }
  addEventListener('pointermove',function(e){
    var x=e.clientX/innerWidth,y=1-e.clientY/innerHeight;
    if(px===null){px=x;py=y;return}
    var dx=(x-px)*SPLAT_FORCE,dy=(y-py)*SPLAT_FORCE;
    var ar=innerWidth/innerHeight;if(ar<1)dx*=ar;else dy/=ar;
    px=x;py=y;
    if(Math.abs(dx)+Math.abs(dy)<1)return;
    hue+=0.12;var c=COLORS[Math.floor(hue)%4],m=0.12;
    splat(x,y,dx,dy,[c[0]*m,c[1]*m,c[2]*m]);
    lastMove=performance.now();
    if(!running){running=true;last=lastMove;requestAnimationFrame(loop)}
  },{passive:true});
  d.addEventListener('pointerleave',function(){px=null});
})();
`;
