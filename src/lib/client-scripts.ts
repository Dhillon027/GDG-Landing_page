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

  /* Page background colour: appears where the pointer moves and follows it, fades when it rests */
  if(!reduce){
    var raf=0,lx=50,ly=40,idle=0;
    var move=function(e){
      lx=e.clientX/innerWidth*100; ly=e.clientY/innerHeight*100;
      d.classList.add('pointer-active');
      clearTimeout(idle); idle=setTimeout(function(){d.classList.remove('pointer-active')},1800);
      if(raf)return;
      raf=requestAnimationFrame(function(){raf=0;
        var x=lx.toFixed(1)+'%',y=ly.toFixed(1)+'%';
        d.style.setProperty('--px',x);d.style.setProperty('--py',y);
        d.style.setProperty('--qx',x);d.style.setProperty('--qy',y);
      });
    };
    addEventListener('pointermove',move,{passive:true});
    addEventListener('pointerdown',move,{passive:true});
    document.documentElement.addEventListener('pointerleave',function(){d.classList.remove('pointer-active')});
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

  /* Hero: blobs drift toward the cursor */
  var hero=document.getElementById('top');
  if(hero){
    var blobs=hero.querySelectorAll('[data-follow]');
    hero.addEventListener('pointermove',function(e){
      var r=hero.getBoundingClientRect();
      var px=(e.clientX-r.left)/r.width-0.5, py=(e.clientY-r.top)/r.height-0.5;
      blobs.forEach(function(b){var k=parseFloat(b.getAttribute('data-follow'));b.style.translate=(px*k)+'px '+(py*k)+'px'});
    });
  }
})();`;
