/* Hverdagsverktøy — top chrome: theme menu, language menu, ⌘K hint.
   Loaded after site-shell.js. Mirrors the feature surface of hverdagsverktoy.com
   so handoff to Claude Code is unambiguous.

   USAGE  Auto-runs on DOMContentLoaded. Reads <html data-theme="…">,
          persists theme via localStorage('hvt-theme'). Language defers to
          core.js (setRegion → 'hvt-lang') so the real i18n re-render fires.
          To disable per-page: <body data-no-topchrome>.
   ─────────────────────────────────────────────────────────────── */
(function(){
  'use strict';

  // ── State / persistence ──────────────────────────────
  // Each theme carries a tiny palette for the menu preview tile so users see
  // the actual mood of the theme (bg + ink + accent), not just one swatch.
  // `accent` er en speiling av --accent i shared/themes.css og må endres i
  // samme slengen som den — ellers viser prikken i menyen en annen farge
  // enn temaet faktisk gir. Unntaket er de fire lov-undersidene
  // (lov/{aksjelov,bokforingslov,mvalov,skattelov}), som laster denne fila
  // men ikke themes.css: de har sin egen palett inline og faller derfor
  // utenfor speilingen — det kan ikke rettes herfra.
  var THEMES = [
    {k:'dark',    l:'Mørk-blå',  group:'dark',  sub:'Kjølig natt',        pv:{bg:'#141a2c', ink:'#e9edf4', accent:'#7f9ad6'}},
    {k:'carbon',  l:'Carbon',    group:'dark',  sub:'Bek og messing',     pv:{bg:'#0f0e0d', ink:'#ecebe7', accent:'#c58e5a'}},
    {k:'nordlys', l:'Nordlys',   group:'dark',  sub:'Aurora over fjord',  pv:{bg:'#0c1416', ink:'#e6f0ec', accent:'#4ec9a0'}},
    {k:'bw',      l:'Sort/hvit', group:'dark',  sub:'Høy kontrast',       pv:{bg:'#0a0a0a', ink:'#fafafa', accent:'#fafafa'}},
    {k:'disco',   l:'Kosmisk',   group:'dark',  sub:'Nebula i neon',      pv:{bg:'#161226', ink:'#f0e6ff', accent:'#ec3a9a'}},
    {k:'frost',   l:'Frost',     group:'light', sub:'Lys morgen',         pv:{bg:'#f7f9fc', ink:'#0f172a', accent:'#4f5fe5'}},
    {k:'glass',   l:'Glass',     group:'light', sub:'Glass og dis',       pv:{bg:'#e8edf6', ink:'#1a1a2e', accent:'#4151f2'}},
    {k:'pink',    l:'Rosa',      group:'light', sub:'Mykt blush',         pv:{bg:'#fffbfc', ink:'#3a2030', accent:'#bd3a5e'}},
    {k:'hendrix', l:'Hendrix',   group:'light', sub:'Fillmore-plakat',    pv:{bg:'#fdf0d9', ink:'#2b0b3f', accent:'#c40e76'}},
    {k:'messing', l:'Messing',   group:'light', sub:'Varmt metall',       pv:{bg:'#d8ad7e', ink:'#1a1714', accent:'#523310'}}
  ];
  // `hidden:true` tar språket ut av velgeren uten å fjerne koden: språkfila
  // ligger der fortsatt. ?lang=<kode> velger bare språket (core.js lagrer det i
  // 'hvt-lang'); det finnes ingen /<kode>/-mapper å sende brukeren til.
  // Skjult 2026-08-09 fordi oversettelsene der lå for langt bak til å vises.
  var LANGS = [
    {k:'no', l:'Norsk',       flag:'no', group:'main'},
    {k:'en', l:'English',     flag:'gb', group:'main'},
    {k:'pl', l:'Polski',      flag:'pl', group:'norway'},
    {k:'uk', l:'Українська',  flag:'ua', group:'norway'},
    {k:'ar', l:'العربية',     flag:'sa', group:'norway'},
    {k:'lt', l:'Lietuvių',    flag:'lt', group:'norway', hidden:true},
    {k:'so', l:'Soomaali',    flag:'so', group:'norway', hidden:true},
    {k:'ti', l:'ትግርኛ',       flag:'er', group:'norway', hidden:true},
    {k:'zh', l:'中文',         flag:'cn', group:'intl',   hidden:true},
    {k:'fr', l:'Français',    flag:'fr', group:'intl'}
  ];
  function langGroup(g){ return LANGS.filter(function(x){ return x.group===g && !x.hidden; }); }

  function getStored(k, fb){ try{ return localStorage.getItem(k) || fb; }catch(e){ return fb; } }
  function setStored(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }

  // True when this document is loaded inside an iframe (i.e. parent ≠ self).
  var IN_IFRAME = (function(){ try{ return window.parent && window.parent !== window; }catch(e){ return false; } })();

  function broadcastTheme(t){
    // Push theme down into any embedded calculators on this page.
    var frames = document.querySelectorAll('iframe');
    for (var i=0; i<frames.length; i++){
      try{ frames[i].contentWindow.postMessage({type:'__hv_theme', theme:t}, '*'); }catch(_e){}
    }
  }

  // Bare temanavn som finnes i THEMES godtas (stopper fremmede verdier fra meldinger og lagring).
  function isTheme(t){ return typeof t === 'string' && THEMES.some(function(x){ return x.k === t; }); }

  function applyTheme(t, opts){
    if (!isTheme(t)) return;
    document.documentElement.setAttribute('data-theme', t);
    // Temaet lagres bare når brukeren selv velger i menyen (persist), ikke ved hver
    // last: da kan standardtemaet byttes senere uten å overstyre et ekte valg.
    // hvt-theme-valgt skiller en lagret 'carbon' som brukeren valgte, fra en som
    // bare ble lagret fordi Carbon var standard før 2026-11-27 (se hodeskriptet).
    if (opts && opts.persist){ setStored('hvt-theme', t); setStored('hvt-theme-valgt', '1'); }
    broadcastTheme(t);
  }
  function applyLang(l){
    // Lære-modus-knappen hører bare hjemme på norsk; den får beskjed før
    // setRegion, siden `region` er satt først inne i den.
    try { if(typeof window.hvtLaereSync === 'function') window.hvtLaereSync(l); } catch(_e){}
    // core.js owns the real i18n pipeline: setRegion persists 'hvt-lang',
    // loads the language file, flips dir/lang, rebuilds search and re-renders
    // every translated string. This picker was cosmetic until now (the design
    // handoff left "translation copy is the next step") — so delegate to it.
    if (typeof window.setRegion === 'function'){ window.setRegion(l); return; }
    // Fallback if core.js isn't on the page: flip lang + persist for next load.
    document.documentElement.setAttribute('lang', l === 'no' ? 'nb' : l);
    setStored('hvt-lang', l);
  }

  // Apply persisted theme ASAP (idempotent — html may already have it).
  // Inside an iframe, defer to whatever the parent broadcasts — don't read
  // localStorage (the embed may have been opened separately with a stale theme).
  // Ukjent verdi (fra lagring eller hodeskriptet) faller tilbake til dark (Mørk-blå).
  // En lagret 'carbon' uten hvt-theme-valgt er fra da Carbon var standard: den
  // brukes ikke (samme regel som hodeskriptet på hver side).
  (function(){
    var s = getStored('hvt-theme', '');
    if (s === 'carbon' && !getStored('hvt-theme-valgt', '')) s = '';
    var t = IN_IFRAME
      ? (document.documentElement.getAttribute('data-theme') || 'dark')
      : (s || document.documentElement.getAttribute('data-theme') || 'dark');
    applyTheme(isTheme(t) ? t : 'dark');
  })();

  // Receive theme pushes from a host page (Subpage Preview etc.).
  // Bare meldinger fra samme opphav (egen side/ramme) godtas.
  window.addEventListener('message', function(ev){
    if (!ev || ev.origin !== location.origin) return;
    var d = ev.data;
    if (!d || typeof d !== 'object') return;
    if (d.type === '__hv_theme' && isTheme(d.theme)){
      applyTheme(d.theme);
    }
  });

  // If we're in an iframe, ask the parent for its current theme on boot so
  // freshly-mounted embeds match without waiting for the user to re-pick.
  if (IN_IFRAME){
    try{ window.parent.postMessage({type:'__hv_theme_request'}, '*'); }catch(_e){}
  }
  // Host side: when a child asks, reply with our current theme.
  window.addEventListener('message', function(ev){
    if (!ev || ev.origin !== location.origin) return;
    var d = ev.data;
    if (!d || d.type !== '__hv_theme_request') return;
    var t = document.documentElement.getAttribute('data-theme') || 'dark';
    try{ ev.source && ev.source.postMessage({type:'__hv_theme', theme:t}, '*'); }catch(_e){}
  });

  // Also push to iframes added after page load (focus modal opens lazily).
  var __frameObs = new MutationObserver(function(records){
    var t = document.documentElement.getAttribute('data-theme') || 'dark';
    for (var i=0;i<records.length;i++){
      var added = records[i].addedNodes;
      for (var j=0; added && j<added.length; j++){
        var n = added[j];
        if (!n || n.nodeType !== 1) continue;
        var fs = n.tagName === 'IFRAME' ? [n] : n.querySelectorAll ? n.querySelectorAll('iframe') : [];
        for (var k=0; k<fs.length; k++){
          (function(f){
            f.addEventListener('load', function(){
              try{ f.contentWindow.postMessage({type:'__hv_theme', theme:t}, '*'); }catch(_e){}
            });
          })(fs[k]);
        }
      }
    }
  });
  if (document.documentElement) __frameObs.observe(document.documentElement, {childList:true, subtree:true});

  // ── Style injection ──────────────────────────────────
  var css = `
  .tc-actions{display:flex;align-items:center;gap:14px;margin-left:auto;position:relative}
  .tc-btn{display:inline-flex;align-items:center;gap:8px;
    background:transparent;border:0;
    color:var(--ink3);padding:5px 0;border-radius:0;
    font:500 12px/1 var(--font-sans);letter-spacing:0;cursor:pointer;
    transition:color .18s var(--ease)}
  .tc-btn:hover,.tc-btn[aria-expanded="true"]{color:var(--ink)}
  .tc-btn .swatch{width:10px;height:10px;border-radius:50%;
    background:var(--accent);box-shadow:inset 0 0 0 1px rgba(0,0,0,.15);
    transition:transform .18s var(--ease)}
  @media(hover:hover){.tc-btn:hover .swatch{transform:scale(1.15)}}
  .tc-btn .flag{width:16px;height:11px;border-radius:1.5px;overflow:hidden;
    box-shadow:0 0 0 1px rgba(0,0,0,.15);flex-shrink:0;
    transition:transform .18s var(--ease)}
  @media(hover:hover){.tc-btn:hover .flag{transform:scale(1.06)}}
  .tc-btn .flag img{width:100%;height:100%;display:block;object-fit:cover}
  /* Nedtellingsknappen (lagTimerKnapp). Stilen står her, ikke i timer.js, fordi
     knappen vises før timer.js er hentet. Den låner .tc-btn, som tema- og språkknappen. */
  .tmr-navwrap{position:relative;display:inline-flex}
  .tmr-navbtn svg{width:13px;height:13px;flex:0 0 auto;color:var(--ink3);transition:color .18s ease}
  .tmr-navtxt{font-variant-numeric:tabular-nums lining-nums}
  .tmr-navbtn.is-live{color:var(--ink)}
  .tmr-navbtn.is-live svg{color:var(--accent)}
  @media(hover:hover){.tmr-navbtn:hover svg{color:var(--accent)}}
  @media(max-width:480px){.tmr-navtxt{display:none}}
  .tc-btn .chev{opacity:.45;transition:transform .2s var(--ease),opacity .18s var(--ease)}
  .tc-btn:hover .chev,.tc-btn[aria-expanded="true"] .chev{opacity:.8}
  .tc-btn[aria-expanded="true"] .chev{transform:rotate(180deg)}
  /* Lære-modus: av/på-knappen for ordforklaringene (shared/ordforklaring.js).
     Ikonet er en oppslått bok, og teksten faller bort på smal skjerm som på
     tema og språk. På-tilstanden vises med aksentfarge, samme grep som
     dempeknappen i nedtellingen — aldri farge alene: aria-pressed bærer
     tilstanden for skjermlesere. */
  .tc-learn[hidden]{display:none}
  .tc-learn .tc-learn-ico{width:15px;height:15px;flex-shrink:0;
    transition:transform .18s var(--ease)}
  @media(hover:hover){.tc-learn:hover .tc-learn-ico{transform:scale(1.08)}}
  .tc-learn[aria-pressed="true"]{color:var(--accent)}
  /* Keyboard focus — visible accent ring on triggers and menu rows
     (mouse clicks use :focus-visible's UA heuristics → no ring on click). */
  .tc-btn:focus-visible{outline:2px solid var(--accent);outline-offset:4px;
    border-radius:4px;color:var(--ink)}
  .tc-menu a:focus-visible{outline:2px solid var(--accent);outline-offset:-2px;
    background:color-mix(in srgb, var(--ink) 7%, transparent);color:var(--ink)}
  .tc-divider{width:1px;height:14px;background:var(--line);opacity:.6}
  .tc-kbd{display:inline-flex;align-items:center;gap:3px;
    color:var(--ink3);font:500 10.5px/1 var(--font-sans);
    padding:0;cursor:pointer;opacity:.7;transition:opacity .18s var(--ease)}
  .tc-kbd:hover{opacity:1;color:var(--ink2)}
  .tc-kbd kbd{font:500 10.5px/1 var(--font-mono);color:inherit;
    background:transparent;border:0;padding:0}
  /* Glass er det ene temaet med halvgjennomsiktig --surface (hvit .62). Et
     flytende panel må være ugjennomsiktig for å være lesbart — menyen har
     ingen backdrop-filter, så med --surface leser sideinnholdet rett gjennom
     menyteksten. --menu-bg (shared/themes.css) er tokenet som bærer dette;
     fallbacken til --surface holder de åtte andre temaene — og sider som ikke
     definerer --menu-bg — uendret. */
  .tc-menu{position:absolute;top:calc(100% + 10px);inset-inline-end:0;min-width:212px;
    background:var(--menu-bg,var(--surface));border:1px solid var(--line-2);border-radius:8px;
    padding:4px;
    box-shadow:0 1px 0 rgba(255,255,255,.04) inset,
               0 24px 60px -12px rgba(0,0,0,.55),
               0 8px 20px -8px rgba(0,0,0,.4);
    opacity:0;visibility:hidden;transform:translateY(-4px) scale(.985);
    transform-origin:top right;
    /* On close, delay the visibility flip by .16s so the menu stays visible
       through the opacity/transform fade-out. On open (.open below) it flips
       instantly so rows are immediately focusable for keyboard users. */
    transition:opacity .16s var(--ease),transform .18s var(--ease),visibility 0s linear .16s;
    z-index:60}
  .tc-menu.open{opacity:1;visibility:visible;transform:translateY(0) scale(1);
    transition:opacity .16s var(--ease),transform .18s var(--ease),visibility 0s}
  /* Section labels — inline divider rule, no big borders, no caps shouting */
  .tc-menu h5{font:500 10.5px/1 var(--font-sans);letter-spacing:.02em;
    text-transform:none;color:var(--ink4);
    margin:10px 10px 4px;padding:0;border:0;opacity:1}
  .tc-menu h5:first-child{margin-top:6px}
  .tc-menu a{position:relative;display:flex;align-items:center;gap:10px;
    padding:7px 10px;
    border-radius:5px;text-decoration:none;color:var(--ink2);
    font:500 13px/1 var(--font-sans);
    transition:background .15s var(--ease),color .15s var(--ease);
    cursor:pointer}
  .tc-menu a:hover{background:color-mix(in srgb, var(--ink) 6%, transparent);
    color:var(--ink)}
  .tc-menu a.current{color:var(--ink)}
  /* Current marker — small accent dot, sits on the trailing edge */
  .tc-menu a.current::after{content:"";margin-left:auto;flex-shrink:0;
    width:5px;height:5px;border-radius:50%;background:var(--accent)}
  .tc-menu .swatch{width:16px;height:16px;border-radius:4px;flex-shrink:0;
    box-shadow:inset 0 0 0 1px rgba(0,0,0,.25);
    transition:transform .2s var(--ease)}
  /* Flags — flat, no drop shadow, hairline boundary only */
  .tc-menu .flag{width:18px;height:13px;border-radius:2px;overflow:hidden;
    box-shadow:inset 0 0 0 1px rgba(0,0,0,.18);
    flex-shrink:0}
  .tc-menu .flag img{width:100%;height:100%;display:block;object-fit:cover}
  /* static + tc-actions:relative → begge dropdown-menyene anker til klyngens høyre kant (symmetrisk flush-right) */
  .tc-wrap{position:static}

  /* ── Theme menu — refined: wider, mini-card preview per row ── */
  .tc-theme-menu{min-width:268px;padding:5px}
  .tc-theme-menu .tc-group{padding:0}
  .tc-theme-menu .tc-group + .tc-group{margin-top:2px;
    padding-top:5px;
    border-top:1px solid var(--line)}
  .tc-theme-menu h5{display:flex;align-items:center;gap:8px;
    font:500 9.5px/1 var(--font-sans);letter-spacing:.14em;
    text-transform:uppercase;color:var(--ink4);
    margin:6px 10px 6px;padding:0;border:0}
  .tc-theme-menu h5 .tc-rule{flex:1;height:1px;background:var(--line);
    display:block}
  .tc-theme-menu a{position:relative;display:flex;align-items:center;
    gap:11px;padding:7px 9px;border-radius:6px;
    transition:background .15s var(--ease),color .15s var(--ease)}
  .tc-theme-menu a:hover{background:color-mix(in srgb, var(--ink) 5%, transparent)}
  .tc-theme-menu a.current{background:color-mix(in srgb, var(--accent) 9%, transparent)}
  .tc-theme-menu a.current:hover{background:color-mix(in srgb, var(--accent) 14%, transparent)}
  /* Suppress the generic ::after dot on theme-menu rows — we use a checkmark */
  .tc-theme-menu a.current::after{display:none}

  /* Mini preview tile — a tiny mockup of the actual theme */
  .tc-theme-menu .tc-pv{position:relative;flex-shrink:0;
    width:38px;height:26px;border-radius:5px;overflow:hidden;
    box-shadow:inset 0 0 0 1px rgba(0,0,0,.18),
               inset 0 0 0 1.5px rgba(255,255,255,.04);
    padding:6px 6px 0;display:flex;flex-direction:column;gap:3px;
    transition:transform .2s var(--ease)}
  @media(hover:hover){.tc-theme-menu a:hover .tc-pv{transform:scale(1.04)}}
  .tc-theme-menu .tc-pv-bar{display:block;height:2px;border-radius:1px;
    width:60%;opacity:.85}
  .tc-theme-menu .tc-pv-bar-short{width:38%;opacity:.45}
  .tc-theme-menu .tc-pv-dot{position:absolute;bottom:4px;right:4px;
    width:6px;height:6px;border-radius:50%;
    box-shadow:0 0 0 1.5px rgba(0,0,0,.18)}

  /* Two-line label */
  .tc-theme-menu .tc-row-text{display:flex;flex-direction:column;gap:3px;
    min-width:0;flex:1}
  .tc-theme-menu .tc-row-name{font:500 13px/1 var(--font-sans);color:var(--ink);
    letter-spacing:-.005em}
  .tc-theme-menu .tc-row-sub{font:400 10.5px/1 var(--font-sans);color:var(--ink3);
    letter-spacing:.01em}

  /* Checkmark — only shown on current */
  .tc-theme-menu .tc-check{opacity:0;color:var(--accent);flex-shrink:0;
    transition:opacity .15s var(--ease)}
  .tc-theme-menu a.current .tc-check{opacity:1}

  /* Per-theme swatch colors for the picker preview.
     Verdiene er speilinger av --accent i shared/themes.css: de flate
     swatchene ER --accent, gradientene starter på --accent og fortsetter i
     temaets egne tokens (--accent-2/--accent-deep, nordlys sitt fiolette
     motbånd, glass sin --bg). Endres --accent der, må fargen her endres i
     samme slengen — ellers viser prikken en annen farge enn temaet gir. */
  .sw-carbon{background:#c58e5a}
  .sw-dark{background:#7f9ad6}
  .sw-nordlys{background:linear-gradient(135deg,#4ec9a0 0%,#2e9472 52%,#7b5cc4 100%)}
  .sw-hendrix{background:linear-gradient(135deg,#c40e76 0%,#dd4f0a 58%,#6a12a3 100%)}
  .sw-bw{background:#fafafa}
  .sw-disco{background:#ec3a9a}
  .sw-frost{background:#4f5fe5}
  .sw-glass{background:linear-gradient(135deg,#4151f2,#e8edf6)}
  .sw-pink{background:#bd3a5e}
  .sw-messing{background:linear-gradient(135deg,#523310,#d8ad7e)}

  /* ── Theme switch: View-Transitions cross-fade ──────────
     The whole page dissolves softly from the old palette to the new one
     (the browser's own cross-fade, slowed down). Falls back to an instant
     swap where startViewTransition is unsupported or motion is reduced. */
  ::view-transition-old(root),
  ::view-transition-new(root){ animation-duration:.45s; animation-timing-function:cubic-bezier(.4,0,.2,1) }
  @media (prefers-reduced-motion:reduce){
    ::view-transition-old(root),
    ::view-transition-new(root){ animation-duration:.001ms !important }
  }

  /* ── Mobil-kollaps @≤640px ────────────────────────────────────
     Tekst-labelene på tema/språk-knappene + den redundante «Forsiden»-
     lenken sprengte toppbaren på 375px (på lov-sidene havnet språk-
     knappen helt utenfor viewport, uttilgjengelig). Kollaps til ikon-
     knapper (behold swatch/flagg/chevron); dropp nav-back — logoen
     lenker allerede hjem, og undersidene har brødsmule under.
     Grensa sto på 480px og var for lav: nav.top-nav er nowrap, og .tc-actions
     er en SØSKEN av .nav-right, så den dyttes ut av viewport i stedet for å
     bryte. html/body har overflow-x:hidden, så overflyten klippes stille —
     ingen scrollbar avslører at knappene er borte. Målt fra 481px og opp kom
     full-label-knappene (260px) og .nav-back (94px) tilbake samtidig:
     regnskap-undersidene var klippet helt til 630px, lov-undersidene til 526px.
     640px dekker begge, og fra 641px er raden målt innenfor på alle sider. */
  @media(max-width:640px){
    #tc-theme-label,#tc-lang-label,#tc-learn-label{display:none}
    .tc-actions{gap:10px}
  }
  /* «Forsiden» sto bare i toppmenyen på sju regnskapssider. Logoen lenker hjem og
     brødsmulen står rett under, så den er borte på alle bredder: samme meny overalt. */
  nav .nav-back{display:none}
  /* Trykkflate på berøringsskjerm: minst 44 px høy og 40 px bred (var 13–33 × 20–23).
     Polstring + like stor negativ marg: ikonene står der de stod, og flaten vokser ut i
     lufta rundt dem. Mellomrommet på 10 px deles mellom naboene, så flatene aldri
     overlapper; nedtellingen er bare et ikon på 13 px og vokser derfor mot venstre.
     Forsidens piller har synlig ramme, der utvides flaten med ::after. */
  @media(pointer:coarse){
    .tc-btn{padding:17px 5px;margin:-12px -5px}
    #tc-theme-btn{padding-inline-start:8px;margin-inline-start:-8px}
    .tmr-pill,.nav-search-pill{position:relative}
    .tmr-pill::after,.nav-search-pill::after{content:"";position:absolute;inset:-9px -5px}
    .nav-search-pill kbd,.search-shell .search-kbd{display:none}
  }
  @media(pointer:coarse) and (max-width:480px){
    .tmr-navbtn{padding-inline:25px 2px;margin-inline:-25px -2px}
  }
  /* Fire ikonknapper på 375 px: med 10 px mellomrom stakk tema-knappens ekstra
     venstrepolstring 3 px inn i lære-modus sin flate, og lære-flaten ble bare
     25 px bred. 20 px mellomrom gir hver nabo 10 px å ta av, og lære-modus tar
     18 px mot venstre (nedtellingen bruker bare 2 px av det mellomrommet, den
     vokser selv mot venstre) og 10 px mot høyre. Da er alle fire flatene minst
     40 x 44 px og ingen av dem overlapper. Rada står flush høyre, så de ekstra
     30 px vokser inn i den tomme lufta mellom logoen og knappene. */
  @media(pointer:coarse) and (max-width:640px){
    .tc-actions{gap:20px}
    .tc-learn{padding-inline:18px 10px;margin-inline:-18px -10px}
  }
  /* Forsidens rad sprakk med 7 px på 360 px: pillene får litt mindre polstring der. */
  @media(max-width:380px){
    nav .tmr-pill,nav .nav-search-pill{padding-inline:9px}
  }
  /* Fanerekka med 11 faner er 1194 px, men containeren er 1116 px på store skjermer, så
     «Budsjett» ble skjøvet ut på 1440 px. 10 px sideluft i stedet for 14 gir 1106 px, og rekka
     får plass igjen fra ca. 1170 px. Under 1061 px ruller rekka uansett, der står 14 px. */
  @media(min-width:1061px){
    .tabs.has-mod > a.tab{padding-left:10px;padding-right:10px}
    .tabs.has-mod > a.tab[aria-current="page"]::after{left:10px;right:10px}
  }
  /* Fokusmodus skjuler toppmenyen. Knappen i heroen er ute av syne når man har rullet, så en
     liten flytende knapp (og Esc) gir veien ut. */
  .tc-focus-exit{position:fixed;top:12px;inset-inline-end:16px;z-index:900;min-height:36px;padding:0 14px;
    border-radius:999px;border:1px solid var(--line-2,var(--line));background:var(--menu-bg,var(--surface));
    color:var(--ink);font:500 13px/1 var(--font-sans,inherit);cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.35)}
  .tc-focus-exit:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
  @media(hover:hover){.tc-focus-exit:hover{border-color:var(--accent)}}
  /* Privat | Bedrift: todelt knapp over kortlista på Skatt, Kalkulator, Avgift og Lov. Den står
     til høyre i overskriftsraden, der tellingen («7 kategorier») stod: tellingen stemmer ikke
     når den andre sidens kort er skjult. */
  .col-head.tc-modus-hode .count{display:none}
  .tc-modus{flex:none;display:inline-flex;padding:2px;border-radius:999px;border:1px solid var(--line-2,var(--line))}
  .tc-modus-btn{appearance:none;border:0;background:transparent;cursor:pointer;position:relative;
    padding:7px 11px;border-radius:999px;font:500 12px/1 var(--font-sans,inherit);color:var(--ink3);
    transition:color .2s,background .2s}
  /* Ringen i aksentfargen er det som viser valget: fyllet alene er bare 1,3:1 mot bakgrunnen. */
  .tc-modus-btn[aria-pressed="true"]{color:var(--ink);background:rgba(var(--wash-rgb,128,128,128),.12);
    box-shadow:inset 0 0 0 1px var(--accent)}
  .tc-modus-btn:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
  @media(hover:hover){.tc-modus-btn:hover{color:var(--ink)}}
  @media(pointer:coarse){.tc-modus-btn::after{content:"";position:absolute;inset:-8px 0}}
  .calc-deck a.tc-modus-skjult{display:none}
  `;
  var styleEl = document.createElement('style');
  styleEl.id = 'tc-styles';
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  // ── Nedtellingsknappen ───────────────────────────────
  // Knappen og det tomme panelet lages her, med samme markup som timer.js monterer i.
  // Selve nedtellingen (timer.js, 48 KB) hentes først når noen holder over, fokuserer
  // eller trykker på knappen, eller med en gang hvis en nedtelling går eller står på
  // pause (hvt-timer). Før lastet hver side timer.js med en gang (30.11.2026).
  var TIMER_SRC = '/shared/timer.js?v=v9';
  var ICO_KLOKKE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>';
  function lagTimerKnapp(actions){
    var r = {}; try { r = (typeof R === 'function' && R()) || {}; } catch(_e){}
    var navn = r.timerTitle || 'Nedtelling';
    var wrap = document.createElement('div');
    wrap.className = 'tmr-navwrap';
    wrap.setAttribute('data-hv-timer-pop', '');
    wrap.innerHTML =
      '<button type="button" class="tc-btn tmr-navbtn" data-tmr-toggle' +
        ' aria-expanded="false" aria-haspopup="dialog" aria-label="' + navn + '">' +
        ICO_KLOKKE +
        '<span class="tmr-navtxt" data-tmr-pill-label data-i18n="timerTitle">' + navn + '</span>' +
      '</button>' +
      '<div class="tmr-pop" data-hv-timer data-variant="compact" role="dialog"' +
        ' aria-label="' + navn + '"></div>';
    wrap.querySelector('.tmr-navtxt')._hvtI18nTextOrig = 'Nedtelling';
    actions.insertBefore(wrap, actions.firstChild);

    var btn = wrap.firstChild, status = 0, apne = false;   // status: 0 ikke hentet, 1 hentes, 2 klar
    function hent(){
      if (status) return;
      status = 1;
      var s = document.createElement('script');
      s.src = TIMER_SRC;
      s.onload = function(){
        status = 2;
        // timer.js har montert seg i panelet og lytter selv på knappen. To bilder ut
        // er den lukkede tilstanden tegnet og overgangen slått på (se mount() i timer.js).
        if (apne) requestAnimationFrame(function(){ requestAnimationFrame(function(){ btn.click(); }); });
      };
      document.head.appendChild(s);
    }
    btn.addEventListener('pointerenter', hent);
    btn.addEventListener('focus', hent);
    btn.addEventListener('click', function(){ if (status !== 2){ apne = true; hent(); } });
    var lagret = null;
    try { lagret = JSON.parse(localStorage.getItem('hvt-timer') || 'null'); } catch(_e){}
    if (lagret && ((lagret.d && lagret.d > Date.now() + 500) || (lagret.r && lagret.r > 500))) hent();
  }

  // ── Render top chrome ────────────────────────────────
  function render(){
    if (document.body.hasAttribute('data-no-topchrome')) return;
    // Embed mode: when iframed, hide chrome and let calculator fill the frame
    // Skipped in the design-preview project — the whole site lives in an iframe.
    try{
      var isEmbed = /[?&]embed=1\b/.test(location.search);
      if (isEmbed){
        document.body.classList.add('embed');
        var es = document.createElement('style');
        es.textContent =
          '.nav-wrap,.tabs-wrap,footer,.page-hero,aside.ticker-top{display:none !important}'+
          '.side-col{display:none !important}'+
          '.calc-wrap{padding:18px 0 24px !important}'+
          '.calc-wrap .container{grid-template-columns:1fr !important;padding:0 18px !important;max-width:none !important}'+
          'html,body{background:transparent !important;overflow:hidden !important}';
        document.head.appendChild(es);
        document.documentElement.setAttribute('data-embed','1');
        // Report content height to parent so iframe auto-sizes (no tomrom)
        function reportH(){
          try{
            var h = Math.max(
              document.documentElement.scrollHeight,
              document.body ? document.body.scrollHeight : 0
            );
            window.parent.postMessage({type:'__embed_height', h:h}, '*');
          }catch(_e){}
        }
        window.addEventListener('load', function(){ reportH(); setTimeout(reportH, 200); setTimeout(reportH, 800); });
        if(window.ResizeObserver){
          var ro = new ResizeObserver(function(){ reportH(); });
          ro.observe(document.documentElement);
          if(document.body) ro.observe(document.body);
        }
        // Also re-report on input changes (calc results may shift layout)
        document.addEventListener('input', function(){ setTimeout(reportH, 50); });
        document.addEventListener('click', function(){ setTimeout(reportH, 50); });
        return; // skip injecting nav when embedded
      }
    }catch(_e){}
    // 2) Theme + language buttons → inject into nav
    var navEl = document.querySelector('.nav-wrap nav');
    if (!navEl) return;
    var curTheme = document.documentElement.getAttribute('data-theme') || 'dark';
    if (!isTheme(curTheme)) curTheme = 'dark';
    var curLang = getStored('hvt-lang','no');
    var curLangObj = LANGS.find(function(x){return x.k===curLang;}) || LANGS[0];

    // Build a single theme row: mini palette preview + label + subtitle + check.
    // The preview tile is a real mockup of the theme (bg + ink "text" bar + accent dot)
    // so users see what they're picking, not an abstract dot.
    // i18n for the theme/language menus. The rows carry data-i18n so core.js's generic
    // _updateI18nText picks them up on every language switch — no re-render hook needed.
    // tcT() fills in the right text at build time; if a key is missing anywhere we fall
    // back to the Norwegian label that is already in THEMES, so the menu can never blank.
    function tcKey(k, pre){ return pre + k.charAt(0).toUpperCase() + k.slice(1); }
    function tcT(key, fallback){
      try { var r = (typeof R === 'function') ? R() : null; if (r && r[key]) return r[key]; } catch(_e){}
      return fallback;
    }
    function themeRowHtml(x, cur){
      var pv = x.pv || {};
      var styleBg = 'background:'+pv.bg+';';
      var styleBar = 'background:'+pv.ink+';';
      var styleDot = 'background:'+pv.accent+';';
      return '<a role="menuitemradio" data-tk="'+x.k+'" aria-checked="'+(x.k===cur?'true':'false')+'" class="'+(x.k===cur?'current':'')+'">'+
          '<span class="tc-pv" style="'+styleBg+'">'+
            '<span class="tc-pv-bar" style="'+styleBar+'"></span>'+
            '<span class="tc-pv-bar tc-pv-bar-short" style="'+styleBar+'"></span>'+
            '<span class="tc-pv-dot" style="'+styleDot+'"></span>'+
          '</span>'+
          '<span class="tc-row-text">'+
            '<span class="tc-row-name" data-i18n="'+tcKey(x.k,'tcTheme')+'">'+tcT(tcKey(x.k,'tcTheme'), x.l)+'</span>'+
            '<span class="tc-row-sub" data-i18n="'+tcKey(x.k,'tcSub')+'">'+tcT(tcKey(x.k,'tcSub'), (x.sub||''))+'</span>'+
          '</span>'+
          '<svg class="tc-check" width="11" height="9" viewBox="0 0 11 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4.8 4.2 7.8 10 1.5"/></svg>'+
        '</a>';
    }
    function themeGroupHtml(label, items, cur, key){
      return '<div class="tc-group">'+
          '<h5><span data-i18n="'+key+'">'+tcT(key, label)+'</span><i class="tc-rule"></i></h5>'+
          items.map(function(x){return themeRowHtml(x, cur);}).join('')+
        '</div>';
    }
    // Språkgruppe. Er hele gruppa skjult (se `hidden` i LANGS) droppes overskrifta
    // også, så menyen ikke får en tom «Internasjonalt»-rubrikk.
    function langGroupHtml(key, label, items, cur){
      if(!items.length) return '';
      return '<h5 data-i18n="'+key+'">'+tcT(key, label)+'</h5>'+
        items.map(function(x){
          return '<a role="menuitemradio" aria-checked="'+(x.k===cur?'true':'false')+'" data-lang="'+x.k+'" class="'+(x.k===cur?'current':'')+'"><span class="flag"><img src="https://flagcdn.com/w80/'+x.flag+'.png" alt=""></span>'+x.l+'</a>';
        }).join('');
    }

    /* Lære-modus-knappen. Teksten står på norsk i koden, ikke i språkfilene:
       ordlista bak modusen finnes bare på norsk, så knappen skjuler seg selv på
       de andre språkene og har ingen oversettelse å vise. Starter skjult —
       laereVis() under viser den når språket er norsk.
       Den lages bare på undersidene. Forsiden har ingen fagtekst å forklare, og
       på ordlista står forklaringen alt ved hvert ord. */
    var LAERE_HER = !/^\/(index\.html)?$/.test(location.pathname) && location.pathname.indexOf('/ordliste/') !== 0;
    var ICO_BOK_AV = '<svg class="tc-learn-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3.6h10.4v16.8H7a2.4 2.4 0 0 1-2.4-2.4V6a2.4 2.4 0 0 1 2.4-2.4Z"/><path d="M4.6 17.1h12.8"/></svg>';
    var ICO_BOK_PA = '<svg class="tc-learn-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.6S10 4.6 6 4.6v12.8c4 0 6 2 6 2s2-2 6-2V4.6c-4 0-6 2-6 2Z"/><path d="M12 6.6v12.8"/></svg>';

    var actions = document.createElement('div');
    actions.className = 'tc-actions';
    actions.innerHTML =
      (LAERE_HER ?
      '<button type="button" class="tc-btn tc-learn" id="tc-learn-btn" aria-pressed="false" aria-label="Lære-modus" hidden>'+
        ICO_BOK_AV+
        '<span id="tc-learn-label">Lære-modus</span>'+
      '</button>' : '')+
      '<div class="tc-wrap">'+
        '<button class="tc-btn" id="tc-theme-btn" aria-expanded="false" aria-haspopup="menu">'+
          '<span class="swatch sw-'+curTheme+'"></span>'+
          '<span id="tc-theme-label" data-i18n="'+tcKey((THEMES.find(function(x){return x.k===curTheme;})||THEMES[0]).k,'tcTheme')+'">'+tcT(tcKey((THEMES.find(function(x){return x.k===curTheme;})||THEMES[0]).k,'tcTheme'), (THEMES.find(function(x){return x.k===curTheme;})||THEMES[0]).l)+'</span>'+
          '<svg class="chev" width="9" height="6" viewBox="0 0 9 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 1.5 4.5 5 8 1.5"/></svg>'+
        '</button>'+
        '<div class="tc-menu tc-theme-menu" id="tc-theme-menu" role="menu">'+
          themeGroupHtml('Mørke',  THEMES.filter(function(x){return x.group==='dark';}),  curTheme, 'tcGroupDark')+
          themeGroupHtml('Lyse',   THEMES.filter(function(x){return x.group==='light';}), curTheme, 'tcGroupLight')+
        '</div>'+
      '</div>'+
      '<div class="tc-wrap">'+
        '<button class="tc-btn" id="tc-lang-btn" aria-expanded="false" aria-haspopup="menu">'+
          '<span class="flag"><img src="https://flagcdn.com/w80/'+curLangObj.flag+'.png" alt=""></span>'+
          '<span id="tc-lang-label">'+curLangObj.l+'</span>'+
          '<svg class="chev" width="9" height="6" viewBox="0 0 9 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 1.5 4.5 5 8 1.5"/></svg>'+
        '</button>'+
        '<div class="tc-menu" id="tc-lang-menu" role="menu">'+
          langGroupHtml('rgMain',   'Hovedspråk',    langGroup('main'),   curLang)+
          langGroupHtml('rgNorway', 'Språk i Norge', langGroup('norway'), curLang)+
          langGroupHtml('rgIntl',   'Internasjonalt',langGroup('intl'),   curLang)+
        '</div>'+
      '</div>';
    navEl.appendChild(actions);

    /* Timer-knappen skal finnes i toppen på hver side, og lages herfra, som
       allerede kjører overalt (se lagTimerKnapp). Sidene som har en egen timer
       (forsiden, /kalkulator/timer/) hoppes over. */
    if(!document.querySelector('script[src*="/shared/timer.js"]') && !document.querySelector('[data-hv-timer]'))
      lagTimerKnapp(actions);

    // ── Menu wiring ──────────────────────────────────
    // Full keyboard support per the ARIA menu pattern: the trigger is a real
    // <button>; the popup is a role="menu" of role="menuitemradio" rows. We use
    // a roving tabindex (current row = 0, rest = -1) and handle Arrow/Home/End/
    // Enter/Escape. Focus returns to the trigger on close so Tab order is sane.
    function wireMenu(btnId, menuId, onPick, dataAttr){
      var btn = document.getElementById(btnId);
      var menu = document.getElementById(menuId);
      btn.setAttribute('aria-controls', menuId);

      var raf = window.requestAnimationFrame || function(f){ return setTimeout(f, 16); };
      function items(){ return Array.prototype.slice.call(menu.querySelectorAll('a['+dataAttr+']')); }
      // Self-correcting focus: try now, and if it didn't land (e.g. the menu is
      // still mid-reveal in a browser that delays focusability), retry next
      // frame until it sticks or we give up. Succeeds synchronously once visible.
      function focusWhenVisible(row, tries){
        if(!row) return;
        tries = tries || 0;
        row.focus();
        if(document.activeElement === row || tries > 10) return;
        raf(function(){ focusWhenVisible(row, tries + 1); });
      }
      function focusRow(row){
        if(!row) return;
        items().forEach(function(a){ a.tabIndex = -1; });
        row.tabIndex = 0;
        focusWhenVisible(row);
      }
      function roveTo(list, i){
        if(!list.length) return;
        focusRow(list[(i + list.length) % list.length]);
      }
      function openMenu(focus){   // focus: false | 'current' | 'last'
        // Close any other open menu first.
        document.querySelectorAll('.tc-menu.open').forEach(function(m){
          if(m!==menu){ m.classList.remove('open');
            var sb = document.getElementById(m.id.replace('-menu','-btn'));
            if(sb) sb.setAttribute('aria-expanded','false'); }
        });
        menu.classList.add('open');
        btn.setAttribute('aria-expanded','true');
        var its = items();
        its.forEach(function(a){ a.tabIndex = -1; });
        var target = its[0];
        if(focus==='current') target = menu.querySelector('a.current') || its[0];
        else if(focus==='last') target = its[its.length-1];
        if(target){ target.tabIndex = 0; if(focus) focusRow(target); }
      }
      function closeMenu(refocus){
        menu.classList.remove('open');
        btn.setAttribute('aria-expanded','false');
        if(refocus) btn.focus();
      }

      btn.addEventListener('click', function(e){
        e.stopPropagation();
        if(menu.classList.contains('open')) closeMenu(false); else openMenu(false);
      });
      btn.addEventListener('keydown', function(e){
        if(e.key==='ArrowDown' || e.key==='Enter' || e.key===' '){
          e.preventDefault(); openMenu('current');
        } else if(e.key==='ArrowUp'){
          e.preventDefault(); openMenu('last');
        }
      });
      menu.addEventListener('click', function(e){
        var a = e.target.closest('a['+dataAttr+']');
        if(!a) return;
        e.preventDefault();
        onPick(a.getAttribute(dataAttr));
        closeMenu(true);
      });
      menu.addEventListener('keydown', function(e){
        var its = items();
        var idx = its.indexOf(document.activeElement);
        switch(e.key){
          case 'ArrowDown': e.preventDefault(); roveTo(its, idx<0?0:idx+1); break;
          case 'ArrowUp':   e.preventDefault(); roveTo(its, idx<0?its.length-1:idx-1); break;
          case 'Home':      e.preventDefault(); roveTo(its, 0); break;
          case 'End':       e.preventDefault(); roveTo(its, its.length-1); break;
          case 'Enter': case ' ':
            if(idx>=0){ e.preventDefault(); onPick(its[idx].getAttribute(dataAttr)); closeMenu(true); }
            break;
          case 'Escape': e.preventDefault(); closeMenu(true); break;
          case 'Tab':    closeMenu(false); break;
        }
      });
    }
    wireMenu('tc-theme-btn', 'tc-theme-menu', function(t){
      // The actual DOM mutation — applied either instantly or inside a
      // View Transition so the new palette fades in over the old one.
      function swap(){
        applyTheme(t, {persist:true});
        var pick = THEMES.find(function(x){return x.k===t;})||THEMES[0];
        var lblEl = document.getElementById('tc-theme-label'), lblKey = tcKey(pick.k,'tcTheme');
        // The key changes with the theme, so drop core.js's per-element i18n cache —
        // otherwise it would keep re-applying the previous theme's cached text.
        lblEl.setAttribute('data-i18n', lblKey);
        delete lblEl._hvtI18nTextOrig; delete lblEl._hvtI18nTextApplied;
        lblEl.textContent = tcT(lblKey, pick.l);
        document.querySelectorAll('#tc-theme-menu a').forEach(function(a){
          var on = a.getAttribute('data-tk')===t;
          a.classList.toggle('current', on);
          a.setAttribute('aria-checked', on ? 'true' : 'false');
        });
        var sw = document.querySelector('#tc-theme-btn .swatch');
        if (sw) sw.className = 'swatch sw-'+t;
        // Close the menu inside the swap so it dissolves with the fade.
        var menu = document.getElementById('tc-theme-menu');
        if (menu) menu.classList.remove('open');
      }

      var reduce = false;
      try{ reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(_e){}
      if (typeof document.startViewTransition !== 'function' || reduce){ swap(); return; }
      var vt = document.startViewTransition(function(){
        swap();
        // Some themes use fonts the page hasn't loaded yet (Carbon on phones). Lay the
        // page out now so they start downloading, and hold the old picture until they
        // arrive (max 1 s) — otherwise the text jumps to the new font after the fade.
        void document.documentElement.offsetHeight;
        if (!document.fonts || document.fonts.status !== 'loading') return;
        return Promise.race([document.fonts.ready, new Promise(function(r){ setTimeout(r, 1000); })]);
      });
      // Heavy theme work elsewhere (the front-page aurora starts its WebGL engine)
      // waits for this, so it doesn't freeze the screen in the middle of the fade.
      window.hvThemeFade = vt.finished;
    }, 'data-tk');
    wireMenu('tc-lang-btn', 'tc-lang-menu', function(l){
      applyLang(l);
      var obj = LANGS.find(function(x){return x.k===l;}) || LANGS[0];
      document.getElementById('tc-lang-label').textContent = obj.l;
      document.querySelector('#tc-lang-btn .flag img').src = 'https://flagcdn.com/w80/'+obj.flag+'.png';
      document.querySelectorAll('#tc-lang-menu a').forEach(function(a){
        var on = a.getAttribute('data-lang')===l;
        a.classList.toggle('current', on);
        a.setAttribute('aria-checked', on ? 'true' : 'false');
      });
    }, 'data-lang');

    /* ── Lære-modus ─────────────────────────────────────────────
       Knappen slår ordforklaringene av og på og husker valget. Fila bak den
       (shared/ordforklaring.js) hentes først når noen trykker, eller når valget
       fra forrige besøk sier at modusen er på: ordlista den laster er 100 kB, og
       ingen skal betale for den uten å ha slått modusen på. */
    var laereBtn = document.getElementById('tc-learn-btn');
    var laereLaster = false, laereTid = 0;
    function laereSprak(ny){
      if(ny) return ny;
      try { if(typeof region !== 'undefined' && region) return region; } catch(_e){}
      return getStored('hvt-lang','no');
    }
    function laereVil(){ return getStored('hvt-laeremodus','') === '1'; }
    function laereLast(ferdig){
      if(window.hvOrd) return ferdig();
      if(laereLaster) return;
      laereLaster = true;
      var sc = document.createElement('script');
      sc.src = '/shared/ordforklaring.js?v=v542';
      sc.onload = function(){ laereLaster = false; if(window.hvOrd) ferdig(); };
      sc.onerror = function(){ laereLaster = false; };
      document.head.appendChild(sc);
    }
    function laereSett(pa, lagre){
      if(!laereBtn) return;
      laereBtn.setAttribute('aria-pressed', pa ? 'true' : 'false');
      // Tilstanden skal synes uten farge: boka er lukket av, oppslått på.
      // Aksentfargen kommer i tillegg, og aria-pressed bærer det for skjermlesere.
      var ico = laereBtn.querySelector('.tc-learn-ico');
      if(ico) ico.outerHTML = pa ? ICO_BOK_PA : ICO_BOK_AV;
      if(lagre) setStored('hvt-laeremodus', pa ? '1' : '');
      if(pa) laereLast(function(){ window.hvOrd.pa(); });
      else if(window.hvOrd) window.hvOrd.av();
    }
    /* Språkbytte: knappen finnes bare på norsk, og merkingen tas bort med en
       gang på de andre språkene. Tilbake til norsk merkes på nytt litt etter,
       ikke med en gang: core.js henter språkfila og skriver om all teksten på
       sida etterpå, og merkingen må skje på den nye teksten. */
    function laereVis(ny, straks){
      if(!laereBtn) return;
      clearTimeout(laereTid);
      var norsk = laereSprak(ny) === 'no';
      laereBtn.hidden = !norsk;
      if(!norsk){ laereSett(false, false); return; }
      if(!laereVil()) return;
      if(straks) laereSett(true, false);
      else laereTid = setTimeout(function(){ laereSett(true, false); }, 700);
    }
    if(laereBtn){
      laereBtn.hidden = laereSprak() !== 'no';
      laereBtn.addEventListener('click', function(){
        laereSett(laereBtn.getAttribute('aria-pressed') !== 'true', true);
      });
      window.hvtLaereSync = laereVis;
      /* Språket er ikke avgjort ennå når denne klyngen bygges: core.js lastes
         etter top-chrome.js, og det er den som leser ?lang= og skriver språket
         til localStorage. Med ?lang=en i adressen sto knappen derfor igjen på
         engelsk. Så sjekk en gang til når nettleseren har tid — da er core.js
         ferdig, og det er også her et lagret valg slås på, slik at merkingen
         aldri står i veien for første tegning av sida. */
      var etterpa = function(){ laereVis(null, true); };
      if('requestIdleCallback' in window) requestIdleCallback(etterpa, { timeout: 2500 });
      else setTimeout(etterpa, 1200);
    }

    // Click outside to close
    document.addEventListener('click', function(){
      document.querySelectorAll('.tc-menu.open').forEach(function(m){m.classList.remove('open');});
      document.querySelectorAll('.tc-btn[aria-expanded="true"]').forEach(function(b){b.setAttribute('aria-expanded','false');});
    });

    // ⌘K — wire to existing search-input from shared/search.js (matches "/" hotkey pattern)
    document.addEventListener('keydown', function(e){
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'){
        var searchInput = document.getElementById('search-input');
        if (searchInput){
          e.preventDefault();
          searchInput.focus();
          searchInput.select();
        }
      }
    });
  }

  // ── Fanerekka: rull aktiv fane inn i bildet ──────────
  // .tabs er en horisontal scroller (overflow-x:auto), men på 360px vises
  // bare 2 av 10 faner — og aktiv fane er nr. 9 av 10 på /lov/. Uten dette
  // ser brukeren aldri hvor hen er, og at rekka i det hele tatt kan skyves.
  // Ingen smooth-scroll: dette skjer ved sidelast og skal ikke animere.
  function revealActiveTab(){
    var tabs = document.querySelector('.tabs');
    if (!tabs) return;
    if (tabs.scrollWidth <= tabs.clientWidth + 1) return;   // alt får plass
    var active = tabs.querySelector('.tab.active, .tab[aria-current]');
    if (!active) return;
    // Sentrer fanen i stedet for å klistre den til kanten, så det er synlig
    // at det finnes faner på begge sider.
    // Målt fra scrollerens egen venstrekant, ikke fra offsetLeft: .tabs-wrap
    // er position:sticky og dermed offsetParent for fanene, så offsetLeft bar
    // med seg .container sin luft (16–32px). Den luften
    // finnes ikke i scrollLeft, så fanen havnet en gutter-bredde for langt
    // til venstre — merkbart nettopp på de smale skjermene dette er til for.
    var target = tabs.scrollLeft
      + (active.getBoundingClientRect().left - tabs.getBoundingClientRect().left)
      - (tabs.clientWidth - active.offsetWidth) / 2;
    tabs.scrollLeft = Math.max(0, target);
  }

  // ── Fanerekka: uttoning bare der det faktisk finnes mer ──────────
  // Masken i site-shell.css lå fast på høyre side. Ruller du helt ut, lå
  // siste fane fortsatt under den og løste seg opp — rekka så avkuttet ut
  // selv når den ikke var det — og venstre side ble klippet tvert av uten
  // noe varsel. Her settes data-fade-l/-r etter faktisk rulleposisjon, så
  // hver kant bare tones når den skjuler noe.
  // --tabs-bleed leses av .container sin egen luft, slik at scrolleren kan gå
  // kant til kant uten at gutter-bredden hardkodes to steder; den varierer
  // per breddetrinn (32/16px).
  // Forsiden har ingen .tabs — der er kategori-raden (.quick-cats) den eneste
  // vannrette scrolleren, og den satt igjen med den gamle oppførselen mens
  // fanerekka fikk den nye. Samme mekanikk gjelder begge: en scroller med
  // ytterelementer å måle på, og en vert hvis luft bestemmer bleed-en.
  var TAB_ROWS = '.tabs, .quick-cats';
  var __tabObs = null;   // samme grunn som __navObs: må holdes i live.
  function tabRows(){ return document.querySelectorAll(TAB_ROWS); }
  function setAttrIfChanged(el, name, val){
    if (el.getAttribute(name) !== val) el.setAttribute(name, val);
  }
  function syncTabRow(){
    var rows = tabRows();
    for (var i = 0; i < rows.length; i++) syncOneRow(rows[i]);
  }
  function syncOneRow(tabs){
    if (!tabs || !tabs.firstElementChild) return;
    var host = tabs.parentElement;
    var hostPad = host ? parseFloat(getComputedStyle(host).paddingLeft) || 0 : 0;
    if (tabs.style.getPropertyValue('--tabs-bleed') !== hostPad + 'px')
      tabs.style.setProperty('--tabs-bleed', hostPad + 'px');
    // Måles på ytterfanene mot scrollerens polstringsboks, ikke på scrollLeft:
    // arabisk setter dir="rtl", og der teller scrollLeft nedover fra 0 mot
    // -max. Et fortegnsbasert regnestykke ville låst uttoningen fast på høyre
    // side der — nøyaktig feilen dette skal fjerne. Geometrien er lik begge
    // veier, og polstringsboksen faller sammen med gutteren enten --tabs-bleed
    // er i spill (mobil) eller ikke (skrivebord).
    var cs = getComputedStyle(tabs);
    var padL = parseFloat(cs.paddingLeft) || 0, padR = parseFloat(cs.paddingRight) || 0;
    var box = tabs.getBoundingClientRect();
    // Ytterlenkene, ikke ytterbarna: forsidens rad har lenkene i tre grupper
    // (.qg-col), og på telefon er gruppene display:contents — de har ingen
    // egen boks å måle. I fanerekka er lenkene barna, så der er det det samme.
    var links = tabs.getElementsByTagName('a');
    if (!links.length) return;
    var a = links[0].getBoundingClientRect();
    var b = links[links.length - 1].getBoundingClientRect();
    // 2px slingringsmonn: subpiksel-scroll og zoom gjør at kantene sjelden
    // lander blankt på hverandre, og uten monnet blir uttoningen stående igjen.
    setAttrIfChanged(tabs, 'data-fade-l',
      (box.left + padL) - Math.min(a.left, b.left) > 2 ? '1' : '0');
    setAttrIfChanged(tabs, 'data-fade-r',
      Math.max(a.right, b.right) - (box.right - padR) > 2 ? '1' : '0');
  }
  function watchTabRow(){
    var rows = tabRows();
    if (!rows.length) return;
    syncTabRow();
    for (var i = 0; i < rows.length; i++)
      rows[i].addEventListener('scroll', syncTabRow, { passive: true });
    window.addEventListener('resize', syncTabRow);
    window.addEventListener('orientationchange', syncTabRow);
    if (window.ResizeObserver){
      try {
        __tabObs = new ResizeObserver(syncTabRow);
        for (var j = 0; j < rows.length; j++) __tabObs.observe(rows[j]);
      } catch(_e){}
    }
    // Rekka skifter bredde etter første måling: serif-fonten byttes inn, og
    // fanenavnene byttes ut når språket skifter. Ingen av delene fyrer en
    // scroll-hendelse, så vi måler om på samme punkter som --nav-h gjør.
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncTabRow).catch(function(){});
    setTimeout(syncTabRow, 300);
    setTimeout(syncTabRow, 1200);
  }

  // ── --nav-h: hold fanerekka festet til den EKTE nav-høyden ──────────
  // Fanerekka er sticky mot et hardkodet tall (top:64px i site-shell, top:60px
  // i 17 siders inline-kopier). Nav-høyden er derimot innholdsstyrt og traff
  // aldri: 65px på mobil, men 73px på 560px og 93px på skrivebord når søkeboks,
  // «Forsiden»-lenka og tema-/språkklyngen bryter til flere linjer. Klyngen
  // legges dessuten til AV DENNE FILA etter DOMContentLoaded, så høyden endrer
  // seg etter at siden er malt — det var derfor toppen «lastet inn annerledes».
  // Vi måler i stedet den faktiske høyden og skriver den til --nav-h; CSS-verdiene
  // blir stående som fallback for sider uten JS.
  var __navObs = null;   // må holdes i live: en ResizeObserver uten referanse
                         // kan bli samlet inn, og da slutter den å fyre.
  // Settes på .tabs-wrap, ikke på <html>: --nav-h leses bare av fanerekka (top), men en
  // egenskap på <html> arves av hvert element, så første skriving tvang fram ny stil for
  // hele siden midt i lastingen (målt 55–73 ms på telefon, alle 589 elementene på boliglån).
  function syncNavHeight(){
    var nw = document.querySelector('.nav-wrap');
    if (!nw) return;
    var h = Math.round(nw.getBoundingClientRect().height);
    if (h <= 0) return;
    var v = h + 'px', rows = document.querySelectorAll('.tabs-wrap');
    for (var i = 0; i < rows.length; i++)
      if (rows[i].style.getPropertyValue('--nav-h') !== v) rows[i].style.setProperty('--nav-h', v);
  }
  function watchNavHeight(){
    syncNavHeight();
    var nw = document.querySelector('.nav-wrap');
    if (nw && window.ResizeObserver){
      try {
        __navObs = new ResizeObserver(syncNavHeight);
        __navObs.observe(nw);
        var inner = nw.querySelector('nav');
        if (inner) __navObs.observe(inner);
      } catch(_e){}
    }
    // Baren vokser etter første måling: språkmenyens flagg lastes fra nettet og
    // serif-fonten byttes inn, og på mellombrede skjermer brytes søkeboksen og
    // «Forsiden»-lenka til en ny linje. Uten disse re-målingene ble --nav-h
    // stående på oppstartsverdien (73px mens baren faktisk var 93px).
    window.addEventListener('resize', syncNavHeight);
    window.addEventListener('orientationchange', syncNavHeight);
    window.addEventListener('load', syncNavHeight);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncNavHeight).catch(function(){});
    setTimeout(syncNavHeight, 300);
    setTimeout(syncNavHeight, 1200);
  }

  // ── «Avansert» i menyen (Finans og Avansert skatt) ──────────
  // Fanerekka står ferdig skrevet i HTML-en på ~85 sider, og forsidens kategorirad i index.html.
  // Den nye seksjonen legges til sist her i stedet for i hver fil.
  // Sidene i /avansert/ har fanen i HTML-en selv (valgt), og da legges den ikke til to ganger.
  // Forsidens rad er et rutenett med fast kolonnetall (10, og 5 × 2 under 1060 px). Med 11 kort
  // får raden klassen .has-mod, og CSS-en under setter 11 kolonner, eller 6 + 5 der siste kort
  // er dobbelt så bredt, så begge radene går helt ut. Under 560 px er raden en sidelengs scroller
  // og trenger ingenting.
  var MOD_HREF = '/avansert/', MOD_LABEL = 'Avansert';
  var MOD_ICON = '<path d="M4 4 V20 H20"/><polyline points="7.5 15 11 11 14 13.5 19 8"/>';
  function addModelleringLink(){
    var tabs = document.querySelector('.tabs');
    if (tabs && !tabs.querySelector('a[href="' + MOD_HREF + '"]')){
      var ref = tabs.querySelector('a.tab');
      if (ref){
        var a = document.createElement('a');
        a.href = MOD_HREF; a.className = 'tab';
        var refSvg = ref.querySelector('svg');
        if (refSvg){
          var svg = refSvg.cloneNode(false);
          svg.innerHTML = MOD_ICON;
          a.appendChild(svg);
        }
        a.appendChild(document.createTextNode(MOD_LABEL));
        tabs.appendChild(a);
      }
    }
    if (tabs && tabs.querySelector('a[href="' + MOD_HREF + '"]')) tabs.classList.add('has-mod');
    var qc = document.querySelector('.quick-cats');
    if (qc && qc.querySelector('a.qc') && !qc.querySelector('a[href="' + MOD_HREF + '"]')){
      var q = document.createElement('a');
      q.href = MOD_HREF; q.className = 'qc';
      q.innerHTML = '<span class="qc-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + MOD_ICON + '</svg></span><span class="qc-lbl">' + MOD_LABEL + '</span>';
      // Forsidens lenker står i tre grupper; den nye hører hjemme sist i den siste.
      (qc.querySelector('.qg-col:last-child') || qc).appendChild(q);
      qc.classList.add('has-mod');
    }
  }

  // syncTabRow FØR revealActiveTab: den legger på --tabs-bleed, som endrer
  // scrollerens bredde. Sentreringen må regne på den ferdige geometrien.
  // ── Fokusmodus: flytende «Lukk fokus» + Esc ──
  function watchFocusMode(){
    var btn = null;
    function exit(){ document.body.classList.remove('focus-mode'); }
    function sync(){
      var on = document.body.classList.contains('focus-mode');
      if (on && !btn){
        var r = {}; try { r = (typeof R === 'function' && R()) || {}; } catch(_e){}
        btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'tc-focus-exit';
        btn.setAttribute('data-i18n', 'focusClose');
        btn.textContent = r.focusClose || 'Lukk fokus';
        btn.addEventListener('click', exit);
        document.body.appendChild(btn);
      } else if (!on && btn){ btn.remove(); btn = null; }
    }
    new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('keydown', function(e){
      var calcKeys = document.getElementById('calcKeys');
      if (e.key === 'Escape' && document.body.classList.contains('focus-mode') && !document.querySelector('.tc-menu.open,.tmr-pop.open') && !(calcKeys && calcKeys.offsetParent)) exit();
    });
    sync();
  }

  // ── Privat | Bedrift: todelt knapp over kortlista på seksjonene som har begge deler ──
  // Skatt, Kalkulator, Avgift og Lov har sider for både privatpersoner og bedrifter. Knappen
  // viser den valgte sidens kort pluss de felles, og skjuler den andre sidens kort. Menyen og
  // forsiden viser alltid alt, så en ny besøkende ser hele nettstedet.
  // Valget huskes (localStorage hvt-modus). Sider som bare er for den ene siden (Regnskap,
  // Boliglån …) setter valget, så Skatt åpner på Bedrift etter et besøk i Regnskap.
  // MODUS_SIDER sier hvem hver side er for. Lengste treff vinner; alt som ikke står her er felles.
  // Budsjett ligger under /personlig/, men har både en privat- og en bedriftsutgave og sin egen
  // Privat | Bedrift-knapp på siden. Det er derfor felles og setter ikke valget selv.
  // Skattemeldingen er felles av samme grunn (Privat, og Bedrift med AS eller ENK).
  var MODUS_SIDER = [
    ['/personlig/', 'privat'], ['/personlig/budsjett/', 'felles'], ['/boliglan/', 'privat'],
    ['/skatt/inntekt/', 'privat'], ['/skatt/formue/', 'privat'], ['/skatt/reise/', 'privat'],
    ['/avgift/engangsavgift/', 'privat'], ['/kalkulator/lonnut/', 'privat'],
    ['/selskap/', 'bedrift'], ['/regnskap/', 'bedrift'], ['/kalkyle/', 'bedrift'], ['/avansert/', 'bedrift'],
    ['/skatt/utbytte/', 'bedrift'], ['/skatt/uttak/', 'bedrift'], ['/avgift/aga/', 'bedrift'],
    ['/kalkulator/avs/', 'bedrift'], ['/kalkulator/dekningsbidrag/', 'bedrift'], ['/kalkulator/likviditet/', 'bedrift'],
    ['/kalkulator/npv/', 'bedrift'], ['/kalkulator/tilbud/', 'bedrift'], ['/kalkulator/timepris/', 'bedrift'],
    ['/kalkulator/valgevinst/', 'bedrift'],
    ['/lov/aksjelov/', 'bedrift'], ['/lov/bokforingslov/', 'bedrift'], ['/lov/mvalov/', 'bedrift'],
    ['/lov/regnskapslov/', 'bedrift'], ['/lov/regnskapsstandarder/', 'bedrift']
  ];
  // Fanene i fast rekkefølge: privat, bedrift, så de felles. Samme rekkefølge som kategorilista
  // på forsiden (index.html).
  var FANE_REKKEFOLGE = ['/personlig/', '/boliglan/',
    '/selskap/', '/regnskap/', '/kalkyle/',
    '/personlig/budsjett/', '/skatt/', '/kalkulator/', '/lov/', '/avansert/'];
  function isModus(m){ return m === 'privat' || m === 'bedrift'; }
  function sideModus(path){
    var best = '', hit = 'felles';
    for (var i = 0; i < MODUS_SIDER.length; i++){
      var p = MODUS_SIDER[i][0];
      if (path.indexOf(p) === 0 && p.length > best.length){ best = p; hit = MODUS_SIDER[i][1]; }
    }
    return hit;
  }
  // Fanen finnes på adressen lenka faktisk går til, ikke på href-teksten: /kalkulator/ og
  // /personlig/ skriver «../skatt/» og «#» (egen fane) der de andre sidene skriver «/skatt/».
  function modusFane(tabs, sti){
    var links = tabs.querySelectorAll('a.tab');
    for (var i = 0; i < links.length; i++)
      if (links[i].pathname.replace(/index\.html$/, '') === sti) return links[i];
    return null;
  }
  // De fire blandede seksjonsforsidene: kortene for valgt side først, så de felles. Den andre
  // sidens kort skjules. Nummereringen (01, 02 …) følger de synlige kortene.
  var MODUS_FORSIDER = ['/skatt/', '/kalkulator/', '/avgift/', '/lov/'];
  function visModus(m){
    var btns = document.querySelectorAll('.tc-modus-btn');
    for (var j = 0; j < btns.length; j++)
      btns[j].setAttribute('aria-pressed', btns[j].getAttribute('data-modus') === m ? 'true' : 'false');
    function rang(a){ var s = sideModus(a.pathname); return s === m ? 0 : s === 'felles' ? 1 : 2; }
    var lister = document.querySelectorAll('.calc-deck .cat-grid, .calc-deck .tool-group');
    for (var i = 0; i < lister.length; i++){
      var kort = [];
      for (var c = lister[i].firstElementChild; c; c = c.nextElementSibling)
        if (c.matches('a.cat-card, a.tg-link')) kort.push(c);
      for (var k = 0; k < kort.length; k++)
        if (!kort[k].hasAttribute('data-tc-ordre')) kort[k].setAttribute('data-tc-ordre', k);
      kort.sort(function(a, b){ return rang(a) - rang(b) || a.getAttribute('data-tc-ordre') - b.getAttribute('data-tc-ordre'); });
      for (k = 0; k < kort.length; k++){
        lister[i].appendChild(kort[k]);
        kort[k].classList.toggle('tc-modus-skjult', rang(kort[k]) === 2);
        var n = kort[k].querySelector('.cat-num');
        if (n) n.textContent = (k < 9 ? '0' : '') + (k + 1);
      }
    }
  }
  function modusKlikk(e){
    var b = e.target.closest ? e.target.closest('button[data-modus]') : null;
    var valg = b && b.getAttribute('data-modus');
    if (!isModus(valg)) return;
    setStored('hvt-modus', valg);
    visModus(valg);
  }
  function byggModus(){
    var side = sideModus(location.pathname);
    // Husk siden du sist var på, så Skatt, Kalkulator, Avgift og Lov åpner på samme side.
    // Først når sida faktisk vises: ellers ville det å peke på en lenke byttet side (forhandslast).
    if (side !== 'felles' && !IN_IFRAME) naarVist(function(){ setStored('hvt-modus', side); });
    var tabs = document.querySelector('.tabs');
    if (tabs){
      // Flyttes i selve dokumentet (ikke med CSS order), så Tab-tasten følger det øyet ser.
      for (var i = 0; i < FANE_REKKEFOLGE.length; i++){
        var a = modusFane(tabs, FANE_REKKEFOLGE[i]);
        if (a) tabs.appendChild(a);
      }
    }
    var hode = document.querySelector('.calc-deck .col-head');
    if (MODUS_FORSIDER.indexOf(location.pathname.replace(/index\.html$/, '')) < 0 || !hode || hode.querySelector('.tc-modus')) return;
    var r = {}; try { r = (typeof R === 'function' && R()) || {}; } catch(_e){}
    var box = document.createElement('div');
    box.className = 'tc-modus';
    box.setAttribute('role', 'group');
    // Ledeteksten oversettes fra språkfilas frase-ordbok (_ph), som core.js bruker for aria-label.
    var lbl = 'Velg privat eller bedrift';
    box.setAttribute('aria-label', (r._ph && r._ph[lbl]) || lbl);
    box.innerHTML =
      '<button type="button" class="tc-modus-btn" data-modus="privat" data-i18n="m.f.privat">' + (r['m.f.privat'] || 'Privat') + '</button>' +
      '<button type="button" class="tc-modus-btn" data-modus="bedrift" data-i18n="m.f.bedrift">' + (r['m.f.bedrift'] || 'Bedrift') + '</button>';
    box.addEventListener('click', modusKlikk);
    hode.classList.add('tc-modus-hode');
    hode.appendChild(box);
    var lagret = getStored('hvt-modus', 'privat');
    visModus(isModus(lagret) ? lagret : 'privat');
  }

  // ── Neste side lastes mens du peker på lenka ─────────────────
  // Holder du musa over en lenke til en annen side her et lite øyeblikk (eller
  // trykker ned på den), henter og tegner Chrome og Edge den siden i bakgrunnen,
  // så den står ferdig når du slipper. Andre nettlesere hopper over dette.
  // Ikke forsiden (tung bakgrunnsgrafikk og markedsdata), ikke filer (Excel o.l.),
  // ikke lenker som åpner ny fane, og ikke lenka til sida du står på (6.12.2026).
  function forhandslast(){
    if (IN_IFRAME) return;
    if (!(window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules'))) return;
    var s = document.createElement('script');
    s.type = 'speculationrules';
    s.textContent = JSON.stringify({
      prerender: [{
        where: { and: [
          { href_matches: '/*' },
          { not: { href_matches: ['/', '/index.html', '/*.*'] } },
          { not: { selector_matches: '[download], [target="_blank"], [aria-current], a[href^="#"]' } }
        ] },
        eagerness: 'moderate'
      }]
    });
    document.head.appendChild(s);
  }
  // En side som er lastet i bakgrunnen, ble laget med det som var lagret da: tema, språk,
  // Privat/Bedrift, lære-modus og tallene i kalkulatorene. Er noe av det endret idet du
  // åpner den, lastes den på nytt, så du aldri ser gamle verdier. Vanlige sidelaster:
  // gjør ingenting. hvmd_ (mellomlagrede markedsdata) teller ikke (6.12.2026).
  function lagretNaa(){
    var a = [];
    try {
      for (var i = 0; i < localStorage.length; i++){
        var k = localStorage.key(i);
        if (k.indexOf('hvmd_') !== 0) a.push(k + '=' + localStorage.getItem(k));
      }
    } catch(_e){}
    return a.sort().join('\n');
  }
  function vaktVedVisning(){
    if (!document.prerendering) return;
    var da = lagretNaa();
    document.addEventListener('prerenderingchange', function(){
      if (lagretNaa() === da) return;
      document.documentElement.style.visibility = 'hidden';
      location.reload();
    }, { once: true });
  }
  // Det som bare skal skje når du faktisk åpner sida, ikke mens den lastes i bakgrunnen.
  function naarVist(fn){
    if (document.prerendering) document.addEventListener('prerenderingchange', fn, { once: true });
    else fn();
  }

  // vaktVedVisning først: den må sammenligne før naarVist-oppgavene (byggModus) skriver noe.
  function bootTopChrome(){ vaktVedVisning(); render(); addModelleringLink(); byggModus(); syncTabRow(); revealActiveTab(); watchTabRow(); watchNavHeight(); watchFocusMode(); forhandslast(); }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', bootTopChrome);
  else bootTopChrome();
})();
