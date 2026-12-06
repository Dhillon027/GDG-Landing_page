/**
 * Small vanilla-JS enhancements. Kept framework-free so they also work in a plain static preview.
 * Everything degrades gracefully: without JS the page is fully readable (dark theme, no animations).
 */

export const THEME_STORAGE_KEY = "gdgoc-mode";

/** Runs in <head> before paint: sets the theme (no flash) and marks JS as available. */
export const themeInitScript = `(function(){
  var d=document.documentElement;d.classList.add('js');
  var m=null;try{m=localStorage.getItem('${THEME_STORAGE_KEY}')}catch(e){}
  d.setAttribute('data-mode', m==='light'?'light':'dark');
})();`;

/**
 * Theme toggle, scroll reveal, spotlight, tilt and navbar state.
 *
 * In the Next.js app this runs from <Effects /> inside useEffect, i.e. only AFTER React has
 * hydrated, so the classes and styles it adds never cause hydration mismatches.
 * Kept as a plain JS string so the same code can be inlined into a static HTML preview.
 */
export const effectsScript = `(function(){
  if(window.__gdgEffects)return;window.__gdgEffects=true;

  var d=document.documentElement;
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Theme toggle */
  document.querySelectorAll('[data-theme-toggle]').forEach(function(btn){
    btn.addEventListener('click',function(){
      var next=d.getAttribute('data-mode')==='light'?'dark':'light';
      d.classList.add('theme-transition');
      d.setAttribute('data-mode',next);
      try{localStorage.setItem('gdgoc-mode',next)}catch(e){}
      setTimeout(function(){d.classList.remove('theme-transition')},450);
    });
  });

  /* Scroll reveal with automatic stagger inside [data-stagger] groups */
  document.querySelectorAll('[data-stagger]').forEach(function(g){
    var step=parseInt(g.getAttribute('data-stagger')||'90',10);
    Array.prototype.forEach.call(g.querySelectorAll(':scope > [data-reveal]'),function(el,i){el.style.setProperty('--reveal-delay',(i*step)+'ms')});
  });
  var items=document.querySelectorAll('[data-reveal]');
  if(reduce||!('IntersectionObserver' in window)){items.forEach(function(el){el.classList.add('is-visible')})}
  else{
    var io=new IntersectionObserver(function(entries){entries.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-visible');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px',threshold:0.12});
    items.forEach(function(el){io.observe(el)});
  }

  /* Navbar shadow + progress-bar fallback */
  var header=document.querySelector('header');
  var bar=document.querySelector('.scroll-progress');
  var cssTimeline=window.CSS&&CSS.supports&&CSS.supports('animation-timeline: scroll()');
  function onScroll(){
    var y=window.scrollY;
    if(header)header.classList.toggle('is-scrolled',y>8);
    if(bar&&!cssTimeline){var h=d.scrollHeight-innerHeight;bar.style.transform='scaleX('+(h>0?y/h:0)+')'}
  }
  addEventListener('scroll',onScroll,{passive:true});onScroll();

  /* Pointer ripple: soft Google-coloured ripples bloom along the pointer path, expand and fade.
     Nothing is drawn (and no animation loop runs) while the pointer is still. */
  var cv=document.querySelector('.page-bg-ripple');
  if(cv&&!reduce&&cv.getContext){
    var ctx=cv.getContext('2d'),dpr=Math.min(window.devicePixelRatio||1,1.5),W=0,H=0;
    var COLORS=[[66,133,244],[234,67,53],[251,188,4],[52,168,83]];
    var drops=[],ci=0,lastX=null,lastY=null,lastT=0,running=false;
    var size=function(){W=innerWidth;H=innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)};
    size();addEventListener('resize',size);
    var spawn=function(x,y,speed){
      var c=COLORS[ci++%4];
      drops.push({x:x,y:y,c:c,t:performance.now(),life:1700+Math.random()*500,r0:30+Math.min(speed,2)*25,grow:180+Math.min(speed,2)*90});
      if(drops.length>90)drops.shift();
    };
    var frame=function(now){
      ctx.clearRect(0,0,W,H);
      var light=d.getAttribute('data-mode')==='light';
      ctx.globalCompositeOperation=light?'source-over':'lighter';
      for(var k=drops.length-1;k>=0;k--){
        var p=drops[k],t=(now-p.t)/p.life;
        if(t>=1){drops.splice(k,1);continue}
        var e=1-Math.pow(1-t,3);                 /* ease-out expansion */
        var r=p.r0+p.grow*e;
        var a=Math.pow(1-t,2)*(light?0.13:0.3);  /* fade as it spreads */
        var g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
        var rgb=p.c[0]+','+p.c[1]+','+p.c[2];
        g.addColorStop(0,'rgba('+rgb+','+a+')');
        g.addColorStop(0.55,'rgba('+rgb+','+(a*0.45)+')');
        g.addColorStop(1,'rgba('+rgb+',0)');
        ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,r,0,6.2832);ctx.fill();
        /* faint ripple ring */
        ctx.strokeStyle='rgba('+rgb+','+(a*(light?1.2:0.6))+')';ctx.lineWidth=1.2;
        ctx.beginPath();ctx.arc(p.x,p.y,r*0.82,0,6.2832);ctx.stroke();
      }
      if(drops.length){requestAnimationFrame(frame)}else{running=false;ctx.clearRect(0,0,W,H)}
    };
    addEventListener('pointermove',function(ev){
      var x=ev.clientX,y=ev.clientY,now=performance.now();
      if(lastX===null){lastX=x;lastY=y;lastT=now;return}
      var dx=x-lastX,dy=y-lastY,dist=Math.sqrt(dx*dx+dy*dy);
      if(dist<30)return;                          /* spacing between ripples */
      var speed=dist/Math.max(now-lastT,8);       /* px per ms */
      spawn(x,y,speed);lastX=x;lastY=y;lastT=now;
      if(!running){running=true;requestAnimationFrame(frame)}
    },{passive:true});
    document.documentElement.addEventListener('pointerleave',function(){lastX=null});
  }

  if(reduce||!matchMedia('(hover: hover) and (pointer: fine)').matches)return;


  /* Cursor spotlight */
  document.querySelectorAll('[data-spotlight]').forEach(function(el){
    el.addEventListener('pointermove',function(e){
      var r=el.getBoundingClientRect();
      el.style.setProperty('--mx',(e.clientX-r.left)+'px');
      el.style.setProperty('--my',(e.clientY-r.top)+'px');
    });
  });

  /* 3D tilt */
  document.querySelectorAll('[data-tilt]').forEach(function(el){
    var max=parseFloat(el.getAttribute('data-tilt')||'6');
    el.addEventListener('pointermove',function(e){
      var r=el.getBoundingClientRect();
      var px=(e.clientX-r.left)/r.width-0.5, py=(e.clientY-r.top)/r.height-0.5;
      el.style.setProperty('--ry',(px*max*2).toFixed(2)+'deg');
      el.style.setProperty('--rx',(-py*max*2).toFixed(2)+'deg');
    });
    el.addEventListener('pointerleave',function(){el.style.setProperty('--rx','0deg');el.style.setProperty('--ry','0deg')});
  });

})();`;
