/* ═══════════════════════════════════════════════════════════
   Hverdagsverktøy — lære-modus: ordforklaring der du leser
   Slås av og på med knappen i toppen (shared/top-chrome.js, 'hvt-laeremodus').
   Knappen står på undersidene, ikke på forsiden og ikke på ordlista.

   Når den er på, får ord fra ordlista (shared/ordliste.js) prikket understrek
   der de står: i introen under tittelen, i feltnavn, tallruter og
   resultatlinjer, i forklaringene og i lovteksten. Et ord merkes én gang per
   blokk (avsnitt, punkt, felt, celle), så ordet du leser alltid kan forklares,
   uten at det samme ordet streker seg under flere ganger i samme avsnitt.
   Pek på ordet (PC), trykk på det (mobil) eller gå dit med tabulator, så vises
   forklaringen i en liten boble med lenke til ordlista.

   Kalkulatorene skriver om teksten når et tall endres. En vakt
   (MutationObserver) ser det og merker den nye teksten like etter.

   Bare på norsk: ordlista finnes bare på norsk ennå. Knappen skjuler seg selv
   på de andre språkene, og merkingen her nekter uansett.

   Ordlista er 100 kB, så ingenting hentes før modusen faktisk slås på. Derfor
   er denne fila bare et skall som top-chrome laster; alt arbeid skjer i pa().
   ═══════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  // Ord som også har en helt vanlig betydning, og som derfor ikke merkes i teksten
  var TVETYDIG = ['lager','unntak','fritak','justering','noter','sone','uttak','import','pendler','beta',
                  'ledd','termin','forfall','gevinst','avkastning','balanse','pant','toll','tap','stiftelse','konkurs',
                  'selvstendig','notert','tariff','frafall','spredning','ideell','kontinuitet','akkord','diett','skjønn',
                  'vederlag','refusjon','markedsverdi','egenandel','hefter','innmat'];
  // Her merkes ordene: hovedinnholdet, og toppen av sida med introen under
  // tittelen (på de fleste sidene står den utenfor <main>).
  var ROTER = 'main,.page-hero';
  // Stengt ute: alt man trykker på (lenker, knapper, felt, faner), overskrifter,
  // brødsmulene, kode og tegninger, og tekst bare skjermleseren får. Et ord inne
  // i en knapp kan ikke selv være en knapp. Regnestykkene (.lrn-f) står også
  // urørt: learn.js setter dem opp ut fra teksten og leser den selv.
  // [data-ord-hopp] stenger ute en hel kloss.
  var HOPP = 'a,button,input,select,option,textarea,summary,h1,h2,h3,h4,h5,h6,code,pre,kbd,svg,canvas,' +
             'script,style,noscript,template,nav,footer,[contenteditable],[aria-hidden="true"],' +
             '[role="button"],[role="link"],[role="tab"],[role="menuitem"],[role="option"],[role="switch"],' +
             '[role="checkbox"],[role="radio"],.sr-only,.visually-hidden,.tabs-wrap,.crumb,.page-title,' +
             '.search-dropdown,#site-search,.lrn-f,.lrn-hwf,hv-ord,[data-ord-hopp]';
  // Blokka et ord hører til: det merkes én gang i hver
  var BLOKK = 'p,li,dd,dt,td,th,label,legend,figcaption,blockquote,caption,div,section,article,aside,header,main';

  var paa = false;        // er lære-modus slått på nå
  var klar = false;       // stil, boble og lyttere er lagt inn (gjøres én gang)
  var lukk = function(){};// klargjor() setter denne til boblens skjul()
  var flytt = function(){};// … og denne til plasser(), som også lukker hvis ordet er borte
  var perForm = null;     // skrivemåte med små bokstaver → ordet i ordlista
  var perId = {};         // id → ordet, lest av boblen
  var RE = null;          // alle skrivemåtene, lengste først
  var vakt = null, vaktTid = 0;

  function sprak(){
    try { if(typeof region !== 'undefined' && region) return region; } catch(e){}
    var l = document.documentElement.getAttribute('lang') || '';
    if(l === 'nb' || l === 'no') return 'no';
    return l || 'no';
  }
  function kanMerke(){
    // Ikke på ordlista selv: der står forklaringen i teksten, og boblen ville
    // bare lenket til sida man allerede er på.
    return sprak() === 'no' && !!window.HVT_ORDLISTE && location.pathname.indexOf('/ordliste/') !== 0;
  }
  function hent(ferdig){
    if(window.HVT_ORDLISTE) return ferdig();
    var s = document.createElement('script');
    // Samme ?v= som i search.js, ellers hentes de 100 kB to ganger
    s.src = '/shared/ordliste.js?v=v541';
    s.async = true;
    s.onload = ferdig;
    s.onerror = function(){ paa = false; };
    document.head.appendChild(s);
  }
  function rx(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  // core.js setter inn usynlige tegn i teksten: ordskjøt (U+2060) etter korte
  // forledd som «mva-» og «SAF-», og hardt mellomrom (U+00A0) foran tall. Uten
  // dette ble «mva-melding», «a-melding» og «SAF-T» aldri funnet.
  function monster(k){ return rx(k).replace(/-/g, '-\\u2060?').replace(/ /g, '[ \\u00a0]'); }
  function nokkel(s){ return s.toLowerCase().replace(/\u2060/g, '').replace(/\u00a0/g, ' '); }

  function bygg(){
    if(RE) return;
    perForm = {};
    var former = [];
    window.HVT_ORDLISTE.forEach(function(o){
      perId[o.id] = o;
      [o.ord.split(/ — | \(/)[0]].concat(o.alias || []).forEach(function(n){
        var k = String(n).trim().toLowerCase();
        if(k.length < 4 || perForm[k] || TVETYDIG.indexOf(k) >= 0) return;
        perForm[k] = o; former.push(k);
      });
    });
    former.sort(function(a, b){ return b.length - a.length; }); // «utsatt skatt» før «skatt»
    RE = new RegExp('(^|[^a-zæøå0-9])(' + former.map(monster).join('|') + ')(ene|en|et|er|ne|a|s)?(?![a-zæøå0-9])', 'gi');
  }

  // Røttene som skal leses. En .page-hero inne i <main> er alt med.
  function roter(){
    var alle = document.querySelectorAll(ROTER), ut = [];
    for(var i = 0; i < alle.length; i++){
      var far = alle[i].parentElement;
      if(!far || !far.closest(ROTER)) ut.push(alle[i]);
    }
    return ut;
  }
  function blokkFor(el){ return el.closest(BLOKK) || el; }
  function godta(n){
    var v = n.nodeValue;
    if(!v || v.length < 4) return NodeFilter.FILTER_REJECT;
    RE.lastIndex = 0;
    if(!RE.test(v)) return NodeFilter.FILTER_REJECT;
    var p = n.parentElement;
    if(!p || p.closest(HOPP)) return NodeFilter.FILTER_REJECT;
    return NodeFilter.FILTER_ACCEPT;
  }
  // I en flex- eller grid-boks blir hver tekstbit en egen boks. Deles en tekst
  // der, får bitene mellomrom (gap) eller spres utover rada. Der merkes et ord
  // bare når det er hele teksten. (-webkit-box er linjekuttet i kortene.)
  // En boks som er skjult akkurat nå (display:none) kan være flex når den vises
  // igjen, så den behandles likt: lovsøket skjuler kapitteletikettene, og uten
  // dette fikk «De viktigste paragrafene» et ekstra mellomrom etter søket.
  function erFlex(el){
    var d = getComputedStyle(el).display;
    return d === 'none' || /flex|grid|box/.test(d);
  }
  // Tegnet rett før (eller etter) tekstnoden, når noden står inntil annen tekst
  // på samme linje. Søket i loven deler ord med <mark>: «kredit» + <mark>fradrag</mark>,
  // og da er «kredit» en del av et lengre ord, ikke et ord for seg.
  // Hevet og senket skrift er alltid et eget ord: «vekstfaktor<sup>antall ganger</sup>».
  function tegnVed(node, forover){
    var n = node, s, t;
    while(!(s = forover ? n.nextSibling : n.previousSibling)){
      n = n.parentNode;
      if(!n || n.nodeType !== 1 || /^SU[PB]$/.test(n.tagName) || getComputedStyle(n).display !== 'inline') return '';
    }
    if(s.nodeType === 3) t = s.nodeValue;
    else if(s.nodeType === 1 && !/^SU[PB]$/.test(s.tagName) && getComputedStyle(s).display === 'inline') t = s.textContent;
    else return '';
    return forover ? t.charAt(0) : t.charAt(t.length - 1);
  }
  // Ordet er hele teksten i boksen: ingen annen tekst i noden eller i tekstnoder
  // rett ved siden av (de ville stått i samme boks).
  function heleTeksten(node, t){
    var v = node.nodeValue, s;
    if(v.slice(0, t.fra).trim() || v.slice(t.fra + t.lengde).trim()) return false;
    for(s = node.previousSibling; s && s.nodeType === 3; s = s.previousSibling) if(s.nodeValue.trim()) return false;
    for(s = node.nextSibling; s && s.nodeType === 3; s = s.nextSibling) if(s.nodeValue.trim()) return false;
    return true;
  }

  function merk(){
    if(!kanMerke()) return 0;
    bygg();
    var rotListe = roter();
    // Ordene som alt er merket, per blokk
    var iBlokk = new Map();
    function settFor(b){ var s = iBlokk.get(b); if(!s){ s = {}; iBlokk.set(b, s); } return s; }
    rotListe.forEach(function(rot){
      var gamle = rot.querySelectorAll('hv-ord');
      for(var i = 0; i < gamle.length; i++) settFor(blokkFor(gamle[i]))[gamle[i].getAttribute('data-ord')] = 1;
    });
    // 1) Finn alle treffene før noe røres, så stilen bare regnes ut én gang
    var jobb = [], flexHer = new Map();
    rotListe.forEach(function(rot){
      var tw = document.createTreeWalker(rot, NodeFilter.SHOW_TEXT, { acceptNode: godta });
      while(tw.nextNode()){
        var node = tw.currentNode, tekst = node.nodeValue, p = node.parentElement;
        var sett = settFor(blokkFor(p)), her = {}, treff = [], m;
        RE.lastIndex = 0;
        while((m = RE.exec(tekst))){
          var o = perForm[nokkel(m[2])];
          if(!o || sett[o.id] || her[o.id]) continue;
          var fra = m.index + m[1].length, lengde = m[2].length + (m[3] || '').length;
          if((fra === 0 && /[a-zæøå]/i.test(tegnVed(node, false))) ||
             (fra + lengde === tekst.length && /[a-zæøå]/i.test(tegnVed(node, true)))) continue;
          her[o.id] = 1;
          treff.push({ o: o, fra: fra, lengde: lengde });
        }
        if(!treff.length) continue;
        if(!flexHer.has(p)) flexHer.set(p, erFlex(p));
        if(flexHer.get(p) && (treff.length > 1 || !heleTeksten(node, treff[0]))) continue;
        treff.forEach(function(t){ sett[t.o.id] = 1; });
        jobb.push({ node: node, treff: treff });
      }
    });
    // 2) Pakk ordene inn, bakfra i hver tekst så posisjonene foran står
    var antall = 0;
    jobb.forEach(function(j){
      for(var i = j.treff.length - 1; i >= 0; i--){
        var t = j.treff[i];
        var ordNode = j.node.splitText(t.fra);
        ordNode.splitText(t.lengde);
        // Eget elementnavn, ikke <span>: sidenes regler for «.rad span» og lignende
        // skal ikke treffe ordene og endre hvordan de ser ut.
        var el = document.createElement('hv-ord');
        el.tabIndex = 0;
        el.setAttribute('role', 'button');
        el.setAttribute('aria-expanded', 'false');
        el.setAttribute('data-ord', t.o.id);
        ordNode.parentNode.replaceChild(el, ordNode);
        el.appendChild(ordNode);
        antall++;
      }
    });
    return antall;
  }

  // Av igjen: innholdet legges tilbake som tekst, og nabobitene smeltes sammen
  // med normalize(). Uten den ville teksten blitt stående i tre stykker, og
  // neste gang modusen slås på ville et ord på tvers av en skjøt ikke bli funnet.
  function avmerk(){
    var merker = document.querySelectorAll('hv-ord');
    var foreldre = [];
    for(var i = 0; i < merker.length; i++){
      var s = merker[i], p = s.parentNode;
      if(!p) continue;
      while(s.firstChild) p.insertBefore(s.firstChild, s);
      p.removeChild(s);
      if(foreldre.indexOf(p) < 0) foreldre.push(p);
    }
    for(var j = 0; j < foreldre.length; j++) foreldre[j].normalize();
  }

  // Vakta: kalkulatorene skriver om tekst når et tall endres, og noen sider
  // bygger innhold etter at de er lastet. Den nye teksten merkes litt etter,
  // høyst hvert 300. ms. Den ser også når noe skjult vises (class, hidden,
  // open, style), så en boks som var skjult under merkingen får ordene sine.
  // Mens merkingen pågår står vakta av, ellers ville den vekket seg selv.
  function vaktPa(){
    if(!window.MutationObserver) return;
    if(!vakt) vakt = new MutationObserver(function(){
      if(paa && !vaktTid) vaktTid = setTimeout(function(){ vaktTid = 0; if(paa) merkMedVakt(); }, 300);
    });
    roter().forEach(function(r){
      vakt.observe(r, { childList: true, characterData: true, subtree: true,
                        attributes: true, attributeFilter: ['class', 'hidden', 'open', 'style'] });
    });
  }
  function vaktAv(){
    if(vakt) vakt.disconnect();
    clearTimeout(vaktTid);
    vaktTid = 0;
  }
  function merkMedVakt(){
    if(!kanMerke()) return 0;
    vaktAv();
    var n = merk();
    vaktPa();
    flytt();   // ordet boblen peker på kan ha blitt skrevet om
    return n;
  }

  function klargjor(){
    if(klar) return;
    klar = true;
    var st = document.createElement('style');
    st.textContent =
      'hv-ord{text-decoration:underline dotted;text-decoration-color:var(--ink3,#888);text-decoration-thickness:1px;text-underline-offset:3px;cursor:help;border-radius:2px}' +
      'hv-ord:focus-visible,hv-ord[aria-expanded="true"]{text-decoration-color:var(--accent-2,currentColor)}' +
      '@media (hover: hover){hv-ord:hover{text-decoration-color:var(--accent-2,currentColor)}}' +
      'hv-ord:focus-visible{outline:2px solid var(--accent-2,currentColor);outline-offset:2px}' +
      '@media print{hv-ord{text-decoration:none}}' +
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
    // apnetAv: 'pek', 'fokus' eller 'trykk' — bare en boble åpnet med trykk lukkes av neste trykk
    var aktiv = null, apnetAv = '', lukkTid = 0, visTid = 0, varApen = null;

    function vis(el, kilde){
      clearTimeout(lukkTid); clearTimeout(visTid);
      if(aktiv && aktiv !== el){ aktiv.setAttribute('aria-expanded', 'false'); aktiv.removeAttribute('aria-describedby'); }
      var o = perId[el.getAttribute('data-ord')];
      if(!o) return;
      if(aktiv !== el || boble.hidden){
        boble.innerHTML = '';
        var t = document.createElement('strong'); t.textContent = o.ord;
        var p = document.createElement('span'); p.textContent = o.tekst;
        var a = document.createElement('a'); a.href = '/ordliste/#' + o.id; a.textContent = 'Les mer i ordlista →';
        boble.appendChild(t); boble.appendChild(p); boble.appendChild(a);
        boble.hidden = false;
      }
      el.setAttribute('aria-expanded', 'true');
      el.setAttribute('aria-describedby', 'hv-ord-boble');
      aktiv = el;
      apnetAv = kilde;
      plasser();
    }
    // Under ordet, eller over hvis det ikke er plass. Lukkes når ordet er rullet
    // ut av syne, eller er borte fordi kalkulatoren skrev teksten på nytt.
    function plasser(){
      if(!aktiv) return;
      if(!aktiv.isConnected){ skjul(); return; }
      var r = aktiv.getBoundingClientRect(), b = boble.getBoundingClientRect();
      if(r.bottom < 0 || r.top > window.innerHeight || (!r.width && !r.height)){ skjul(); return; }
      var venstre = Math.max(12, Math.min(r.left, window.innerWidth - b.width - 12));
      var topp = r.bottom + 8;
      if(topp + b.height > window.innerHeight - 8) topp = Math.max(8, r.top - b.height - 8);
      boble.style.left = venstre + 'px';
      boble.style.top = topp + 'px';
    }
    function skjul(){
      clearTimeout(lukkTid); clearTimeout(visTid);
      boble.hidden = true;
      if(aktiv){ aktiv.setAttribute('aria-expanded', 'false'); aktiv.removeAttribute('aria-describedby'); }
      aktiv = null;
      apnetAv = '';
    }
    function skjulSnart(){ clearTimeout(lukkTid); lukkTid = setTimeout(skjul, 180); }
    lukk = skjul;
    flytt = plasser;

    function ordFra(e){ return e.target && e.target.closest ? e.target.closest('hv-ord') : null; }
    function iBoblen(e){ return !!(e.target && e.target.closest && e.target.closest('#hv-ord-boble')); }

    // Pek (PC): en kort pause før boblen kommer, så den ikke blinker opp når musa
    // bare går over teksten. Står en boble alt åpen, byttes den med en gang.
    document.addEventListener('mouseover', function(e){
      if(!paa) return;
      var el = ordFra(e);
      if(el){
        clearTimeout(lukkTid);
        if(el === aktiv && !boble.hidden) return;
        clearTimeout(visTid);
        if(aktiv && !boble.hidden) vis(el, 'pek');
        else visTid = setTimeout(function(){ vis(el, 'pek'); }, 150);
      }
      else if(iBoblen(e)) clearTimeout(lukkTid);
    });
    document.addEventListener('mouseout', function(e){
      var el = ordFra(e);
      if(el) clearTimeout(visTid);
      if(el || iBoblen(e)) skjulSnart();
    });
    document.addEventListener('focusin', function(e){
      if(!paa) return;
      var el = ordFra(e);
      if(el) vis(el, 'fokus');
      else if(!iBoblen(e)) skjul();
    });
    // Trykk (mobil) og klikk: vis forklaringen, eller lukk den hvis den alt var
    // åpnet med et trykk. Tilstanden leses når fingeren eller knappen går ned:
    // ordet får fokus, og boblen åpnes, før klikket kommer. Uten dette lukket
    // klikket boblen igjen med en gang, så et trykk på telefon viste ingenting.
    document.addEventListener('pointerdown', function(e){
      var el = ordFra(e);
      varApen = el && el === aktiv && !boble.hidden && apnetAv === 'trykk' ? el : null;
    }, true);
    document.addEventListener('click', function(e){
      if(!paa) return;
      var el = ordFra(e);
      if(el){
        // Ordet står i et feltnavn: ikke hopp til feltet eller kryss av boksen
        if(el.closest('label')) e.preventDefault();
        if(varApen === el) skjul(); else vis(el, 'trykk');
        varApen = null;
        return;
      }
      if(!iBoblen(e)) skjul();
    });
    document.addEventListener('keydown', function(e){
      if(e.key === 'Escape' && aktiv){
        var s = aktiv, haddeFokus = document.activeElement === s || boble.contains(document.activeElement);
        skjul();
        if(haddeFokus) s.focus();
      }
      if(!paa) return;
      if((e.key === 'Enter' || e.key === ' ') && e.target.tagName === 'HV-ORD'){ e.preventDefault(); vis(e.target, 'trykk'); }
    });
    // Med fangst, så også rulling inne i en tabell flytter boblen
    window.addEventListener('scroll', plasser, { passive: true, capture: true });
    window.addEventListener('resize', plasser);
  }

  // ── Av og på ──────────────────────────────────────────────
  // ferdig(antall) kalles når ordene er merket, så knappen kan si hvor mange
  // den fant (0 = ingen ord fra ordlista står på denne sida).
  function pa(ferdig){
    if(paa){ if(ferdig) ferdig(document.querySelectorAll('hv-ord').length); return; }
    paa = true;
    hent(function(){
      if(!paa) return;                 // slått av igjen mens ordlista lastet
      klargjor();
      var n = merkMedVakt();
      if(ferdig) ferdig(n);
    });
  }
  function av(){
    if(!paa) return;
    paa = false;
    vaktAv();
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
