/* ═══════════════════════════════════════════════════════════
   Hverdagsverktøy — lære-modus: ordforklaring der du leser
   Slås av og på med knappen i toppen (shared/top-chrome.js, 'hvt-laeremodus').
   Når den er på: første gang et ord fra ordlista (shared/ordliste.js) står i
   teksten på sida, får det prikket understrek. Pek på det (PC), trykk på det
   (mobil) eller gå dit med tabulator, så vises forklaringen i en liten boble
   med lenke til ordlista.

   Bare på norsk: ordlista finnes bare på norsk ennå. Knappen skjuler seg selv
   på de andre språkene, og merkingen her nekter uansett.

   Ordlista er 100 kB, så ingenting hentes før modusen faktisk slås på. Derfor
   er denne fila bare et skall som top-chrome laster; alt arbeid skjer i pa().
   ═══════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var MAKS = 25;          // flere understreker enn dette på én side blir støy
  // Ord som også har en helt vanlig betydning, og som derfor ikke merkes i teksten
  var TVETYDIG = ['lager','unntak','fritak','justering','noter','sone','uttak','import','pendler','beta',
                  'ledd','termin','forfall','gevinst','avkastning','balanse','pant','toll','tap','stiftelse','konkurs',
                  'selvstendig','notert','tariff','frafall','spredning','ideell','kontinuitet','akkord','diett','skjønn',
                  'vederlag','refusjon','markedsverdi','egenandel','hefter','innmat'];
  // Positiv liste over blokkene ordene får merkes i: brødtekst, lister, tabellceller,
  // lovsitater og bildetekster. Alt annet er stengt ute — en ny kloss på en side må be
  // om merking, ikke be seg fri fra den. Det holder kalkulatorenes egne <div> og <span>
  // utenfor (tallruter, regnestykkene i .lrn-f, etiketter), der et <span> rundt et ord
  // ikke hører hjemme og koden rundt leser teksten selv.
  var TILLATT = 'p,li,dd,td,th,blockquote,figcaption';
  // Inne i en tillatt blokk er disse likevel stengt: lenketekst, knapper, kode og
  // overskrifter skal stå urørt.
  var HOPP = 'a,button,input,select,textarea,label,h1,h2,h3,h4,h5,h6,summary,dt,code,pre,svg,nav,header,footer,' +
             '.tabs-wrap,.crumb,.page-title,.page-lead,.hv-ord,.search-dropdown,#site-search,[data-ord-hopp]';

  var ordene = {};        // id → ordet, fylt av merk() og lest av boblen
  var paa = false;        // er lære-modus slått på nå
  var klar = false;       // stil, boble og lyttere er lagt inn (gjøres én gang)
  var lukk = function(){};// klargjor() setter denne til boblens skjul()

  function sprak(){
    try { if(typeof region !== 'undefined' && region) return region; } catch(e){}
    var l = document.documentElement.getAttribute('lang') || '';
    if(l === 'nb' || l === 'no') return 'no';
    return l || 'no';
  }
  function hent(ferdig){
    if(window.HVT_ORDLISTE) return ferdig();
    var s = document.createElement('script');
    // Samme ?v= som i search.js, ellers hentes de 100 kB to ganger
    s.src = '/shared/ordliste.js?v=v502';
    s.async = true;
    s.onload = ferdig;
    s.onerror = function(){ paa = false; };
    document.head.appendChild(s);
  }
  function rx(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function merk(){
    var main = document.querySelector('main');
    if(!main || sprak() !== 'no' || !window.HVT_ORDLISTE) return;
    // Ikke på ordlista selv: der står forklaringen i teksten, og boblen ville
    // bare lenket til sida man allerede er på.
    if(location.pathname.indexOf('/ordliste/') === 0) return;
    var perForm = {}, former = [];
    window.HVT_ORDLISTE.forEach(function(o){
      [o.ord.split(/ — | \(/)[0]].concat(o.alias || []).forEach(function(n){
        var k = String(n).trim().toLowerCase();
        if(k.length < 4 || perForm[k] || TVETYDIG.indexOf(k) >= 0) return;
        perForm[k] = o; former.push(k);
      });
    });
    former.sort(function(a, b){ return b.length - a.length; }); // «utsatt skatt» før «skatt»
    var re = new RegExp('(^|[^a-zæøå0-9])(' + former.map(rx).join('|') + ')(ene|en|et|er|ne|a|s)?(?![a-zæøå0-9])', 'i');

    var antall = 0, noder = [];
    ordene = {};
    var tw = document.createTreeWalker(main, NodeFilter.SHOW_TEXT, {
      acceptNode: function(n){
        if(!n.nodeValue || n.nodeValue.length < 4) return NodeFilter.FILTER_REJECT;
        var p = n.parentElement;
        if(!p || !p.closest(TILLATT)) return NodeFilter.FILTER_REJECT;
        if(p.closest(HOPP) || p.closest('[hidden]')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    while(tw.nextNode()) noder.push(tw.currentNode);

    for(var i=0; i<noder.length && antall<MAKS; i++){
      var node = noder[i];
      while(node && antall < MAKS){
        var m = re.exec(node.nodeValue);
        // Hopp over treff på ord som allerede er merket: let videre i resten av teksten
        var start = 0, funnet = null;
        while(m){
          var o = perForm[m[2].toLowerCase()];
          if(o && !ordene[o.id]){ funnet = { m: m, o: o, i: start + m.index + m[1].length }; break; }
          start += m.index + m[0].length;
          m = re.exec(node.nodeValue.slice(start));
        }
        if(!funnet) break;
        var lengde = funnet.m[2].length + (funnet.m[3] || '').length;
        var ordNode = node.splitText(funnet.i);
        node = ordNode.splitText(lengde);
        var span = document.createElement('span');
        span.className = 'hv-ord';
        span.tabIndex = 0;
        span.setAttribute('role', 'button');
        span.setAttribute('aria-expanded', 'false');
        span.setAttribute('data-ord', funnet.o.id);
        ordNode.parentNode.replaceChild(span, ordNode);
        span.appendChild(ordNode);
        ordene[funnet.o.id] = funnet.o;
        antall++;
      }
    }
    return antall;
  }

  // Av igjen: ordet legges tilbake som ren tekst, og nabobitene smeltes sammen
  // med normalize(). Uten den ville teksten blitt stående i tre stykker, og
  // neste gang modusen slås på ville et ord på tvers av en skjøt ikke bli funnet.
  function avmerk(){
    var spans = document.querySelectorAll('.hv-ord');
    var foreldre = [];
    for(var i = 0; i < spans.length; i++){
      var s = spans[i], p = s.parentNode;
      if(!p) continue;
      p.replaceChild(document.createTextNode(s.textContent), s);
      if(foreldre.indexOf(p) < 0) foreldre.push(p);
    }
    for(var j = 0; j < foreldre.length; j++) foreldre[j].normalize();
    ordene = {};
  }

  function klargjor(){
    if(klar) return;
    klar = true;
    var st = document.createElement('style');
    st.textContent =
      '.hv-ord{text-decoration:underline dotted;text-decoration-color:var(--ink3,#888);text-decoration-thickness:1px;text-underline-offset:3px;cursor:help;border-radius:2px}' +
      '.hv-ord:focus-visible,.hv-ord[aria-expanded="true"]{text-decoration-color:var(--accent-2,currentColor)}' +
      '@media (hover: hover){.hv-ord:hover{text-decoration-color:var(--accent-2,currentColor)}}' +
      '.hv-ord:focus-visible{outline:2px solid var(--accent-2,currentColor);outline-offset:2px}' +
      '#hv-ord-boble{position:fixed;z-index:9999;max-width:min(320px,calc(100vw - 24px));padding:11px 13px;' +
        'background:var(--surface,#fff);color:var(--ink2,#333);border:1px solid var(--line,#ccc);border-radius:8px;' +
        'box-shadow:0 8px 24px rgba(0,0,0,.28);font:400 13.5px/1.5 var(--font-sans,system-ui,sans-serif)}' +
      '#hv-ord-boble[hidden]{display:none}' +
      '#hv-ord-boble strong{display:block;color:var(--ink,#111);font-weight:600;margin-bottom:3px}' +
      '#hv-ord-boble span{display:block}' +
      '#hv-ord-boble a{display:inline-block;margin-top:6px;color:var(--accent-2,inherit);text-decoration:none;border-bottom:1px solid var(--line-warm,currentColor)}';
    document.head.appendChild(st);

    var boble = document.createElement('div');
    boble.id = 'hv-ord-boble';
    boble.setAttribute('role', 'tooltip');
    boble.hidden = true;
    document.body.appendChild(boble);
    var aktiv = null, lukkTid = 0;

    function vis(span){
      clearTimeout(lukkTid);
      if(aktiv && aktiv !== span) aktiv.setAttribute('aria-expanded', 'false');
      var o = ordene[span.getAttribute('data-ord')];
      if(!o) return;
      boble.innerHTML = '';
      var t = document.createElement('strong'); t.textContent = o.ord;
      var p = document.createElement('span'); p.textContent = o.tekst;
      var a = document.createElement('a'); a.href = '/ordliste/#' + o.id; a.textContent = 'Les mer i ordlista →';
      boble.appendChild(t); boble.appendChild(p); boble.appendChild(a);
      boble.hidden = false;
      span.setAttribute('aria-expanded', 'true');
      span.setAttribute('aria-describedby', 'hv-ord-boble');
      aktiv = span;
      plasser();
    }
    // Under ordet, eller over hvis det ikke er plass. Lukkes når ordet er rullet ut av syne.
    function plasser(){
      if(!aktiv) return;
      var r = aktiv.getBoundingClientRect(), b = boble.getBoundingClientRect();
      if(r.bottom < 0 || r.top > window.innerHeight){ skjul(); return; }
      var venstre = Math.max(12, Math.min(r.left, window.innerWidth - b.width - 12));
      var topp = r.bottom + 8;
      if(topp + b.height > window.innerHeight - 8) topp = Math.max(8, r.top - b.height - 8);
      boble.style.left = venstre + 'px';
      boble.style.top = topp + 'px';
    }
    function skjul(){
      boble.hidden = true;
      if(aktiv){ aktiv.setAttribute('aria-expanded', 'false'); aktiv.removeAttribute('aria-describedby'); }
      aktiv = null;
    }
    function skjulSnart(){ clearTimeout(lukkTid); lukkTid = setTimeout(skjul, 180); }
    lukk = skjul;

    document.addEventListener('mouseover', function(e){
      if(!paa) return;
      var s = e.target.closest && e.target.closest('.hv-ord');
      if(s) vis(s);
      else if(e.target.closest && e.target.closest('#hv-ord-boble')) clearTimeout(lukkTid);
    });
    document.addEventListener('mouseout', function(e){
      if(e.target.closest && (e.target.closest('.hv-ord') || e.target.closest('#hv-ord-boble'))) skjulSnart();
    });
    document.addEventListener('focusin', function(e){
      if(!paa) return;
      var s = e.target.closest && e.target.closest('.hv-ord');
      if(s) vis(s);
      else if(!(e.target.closest && e.target.closest('#hv-ord-boble'))) skjul();
    });
    // Trykk (mobil) eller klikk: vis, eller lukk hvis den samme alt er åpen
    document.addEventListener('click', function(e){
      if(!paa) return;
      var s = e.target.closest && e.target.closest('.hv-ord');
      if(s){ if(aktiv === s && !boble.hidden) skjul(); else vis(s); return; }
      if(!(e.target.closest && e.target.closest('#hv-ord-boble'))) skjul();
    });
    document.addEventListener('keydown', function(e){
      if(e.key === 'Escape' && aktiv){ var s = aktiv; skjul(); s.focus(); }
      if(!paa) return;
      if((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('hv-ord')){ e.preventDefault(); vis(e.target); }
    });
    window.addEventListener('scroll', plasser, { passive: true });
    window.addEventListener('resize', plasser);
  }

  // ── Av og på ──────────────────────────────────────────────
  // ferdig(antall) kalles når ordene er merket, så knappen kan si hvor mange
  // den fant (0 = ingen ord fra ordlista står på denne sida).
  function pa(ferdig){
    if(paa){ if(ferdig) ferdig(Object.keys(ordene).length); return; }
    paa = true;
    hent(function(){
      if(!paa) return;                 // slått av igjen mens ordlista lastet
      klargjor();
      var n = merk() || 0;
      if(ferdig) ferdig(n);
    });
  }
  function av(){
    if(!paa) return;
    paa = false;
    lukk();
    avmerk();
  }

  window.hvOrd = {
    pa: pa,
    av: av,
    erPa: function(){ return paa; },
    // Ordlista finnes bare på norsk; knappen spør om dette før den viser seg
    kanBrukes: function(){ return sprak() === 'no'; }
  };
})();
