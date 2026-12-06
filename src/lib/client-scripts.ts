/**
 * Small vanilla-JS enhancements, inlined into the page by app/layout.tsx.
 * Kept framework-free so they run before React and work on a plain static export.
 * Everything degrades gracefully: without JS the page is fully readable (dark theme, no animations).
 */

export const THEME_STORAGE_KEY = "gdgoc-mode";

/** Runs in <head> before paint: sets the theme (no flash) and marks JS as available. */
export const themeInitScript = `(function(){
  var d=document.documentElement;d.classList.add('js');
  var m=null;try{m=localStorage.getItem('${THEME_STORAGE_KEY}')}catch(e){}
  d.setAttribute('data-mode', m==='light'?'light':'dark');
})();`;

/** Runs at the end of <body>: theme toggle, scroll reveal, spotlight, tilt, navbar state. */
export const effectsScript = `(function(){
  var d=document.documentElement;
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Theme toggle */
  document.querySelectorAll('[data-theme-toggle]').forEach(function(btn){
    btn.addEventListener('click',function(){
      var next=d.getAttribute('data-mode')==='light'?'dark':'light';
      d.classList.add('theme-transition');
      d.setAttribute('data-mode',next);
      try{localStorage.setItem('${THEME_STORAGE_KEY}',next)}catch(e){}
      document.querySelectorAll('[data-theme-toggle]').forEach(function(b){b.setAttribute('aria-label','Switch to '+(next==='light'?'dark':'light')+' mode')});
      setTimeout(function(){d.classList.remove('theme-transition')},450);
    });
  });
  var cur=d.getAttribute('data-mode');
  document.querySelectorAll('[data-theme-toggle]').forEach(function(b){b.setAttribute('aria-label','Switch to '+(cur==='light'?'dark':'light')+' mode')});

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
