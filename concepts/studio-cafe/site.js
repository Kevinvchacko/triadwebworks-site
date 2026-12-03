(function(){
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches, root=document.documentElement;
  if (reduce) root.classList.add('rm');

  // ---------- Desktop-only: cursor, magnetic buttons, mouse-tilt on photos ----------
  var fine = matchMedia('(pointer: fine)').matches;
  if (fine && !reduce) {
    root.classList.add('has-fine-pointer');
    var dot=document.createElement('div'), ring=document.createElement('div');
    dot.className='cursor-dot'; ring.className='cursor-ring';
    document.body.appendChild(dot); document.body.appendChild(ring);
    var mx=innerWidth/2, my=innerHeight*.35, rx=mx, ry=my;
    setTimeout(function(){ dot.classList.add('on'); ring.classList.add('on'); },350);
    addEventListener('pointermove', function(e){
      mx=e.clientX; my=e.clientY;
      dot.classList.add('on'); ring.classList.add('on');
      var t=e.target.closest('a,button,.arch,.k-item,.sig-row');
      ring.classList.toggle('big', !!t);
    }, {passive:true});
    document.addEventListener('pointerleave', function(){ dot.classList.remove('on'); ring.classList.remove('on'); });

    var heroTilt=document.querySelector('.hero-media'), moonTilt=document.querySelector('.moon-media .art');
    function tick(){
      dot.style.transform='translate3d('+mx+'px,'+my+'px,0)';
      rx += (mx-rx)*.18; ry += (my-ry)*.18;
      ring.style.transform='translate3d('+rx+'px,'+ry+'px,0)';
      var nx=(mx/innerWidth-.5), ny=(my/innerHeight-.5);
      if (heroTilt){ var hr=heroTilt.getBoundingClientRect();
        if (hr.top<innerHeight && hr.bottom>0) heroTilt.style.transform='scale(1.06) translate3d('+(-nx*14).toFixed(1)+'px,'+(-ny*10).toFixed(1)+'px,0)'; }
      if (moonTilt){ var mr=moonTilt.getBoundingClientRect();
        if (mr.top<innerHeight && mr.bottom>0) moonTilt.style.transform='scale(1.05) translate3d('+(-nx*10).toFixed(1)+'px,'+(-ny*8).toFixed(1)+'px,0)'; }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    document.querySelectorAll('.btn').forEach(function(b){
      b.addEventListener('pointermove', function(e){ var r=b.getBoundingClientRect();
        b.style.transform='translate('+((e.clientX-r.left-r.width/2)*.22).toFixed(1)+'px,'+((e.clientY-r.top-r.height/2)*.3).toFixed(1)+'px)'; });
      b.addEventListener('pointerleave', function(){ b.style.transform=''; });
    });
  }

  // Split text
  var ci=0;
  document.querySelectorAll('.hero h1 .w').forEach(function(w){ var t=w.textContent; w.textContent='';
    Array.from(t).forEach(function(c){ var s=document.createElement('span'); s.className='ch'; s.textContent=c===' '?'\u00a0':c; s.style.setProperty('--i',ci++); w.appendChild(s); }); });
  document.querySelectorAll('[data-split]').forEach(function(h){ var txt=h.textContent.trim(); h.setAttribute('aria-label',txt);
    h.innerHTML=txt.split(/\s+/).map(function(w,i){return '<span class="wm" aria-hidden="true"><span style="--i:'+i+'">'+w+'</span></span>'}).join(' '); });
  var st=document.getElementById('statement');
  st.innerHTML=st.textContent.trim().split(/\s+/).map(function(w,i){return '<span class="sw" style="--i:'+i+'">'+w+'</span>'}).join(' ');

  // Loader waits for the hero photo and fonts, so the opening plays in full
  var loader=document.getElementById('loader'), started=false, heroArt=document.getElementById('heroArt');
  function go(){ document.body.classList.add('ready'); }
  function begin(){ if(started) return; started=true;
    if(reduce){ loader.remove(); go(); return; }
    loader.classList.add('lift'); setTimeout(go,300); setTimeout(function(){ loader.remove(); },1100); }
  var imgReady=new Promise(function(r){ var i=new Image(); i.onload=i.onerror=r; i.src='images/art-hero.webp'; });
  // Portrait screens frame the building at the top; landscape keeps it to the right of the headline
  function fitArt(){ var portrait=innerWidth/innerHeight<.95;
    heroArt.setAttribute('viewBox', portrait?'620 -60 916 924':'0 0 1536 864'); heroArt.classList.toggle('hero-portrait', portrait);
    heroArt.setAttribute('preserveAspectRatio', portrait?'xMidYMin meet':'xMaxYMid slice'); }
  fitArt(); addEventListener('resize', fitArt, {passive:true});
  var fontsReady=(document.fonts&&document.fonts.ready)?document.fonts.ready:Promise.resolve();
  Promise.race([Promise.all([fontsReady,imgReady]),new Promise(function(r){setTimeout(r,1800)})]).then(function(){ setTimeout(begin, reduce?0:450); });


  // ---------- Painted artwork: lazy-load paintings, scroll camera ----------
  (function(){
    var arts=[].slice.call(document.querySelectorAll('svg.art'));
    function load(svg){ var im=svg.querySelector('image[data-href]'); if(!im) return;
      im.addEventListener('load', function(){ im.classList.add('ld'); });
      im.setAttribute('href', im.getAttribute('data-href')); im.removeAttribute('data-href');
      setTimeout(function(){ im.classList.add('ld'); }, 2500); }
    // Load paintings as they approach the screen. A plain scroll check backs up IntersectionObserver
    // (some embedded/background browsers never deliver its callbacks), and once the page has settled
    // everything left loads quietly in the background so nothing is ever blank.
    var pending=arts.slice();
    function near(){ var vh=innerHeight;
      pending=pending.filter(function(a){ var r=a.getBoundingClientRect();
        if (r.bottom > -900 && r.top < vh + 900){ load(a); return false; } return true; }); }
    if ('IntersectionObserver' in window){
      var lo=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ load(e.target); lo.unobserve(e.target); pending=pending.filter(function(a){return a!==e.target;}); } }); },{rootMargin:'900px 0px'});
      arts.forEach(function(a){ lo.observe(a); });
    }
    near(); addEventListener('scroll', near, {passive:true}); addEventListener('resize', near, {passive:true});
    addEventListener('load', function(){ setTimeout(function(){ pending.forEach(load); pending=[]; }, 2500); });
    var portal=document.getElementById('portal'), enter=document.getElementById('enterBtn');
    if (enter && portal) enter.addEventListener('pointerenter', function(){ var s=portal.querySelector('svg.art'); if(s) load(s); }, {once:true});
    if (reduce) return;
    // Each scene's camera drifts against the scroll (parallax) and pushes in slightly as it crosses the screen;
    // eased toward its target every frame so it never jitters, at any scroll speed.
    var cams=arts.map(function(a){ return {svg:a, cam:a.querySelector('.cam'), y:0, s:1.08}; });
    function frame(){
      var vh=innerHeight;
      for (var i=0;i<cams.length;i++){ var c=cams[i], r=c.svg.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh+100 || !r.height) continue;
        var p=((r.top + r.height/2) - vh/2) / (vh/2 + r.height/2);   // -1 (above) .. 1 (below)
        var ty=p*5, ts=1.1 - Math.abs(p)*.03;
        c.y += (ty-c.y)*.12; c.s += (ts-c.s)*.12;
        c.cam.style.transform='translateY('+c.y.toFixed(2)+'%) scale('+c.s.toFixed(4)+')';
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();

  // Header state
  var header=document.getElementById('siteHeader');
  new IntersectionObserver(function(es){ header.classList.toggle('solid', !es[0].isIntersecting); }).observe(document.getElementById('topSentinel'));

  // Reveal, tied 1:1 to scroll position - things wipe/light open exactly as fast as you scroll them into view,
  // on any device, at any scroll speed, instead of a single fixed-duration fade that a fast scroll can outrun.
  var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); },{threshold:.2});
  document.querySelectorAll('#sigList,#steps').forEach(function(el){ io.observe(el); });

  function clamp01(v){ return v<0?0:v>1?1:v; }
  function scrollProgress(el, startFrac, endFrac){
    var r=el.getBoundingClientRect(), vh=innerHeight;
    var start=vh*(startFrac==null?.92:startFrac), end=vh*(endFrac==null?.38:endFrac);
    return clamp01((start-r.top)/(start-end));
  }

  var spaceEls = Array.from(document.querySelectorAll('.space')).map(function(sp){
    return { sp:sp, frame:sp.querySelector('.arch-frame'), img:sp.querySelector('.arch-frame .art'),
             line:sp.querySelector('.arch-line'), text:sp.querySelector('.space-text') };
  });
  var kitchenEls = Array.from(document.querySelectorAll('.k-item')).map(function(ki){
    return { el:ki, clip:ki.querySelector('.k-clip'), img:ki.querySelector('.art') };
  });
  var moonEl = { wrap:document.querySelector('.moon'), media:document.querySelector('.moon-media'), copy:document.querySelector('.moon-copy') };
  var visitPhotoEl = document.getElementById('visitPhoto') ? { el:document.getElementById('visitPhoto'), clip:document.querySelector('#visitPhoto .vp-clip') } : null;
  var splitHeads = Array.from(document.querySelectorAll('[data-split]')).map(function(h){
    return { el:h, words:Array.from(h.querySelectorAll('.wm > span')) };
  });
  var statementWords = Array.from(document.querySelectorAll('#statement .sw'));
  var statementEl = document.getElementById('statement');

  function lightWords(words, p){
    var n = words.length; if(!n) return;
    for (var i=0;i<n;i++){
      var wp = clamp01(p*n*1.15 - i);
      words[i].style.transform = 'translateY(' + ((1-wp)*105).toFixed(1) + '%)';
    }
  }
  function litProgress(words, p){
    var n = words.length; if(!n) return;
    for (var i=0;i<n;i++){
      var wp = clamp01(p*n*1.15 - i);
      words[i].style.opacity = (.14 + wp*.86).toFixed(3);
    }
  }

  function revealFrame(){
    if (!reduce){
      spaceEls.forEach(function(s){
        if(!s.frame) return;
        var p = scrollProgress(s.frame, .95, .45);
        s.frame.style.clipPath = 'inset(' + ((1-p)*100).toFixed(1) + '% 0% 0% 0% round 999px 999px 6px 6px)';
        if (s.img) s.img.style.transform = 'scale(' + (1.22 - .22*p).toFixed(3) + ')';
        if (s.line){ s.line.style.opacity = p.toFixed(2); s.line.style.transform = p>.05 ? 'none' : 'translateY(20px)'; }
        if (s.text) s.text.classList.toggle('in', p > .1);
      });
      kitchenEls.forEach(function(k){
        if(!k.clip) return;
        var p = scrollProgress(k.clip, .95, .55);
        k.clip.style.clipPath = 'inset(' + ((1-p)*100).toFixed(1) + '% 0 0 0 round 14px)';
        if (k.img) k.img.style.transform = 'scale(' + (1.18 - .18*p).toFixed(3) + ')';
      });
      if (moonEl.media){
        var mp = scrollProgress(moonEl.media, .95, .3);
        moonEl.media.style.clipPath = 'circle(' + (mp*120).toFixed(1) + '% at 44% 56%)';
        if (moonEl.copy) moonEl.copy.classList.toggle('in', mp > .12);
      }
      if (visitPhotoEl && visitPhotoEl.clip){
        var vp = scrollProgress(visitPhotoEl.el, .95, .5);
        visitPhotoEl.clip.style.clipPath = 'inset(0% 0% ' + ((1-vp)*100).toFixed(1) + '% 0% round 16px)';
      }
      splitHeads.forEach(function(h){
        var p = scrollProgress(h.el, .95, .55);
        lightWords(h.words, p);
      });
      if (statementEl && statementWords.length){
        var sp = scrollProgress(statementEl, 1, .3);
        litProgress(statementWords, sp);
      }
    }
    requestAnimationFrame(revealFrame);
  }
  if (reduce){
    // Reduced motion: skip the loop entirely; the .rm stylesheet rules already show everything fully revealed.
  } else {
    requestAnimationFrame(revealFrame);
  }

  // Step inside: the hall opens through an arch, then you land among the rooms
  var portal=document.getElementById('portal'), entering=false, target=document.getElementById('spaces');
  function land(){ var y=target.getBoundingClientRect().top+scrollY; root.style.scrollBehavior='auto'; scrollTo(0,y); root.style.scrollBehavior=''; }
  document.getElementById('enterBtn').addEventListener('click',function(){
    if(entering) return;
    if(reduce){ land(); return; }
    entering=true; document.body.classList.add('entering');
    requestAnimationFrame(function(){ portal.classList.add('open'); });
    setTimeout(function(){ land(); portal.classList.add('fade'); document.body.classList.remove('entering'); },1500);
    setTimeout(function(){ portal.classList.remove('open','fade'); entering=false; },2400);
  });

  // ---------- Menu ----------
  var MENU = [
   {id:"starters", label:"Starters", subs:[
    {t:"Starters", i:[
     ["French fries / Peri peri fries",["110","130"],"v",0,1,"Plain or peri peri"],
     ["Cheese peri peri French fries",220,"v"],["Crunched peanut cottage cheese",220,"v",1],["Kavipoo malli varuval",150,"v",1],
     ["Mushroom pepperoncino",220,"v",1],["Honey garlic vegetables",220,"v",1],["Lemon and garlic mushroom",280,"v",1],
     ["Baby corn salt and pepper",220,"v"],["Potato shots",100,"v"],["Potato cheese balls",130,"v"],["Veg nuggets",120,"v"],
     ["Fish fingers",280,"n"],["Chicken 1965",220,"n",1],["Chicken 1990",280,"n",1],["Special chicken",260,"n",1],
     ["Honey garlic chicken",260,"n",1],["Chicken nuggets",140,"n"],["Chicken cheese balls",130,"n"],["Supreme crumbs fried chicken",260,"n",1]]},
    {t:"Soups", i:[
     ["Cream of mushroom",160,"v",1],["Tomato basil",120,"v"],["Sweet corn",140,"v"],["Manchow",160,"v",1],["Burnt garlic",120,"v",1],
     ["Egg drop chicken",160,"n",1],["Manchow chicken",170,"n",1],["Cream of chicken",170,"n",1],["Sweet corn chicken",160,"n"],["Burnt garlic chicken",170,"n",1]]},
    {t:"Salads", i:[
     ["Fresh garden salad",160,"v"],["Corn bell pepper salad",160,"v"],["Watermelon salsa",160,"v",1],["Cucumber mint yogurt",130,"v",1],
     ["Greek salad",240,"v"],["Mexican chicken salad",240,"n",1],["Chicken sausage salad",240,"n"],["Oeuf cocktail salad",180,"n",0,0,"Egg"]]}
   ]},
   {id:"mains", label:"Mains", subs:[
    {t:"Rice and gravy", i:[
     ["Thai veg curry with steamed rice",360,"v",0,1],["Thai chicken curry with steamed rice",390,"n",0,1],
     ["Chicken steak",420,"n",0,0,"Mushroom or pepper sauce, butter rice and French fries"]]},
    {t:"Curries and gravies", i:[
     ["Dragon paneer",240,"v"],["Chilli mushroom",200,"v"],["Gobi Manchurian",200,"v"],["Dragon chicken",240,"n"],["Chilli chicken",220,"n"],
     ["Garlic chicken",230,"n"],["Bell pepper chicken",230,"n",1],["Chicken Manchurian",240,"n"],["Special Schezwan chicken",260,"n",1]]},
    {t:"Fried rice", i:[
     ["Veg fried rice",180,"v"],["Curried fried rice",200,"v",1],["Schezwan veg fried rice",200,"v"],["Mushroom rice / Paneer rice",200,"v"],
     ["Schezwan paneer rice",220,"v"],["Schezwan mushroom rice",220,"v"],["Egg fried rice",180,"n"],["Curried egg fried rice",200,"n",1],
     ["Schezwan egg fried rice",200,"n"],["Chicken rice",220,"n"],["Schezwan chicken rice",230,"n"],["Curried chicken fried rice",230,"n",1],["Chicken triple rice",300,"n"]]},
    {t:"Noodles", i:[
     ["Vegetable noodles",180,"v"],["Veg curried noodles",200,"v",1],["Schezwan vegetable noodles",200,"v"],["Mushroom / Paneer noodles",200,"v"],
     ["Schezwan mushroom noodles",220,"v"],["Schezwan paneer noodles",220,"v"],["Egg fried noodles",180,"n"],["Schezwan egg fried noodles",200,"n"],
     ["Egg curried noodles",200,"n",1],["Chicken noodles",220,"n"],["Schezwan chicken noodles",230,"n"],["Curried chicken noodles",230,"n",1]]}
   ]},
   {id:"pizza", label:"Pizza, pasta and burgers", subs:[
    {t:"Pizza", cols:["7 inch","9 inch"], i:[
     ["Classic Margherita",["240","300"],"v"],["Grilled mixed veg",["250","310"],"v"],["Jalapeño mixed veg",["255","315"],"v"],
     ["Peri peri paneer",["270","325"],"v",1],["Roasted mushroom",["275","325"],"v"],["Golden corn",["240","300"],"v"],["Hawaiian buffalo",["250","310"],"v",1],
     ["Tandoori chicken onion",["280","380"],"n",1],["Chicken sausage",["260","360"],"n"],["Chicken pepperoni",["285","385"],"n",1],
     ["BBQ chicken",["270","370"],"n",1],["Hawaiian buffalo chicken",["280","380"],"n",1]]},
    {t:"Pasta", note:"Add veg for ₹20 or non-veg for ₹50.", i:[
     ["Alfredo sauce pasta",220,"v"],["Arrabbiata sauce pasta",220,"n"],["Madras curried pasta",250,"n",1]]},
    {t:"Burgers", i:[
     ["Classic veg burger",170,"v"],["Peri peri paneer burger",190,"v"],["Crispy cottage cheese burger",240,"v",1],
     ["Classic chicken burger",190,"n",1],["Crispy chicken burger",240,"n",1]]},
    {t:"Sandwiches", i:[
     ["Veg grill sandwich",170,"v",1],["Peri peri paneer sandwich",210,"v",1],["Egg grill sandwich",190,"n",1],["Chicken grill sandwich",240,"n",1]]},
    {t:"Toasts", i:[
     ["Chilli garlic toast",140,"v",1],["Egg cheese spice toast",160,"n"],["Hot dog chicken sausage toast",200,"n"]]}
   ]},
   {id:"drinks", label:"Coffee and drinks", subs:[
    {t:"Hot beverages", i:[["Hot chocolate",120,"",1],["Cappuccino",90,""],["Latte",90,""],["Espresso",60,""],["Espresso double shot",90,""]]},
    {t:"Cold beverages", i:[["Cold coffee",120,"",0,1],["Iced tea",70,""]]},
    {t:"Mojitos", i:[["Virgin mojito",99,""],["Watermelon",99,""],["Spicy mango",99,""],["Curaçao blue",99,""],["Green apple",99,""],["Spicy guava",99,""],["Kiwi",99,""]]},
    {t:"Milkshakes", i:[["Mango",140,""],["Vanilla",140,""],["Chocolate",140,""],["Strawberry",140,""],["Butterscotch",140,""]]}
   ]},
   {id:"desserts", label:"Desserts", subs:[
    {t:"Desserts", i:[
     ["Dry cake",60,"",0,0,"Dates, carrot, dry fruits or banana"],["Hazelnut chocolate pastry",160,"",1],["Orange crème brûlée",140,"",1],["Brownie",140,"",1],
     ["Brownie sizzler",220,""],["Brownie with vanilla ice cream",180,""],["Tiramisu",180,"",1],["Cheesecake",160,"",1],["Mango cake",160,"",1],
     ["Biscoff cake",160,""],["Choco lava",90,""],["Donut",60,""],["Cupcake",60,""],["Muffin",80,"",0,0,"Red velvet, vanilla or choco"],["Mousse",80,""]]},
    {t:"Ice cream", i:[["Mango",80,""],["Vanilla",80,""],["Pot kulfi",60,""],["Punjab / Mango kulfi",60,""],["Studio Cafe special ice cream",100,"",1]]},
    {t:"Cookies", cols:["1 pc","100 g","250 g"], i:[
     ["Almond",["20","100","225"],""],["Oats and raisins",["20","100","225"],""],["Peanut butter",["20","100","225"],""],["Choco chip",["20","100","225"],""]]}
   ]},
   {id:"cakes", label:"Celebration cakes", subs:[
    {t:"Classic cakes", cols:["250 g","500 g","1 kg"], note:"Eggless for ₹100 extra per half kg. Call a day ahead for custom orders.", i:[
     ["Mango",["375","550","1000"],""],["Blueberry",["375","550","1000"],""],["Hazelnut",["375","650","1200"],""],["Biscoff",["","650","1200"],""],
     ["White forest",["","500","950"],""],["Black forest",["","500","950"],""],["Butterscotch",["","500","950"],""],["Red velvet",["","550","1000"],""],["Choco truffle",["","650","1200"],""]]}
   ]}
  ];
  var tabsEl=document.getElementById('tabs'), panel=document.getElementById('menuPanel');
  var vegOnly=document.getElementById('vegOnly'), sigOnly=document.getElementById('sigOnly'), current=MENU[0].id;
  function esc(t){return String(t).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  MENU.forEach(function(c){ var b=document.createElement('button'); b.className='tab'; b.type='button'; b.setAttribute('role','tab'); b.id='tab-'+c.id; b.textContent=c.label; b.addEventListener('click',function(){select(c.id)}); tabsEl.appendChild(b); });
  function select(id){ current=id; render(); var t=document.getElementById('tab-'+id); if(t) tabsEl.scrollTo({left:t.offsetLeft-tabsEl.clientWidth/2+t.offsetWidth/2, behavior:reduce?'auto':'smooth'}); }
  function priceHTML(p,cols){ var arr=Array.isArray(p)?p:[p];
    return '<span class="prices">'+arr.map(function(v,k){ var lab=cols?cols[k]+': ':''; return v===''?'<span class="na" aria-label="'+(cols?cols[k]:'')+' not available">–</span>':'<span aria-label="'+lab+'₹'+v+'">₹'+v+'</span>'; }).join('')+'</span>'; }
  function render(){
    Array.prototype.forEach.call(tabsEl.children,function(b){ b.setAttribute('aria-selected', b.id==='tab-'+current?'true':'false'); });
    panel.setAttribute('aria-labelledby','tab-'+current);
    var cat=MENU.filter(function(c){return c.id===current})[0], html='', shown=0, k=0;
    cat.subs.forEach(function(s){
      var items=s.i.filter(function(it){ return !(vegOnly.checked&&it[2]==='n') && !(sigOnly.checked&&!it[3]); });
      if(!items.length) return; shown+=items.length;
      html+='<div class="sub"><div class="sub-head"><h3>'+esc(s.t)+'</h3>'+(s.cols?'<div class="cols" aria-hidden="true">'+s.cols.map(function(c){return '<span>'+c+'</span>'}).join('')+'</div>':'')+'</div><ul class="items">';
      items.forEach(function(it){
        var mark=it[2]==='v'?'<span class="mark veg" role="img" aria-label="Vegetarian"></span>':it[2]==='n'?'<span class="mark non" role="img" aria-label="Non-vegetarian"></span>':'<span class="mark none" aria-hidden="true"></span>';
        html+='<li class="item" style="--d:'+(k++)+'">'+mark+'<span class="name">'+esc(it[0])+(it[3]?' <span class="sig-glyph" role="img" aria-label="Signature">✦</span>':'')+(it[4]?'<span class="fav">Guest favourite</span>':'')+(it[5]?'<small>'+esc(it[5])+'</small>':'')+'</span>'+priceHTML(it[1],s.cols)+'</li>';
      });
      html+='</ul>'+(s.note?'<p class="sub-note">'+esc(s.note)+'</p>':'')+'</div>';
    });
    if(!shown) html='<p class="empty">Nothing here matches those filters. <button type="button" id="clearF">Show everything</button></p>';
    panel.innerHTML=html;
    var cf=document.getElementById('clearF'); if(cf) cf.addEventListener('click',function(){vegOnly.checked=false; sigOnly.checked=false; render();});
  }
  vegOnly.addEventListener('change',render); sigOnly.addEventListener('change',render);
  document.querySelectorAll('[data-jump]').forEach(function(a){ a.addEventListener('click',function(){ select(a.getAttribute('data-jump')); }); });
  render();

  // Open now (IST)
  var now=new Date(), ist=new Date(now.getTime()+now.getTimezoneOffset()*60000+330*60000);
  var day=ist.getDay(), mins=ist.getHours()*60+ist.getMinutes(), openAt=day===4?540:660, isOpen=mins>=openAt&&mins<1380;
  var pill=document.getElementById('openPill'), txt=document.getElementById('openText');
  if(isOpen) txt.textContent='Open now · till 11 PM';
  else { pill.classList.add('closed'); txt.textContent = mins<openAt ? 'Opens today at '+(day===4?'9 AM':'11 AM') : 'Opens tomorrow at '+((day+1)%7===4?'9 AM':'11 AM'); }
  var row=document.querySelector('#hours li[data-d="'+day+'"]'); if(row) row.classList.add('today');
})();
