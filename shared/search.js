/* ═══════════════════════════════════════════════════════════
   Hverdagsverktøy — Søkemodul
   Instant client-side search across all tools and concepts.
   © 2026 Hverdagsverktøy. All rights reserved.
   ═══════════════════════════════════════════════════════════ */

(function(){
'use strict';

/* ─── Translation helper (uses core.js R() if available) ─── */
function T(key, fallback){ try { var v = R()[key]; return v || fallback; } catch(e){ return fallback; } }

/* ─── Search index ─── */
var SEARCH_DATA = [
  // ══════ SEKSJONER (Nivå 0 — grunnord-rooting) ══════
  {name:'Skatt',desc:'Skattkalkulator, satser, begreper og skatteloven',url:'/skatt/',tags:'skatt seksjon oversikt skattkalkulator satser lovverk tax section',type:'section',page:'Skatt',sk:'skattSection'},
  {name:'Boliglån',desc:'Boliglånskalkulator, krav, kostnader og BSU',url:'/boliglan/',tags:'boliglån seksjon oversikt mortgage lån section',type:'section',page:'Boliglån',sk:'boliglanSection'},
  {name:'Kalkulator',desc:'Enkel, valuta, finansiell, vitenskapelig og fagkalkulatorer',url:'/kalkulator/',tags:'kalkulator seksjon calculator oversikt section',type:'section',page:'Kalkulator',sk:'kalkSection'},
  {name:'Avgift',desc:'MVA, merverdiavgiftsloven og arbeidsgiveravgift',url:'/avgift/',tags:'avgift seksjon mva vat oversikt section',type:'section',page:'Avgift',sk:'avgiftSection'},
  {name:'Selskap',desc:'Aksjeselskap, kommandittselskap og selskapsrett',url:'/selskap/',tags:'selskap seksjon company selskapsform oversikt section',type:'section',page:'Selskap',sk:'selskapSection'},
  {name:'Privatøkonomi',desc:'Budsjett, bil, sparing og lønnsomhet',url:'/personlig/',tags:'personlig økonomi seksjon personal finance oversikt section',type:'section',page:'Privatøkonomi',sk:'personligSection'},

  // ══════ VERKTØY (Nivå 1 — høyest prioritet) ══════
  // Privatøkonomi — canonical sub-page entries lever lenger ned (block 2)

  // Boliglån
  {name:'Boliglånskalkulator',desc:'Beregn månedlig betaling, rente og totalkostnad',url:'/boliglan/mor/',tags:'boliglån lån bolig hus leilighet rente annuitet serielån avdrag nedbetaling månedlig betaling mortgage',type:'tool',page:'Boliglån',sk:'boliglan'},
  {name:'Hva har jeg råd til?',desc:'Maks lånebeløp basert på inntekt og egenkapital',url:'/boliglan/maxlan/',tags:'maks lån hva kan jeg låne inntekt egenkapital gjeldsgrad utlånsforskriften låneramme boliglån max loan',type:'tool',page:'Boliglån',sk:'maxlan'},
  {name:'Eie eller leie?',desc:'Sammenlign total kostnad over X år — hva lønner seg?',url:'/boliglan/bvl/',tags:'bolig vs leie kjøpe leie sammenligne break-even eie rent vs buy investering avkastning',type:'tool',page:'Boliglån',sk:'bvl'},

  // Kalkulator (hash handled by switchCalcMode in core.js)
  {name:'Enkel kalkulator',desc:'Standard kalkulator med grunnleggende regning',url:'/kalkulator/enkel/',tags:'kalkulator regnemaskin pluss minus gange dele prosent calculator',type:'tool',page:'Kalkulator',sk:'kalkBasic'},
  {name:'Nedtelling',desc:'Timer og nedtelling fra 1 til 50 minutter med rolig klang når tiden er ute',url:'/kalkulator/timer/',tags:'timer nedtelling nedtellingsur eggeklokke stoppeklokke minutter alarm varsel pomodoro pause countdown egg timer',type:'tool',page:'Kalkulator',sk:'kalkTimer'},
  {name:'Vitenskapelig kalkulator',desc:'Sin, cos, log, potenser og mer',url:'/kalkulator/scientific/',tags:'vitenskapelig kalkulator sin cos tan log ln potens kvadratrot pi scientific',type:'tool',page:'Kalkulator',sk:'kalkSci'},
  {name:'Valutakonverter',desc:'Konverter mellom valutaer med oppdaterte kurser',url:'/kalkulator/unit/',tags:'valuta valutakonverter valutakalkulator valutaomregner kurs dollar euro pund usd eur gbp sek dkk currency exchange rate kursomregner convert currency',type:'tool',page:'Kalkulator',sk:'kalkValuta'},
  {name:'Finansiell kalkulator',desc:'Nåverdi, fremtidsverdi, margin, break-even, renters rente og rabatter',url:'/kalkulator/finance/',tags:'finansiell kalkulator nåverdi fremtidsverdi annuitet rente perioder margin markup break-even break even renters rente compound discount rabatt PV FV PMT TVM financial',type:'tool',page:'Kalkulator',sk:'kalkFin'},
  {name:'Likviditetsbudsjett',desc:'Oversikt over penger inn og ut måned for måned',url:'/kalkulator/likviditet/',tags:'likviditet likviditetsbudsjett kontantstrøm cashflow inn ut måned balanse liquidity',type:'tool',page:'Kalkulator',sk:'likvid'},
  {name:'Pensjonskalkulator',desc:'Beregn forventet pensjon og pensjonssparing',url:'/personlig/pensjon/',tags:'pensjon pensjonsalder otp innskuddspensjon alderspensjon folketrygd afp tjenestepensjon pension',type:'tool',page:'Privatøkonomi',sk:'pensjon'},
  {name:'Foreldrepenger',desc:'NAV-sats per måned ved 100% og 80% uttak, med 6G-tak',url:'/personlig/foreldrepenger/',tags:'foreldrepenger nav permisjon foreldrepermisjon mødrekvote fedrekvote fellesperiode 6g uttak parental leave',type:'tool',page:'Privatøkonomi'},
  {name:'Lønn vs Utbytte',desc:'Skatt på utbytte fra eget AS, og hva du sitter igjen med',url:'/skatt/utbytte/',tags:'lønn utbytte aksjeselskap as eier utdeling uttak skatt sammenlign optimal salary dividend',type:'tool',page:'Kalkulator',sk:'lvu'},

  // Skatt
  {name:'Skattkalkulator',desc:'Beregn skatt på årsinntekt med trinnskatt',url:'/skatt/inntekt/',tags:'skatt skattkalkulator trinnskatt trygdeavgift brutto netto inntektsskatt tax calculator',type:'tool',page:'Skatt',sk:'skatt'},
  {name:'Uttakskalkulator',desc:'Skatt ved uttak av eiendeler fra virksomhet',url:'/skatt/uttak/',tags:'uttak skatt virksomhet eiendeler sktl 5-2 withdrawal',type:'tool',page:'Skatt',sk:'uttak'},
  {name:'Effektiv skatt ved utdeling',desc:'Aksjonærmodellen og foretaksmodellen',url:'/skatt/utbytte/',tags:'utdeling utbytte aksjonærmodellen foretaksmodellen selskapsskatt effektiv skatt distribution',type:'tool',page:'Skatt',sk:'utdeling'},
  // Avgift
  {name:'Justeringskalkulator',desc:'Justering av inngående MVA ved bruksendring',url:'/avgift/vat/#vat-adj-section',tags:'justering mva inngående bruksendring kapitalvare justeringsperiode mval kap 9',type:'tool',page:'Avgift',sk:'mvajust'},

  // Selskap
  {name:'Velg selskapsform',desc:'Hvilken selskapsform passer for deg? ENK, AS, ANS, DA eller KS',url:'/selskap/#selskap-velg-card',tags:'selskapsform velge starte bedrift virksomhet enk as ans da ks company form choose',type:'tool',page:'Selskap',sk:'selskapVelg'},
  {name:'Enkeltpersonforetak (ENK)',desc:'Den enkleste måten å starte for seg selv — uten krav til kapital',url:'/selskap/#selskap-enk-card',tags:'enkeltpersonforetak enk selvstendig næringsdrivende frilanser sole proprietorship',type:'tool',page:'Selskap',sk:'enk'},
  {name:'Aksjeselskap (AS)',desc:'Begrenset ansvar, aksjekapital og profesjonell drift',url:'/selskap/#selskap-as-card',tags:'aksjeselskap as stiftelse styret generalforsamling aksjekapital vedtekter 30000 company limited',type:'tool',page:'Selskap',sk:'as'},
  {name:'Ansvarlig selskap (ANS / DA)',desc:'Partnerskap med personlig ansvar — solidarisk eller delt',url:'/selskap/#selskap-ans-card',tags:'ansvarlig selskap ans da partnerskap solidarisk delt ansvar selskapsavtale partnership',type:'tool',page:'Selskap',sk:'ans'},
  {name:'Kommandittselskap (KS)',desc:'To typer deltakere med ulik risiko — komplementar og kommandittist',url:'/selskap/#selskap-ks-card',tags:'kommandittselskap ks komplementar kommandittist limited partnership begrenset ansvar',type:'tool',page:'Selskap',sk:'ks'},
  {name:'Andre selskapsformer',desc:'ASA, NUF, SA, stiftelse og forening',url:'/selskap/selskapsformer/#asa',tags:'asa nuf sa stiftelse samvirkeforetak allmennaksjeselskap norskregistrert utenlandsk foretak foundation cooperative',type:'tool',page:'Selskap',sk:'andre'},
  {name:'Sammenligning selskapsformer',desc:'ENK, AS, ANS, DA og KS side om side — ansvar, skatt og krav',url:'/selskap/#selskap-compare-card',tags:'sammenligning selskapsformer enk as ans da ks tabell compare company forms',type:'tool',page:'Selskap',sk:'selskapCompare'},
  {name:'Registrere selskap',desc:'Sjekkliste fra idé til org.nr., med gebyrer for 2026',url:'/selskap/starte/',tags:'registrere selskap foretak altinn brønnøysund organisasjonsnummer register company',type:'tool',page:'Selskap',sk:'selskapReg'},
  {name:'Aksjeutvanning',desc:'Beregn eierandel ved nyemisjon og opsjonsprogram',url:'/selskap/aksjeutvanning/',tags:'aksjeutvanning dilution nyemisjon opsjon emisjon kapital fortynning eier andel pre-money post-money cap-table',type:'tool',page:'Selskap',sk:'aksjeutvanning'},
  {name:'Alle selskapsformer',desc:'ENK, AS, ASA, ANS, DA, KS, SA, NUF, stiftelse og forening sammenlignet',url:'/selskap/selskapsformer/',tags:'selskapsformer organisasjonsform sammenligning enk as asa ans da ks sa nuf samvirke indre selskap company forms compare',type:'tool',page:'Selskap',sk:'selskapFormer'},
  {name:'Rettigheter som aksjonær',desc:'Hva du kan kreve og stanse med 10 %, en tredel eller flertall',url:'/selskap/aksjonaer/',tags:'aksjonær aksjeeier rettigheter minoritet minoritetsaksjonær minoritetsvern ekstraordinær generalforsamling gransking utbytte flertall tredel shareholder rights minority',type:'tool',page:'Selskap',sk:'selskapAksjonaer'},
  {name:'Styre og ansvar i AS',desc:'Roller, revisorplikt og når du hefter personlig',url:'/selskap/styre/',tags:'styre styreleder styremedlem daglig leder revisor revisjonsplikt fravalg av revisjon personlig ansvar styreansvar handleplikt board auditor liability',type:'tool',page:'Selskap',sk:'selskapStyre'},
  {name:'Kjøpe og selge aksjer',desc:'Forkjøpsrett, samtykke, aksjonæravtale og holdingselskap',url:'/selskap/aksjer/',tags:'selge aksjer kjøpe aksjer forkjøpsrett samtykke aksjonæravtale holding holdingselskap fritaksmetoden aksjeklasser a-aksjer b-aksjer aksjonærlån shareholder agreement holding company',type:'tool',page:'Selskap',sk:'selskapAksjer'},
  {name:'Starte selskap',desc:'Din sjekkliste fra idé til org.nr., med gebyrer og frister',url:'/selskap/starte/',tags:'starte bedrift starte selskap stifte as registrere enk org.nr organisasjonsnummer altinn brønnøysund sjekkliste start company',type:'tool',page:'Selskap',sk:'selskapStarte'},
  {name:'Legge ned selskap',desc:'Avvikling, sletting og konkurs steg for steg',url:'/selskap/avvikle/',tags:'legge ned avvikle avvikling slette sletting oppløse oppløsning konkurs oppbud nedleggelse tvangsoppløsning close company dissolve bankruptcy',type:'tool',page:'Selskap',sk:'selskapAvvikle'},
  {name:'Lag og foreninger',desc:'Org.nr., MVA-grense, regnskap og Frivillighetsregisteret',url:'/selskap/forening/',tags:'forening lag idrettslag korps velforening frivillig organisasjon frivillighetsregisteret grasrotandel momskompensasjon association club',type:'tool',page:'Selskap',sk:'selskapForening'},
  {name:'Stiftelse',desc:'Grunnkapital, styre og hva stiftelsen kan betale ut',url:'/selskap/stiftelse/',tags:'stiftelse stiftelsestilsynet grunnkapital legat fond formål næringsdrivende stiftelse foundation',type:'tool',page:'Selskap',sk:'selskapStiftelse'},

  // ══════ BEGREPER (Nivå 2 — fagtermer) ══════
  {name:'Fradrag',desc:'Beløp som reduserer skattegrunnlaget eller skatten din',url:'/lov/skattelov/#kap-skatteloven-6',tags:'fradrag reduksjon skattegrunnlag skatt minstefradrag reisefradrag særfradrag gjeldsrenter deduction',type:'concept',page:'Skatt',sk:'fradrag'},
  {name:'Trinnskatt',desc:'Progressiv skatt som øker med inntekten — 5 trinn',url:'/skatt/inntekt/',tags:'trinnskatt trinn progressiv skatt inntekt sats bracket tax',type:'concept',page:'Skatt',sk:'trinnskatt'},
  {name:'Skattefradrag',desc:'Fradrag som reduserer skatten din direkte',url:'/skatt/inntekt/',tags:'skattefradrag fradrag redusere skatt tax deduction',type:'concept',page:'Skatt',sk:'skatteFradrag'},
  {name:'Minstefradrag',desc:'Standardfradrag alle lønnsmottakere får automatisk',url:'/lov/skattelov/#kap-skatteloven-6',tags:'minstefradrag standard fradrag lønn automatisk minimum deduction',type:'concept',page:'Skatt',sk:'minstefradrag'},
  {name:'Trygdeavgift',desc:'Avgift til folketrygden — 7.6% av lønn (2026)',url:'/skatt/inntekt/',tags:'trygdeavgift folketrygden nav 7.6 prosent social security',type:'concept',page:'Skatt',sk:'trygdeavgift'},
  {name:'Egenkapital',desc:'Minimumskapital du må ha ved boligkjøp (10%)',url:'/boliglan/',tags:'egenkapital 10 prosent boligkjøp krav bank equity down payment',type:'concept',page:'Boliglån',sk:'egenkapital'},
  {name:'BSU — Boligsparing for ungdom',desc:'Skattefradrag på 10% av innskudd, maks 27 500 kr/år',url:'/boliglan/bsu/',tags:'bsu boligsparing ungdom skattefradrag 10 prosent sparing bolig housing savings',type:'concept',page:'Boliglån',sk:'bsu'},
  {name:'Gjeldsgrad',desc:'Forholdet mellom total gjeld og bruttoinntekt (maks 5x)',url:'/boliglan/',tags:'gjeldsgrad gjeld inntekt 5 ganger krav bank boliglån debt ratio',type:'concept',page:'Boliglån',sk:'gjeldsgrad'},
  {name:'Stresstest',desc:'Banken tester om du tåler 3 prosentpoeng renteøkning',url:'/boliglan/',tags:'stresstest rente økning bank test tåle boliglån stress test',type:'concept',page:'Boliglån',sk:'stresstest'},
  {name:'Aksjonærmodellen',desc:'Modell for beskatning av utbytte til personlige aksjonærer',url:'/skatt/utbytte/',tags:'aksjonærmodellen utbytte skjermingsfradrag oppjusteringsfaktor aksjonær shareholder model',type:'concept',page:'Skatt',sk:'aksjonarmodellen'},
  {name:'Foretaksmodellen',desc:'Modell for beskatning av enkeltpersonforetak',url:'/skatt/utbytte/',tags:'foretaksmodellen enkeltpersonforetak enk selvstending næring sole proprietor',type:'concept',page:'Skatt',sk:'foretaksmodellen'},
  {name:'Verdsettelsesrabatt',desc:'Rabatt på formuesverdi for aksjer, bolig og driftsmidler',url:'/skatt/formue/',tags:'verdsettelsesrabatt formue aksjer bolig rabatt reduksjon valuation discount',type:'concept',page:'Skatt',sk:'verdsettelsesrabatt'},
  {name:'Saldoavskrivning',desc:'Skattemessig avskrivning med fast prosent av restverdi',url:'/kalkulator/avs/',tags:'saldoavskrivning skattemessig avskrivning saldo degressiv restverdi saldogruppe declining balance',type:'concept',page:'Kalkulator',sk:'saldoavs'},
  {name:'OTP — Obligatorisk tjenestepensjon',desc:'Arbeidsgiver må spare minst 2% av lønn fra første krone opp til 12G',url:'/avgift/aga/',tags:'otp obligatorisk tjenestepensjon arbeidsgiver 2 prosent 1g pensjon mandatory pension',type:'concept',page:'Avgift',sk:'otp'},
  {name:'Arbeidsgiveravgift (AGA)',desc:'Avgift arbeidsgiver betaler på lønn — varierer etter sone',url:'/avgift/aga/',tags:'arbeidsgiveravgift aga sone avgift arbeidsgiver lønn 14.1 employer tax',type:'concept',page:'Avgift',sk:'agaBegrep'},
  {name:'Rentes rente',desc:'Avkastning på avkastning — effekten som gjør sparing kraftig over tid',url:'/personlig/spare/',tags:'rentes rente compound interest sparing effekt tid avkastning',type:'concept',page:'Privatøkonomi',sk:'rentesRente'},
  {name:'Annuitetslån',desc:'Lån med like store månedlige betalinger hele perioden',url:'/boliglan/mor/',tags:'annuitetslån annuitet fast betaling like stor måned annuity loan',type:'concept',page:'Boliglån',sk:'annuitet'},
  {name:'Serielån',desc:'Lån med like store avdrag — totalt billigere enn annuitet',url:'/boliglan/mor/',tags:'serielån serie avdrag billigere synkende betaling serial loan',type:'concept',page:'Boliglån',sk:'serieLan'},
  {name:'Næring eller hobby?',desc:'Når blir biinntekt skattepliktig næringsvirksomhet?',url:'/skatt/#cc-sjekk',tags:'næring hobby biinntekt skattepliktig virksomhet grense business hobby',type:'concept',page:'Skatt',sk:'naeringHobby'},
  {name:'Konsernbidrag',desc:'Overføring av overskudd mellom selskaper i samme konsern',url:'/avansert/skatt/#sa-oversikt-ordene',tags:'konsernbidrag konsern overføring selskap morselskap datterselskap group contribution',type:'concept',page:'Skatt',sk:'konsernbidrag'},
  {name:'Fritaksmetoden',desc:'Selskaper slipper skatt på aksjeutbytte og -gevinst',url:'/lov/skattelov/#kap-skatteloven-2',tags:'fritaksmetoden fritak skatt utbytte aksjegevinst selskap participation exemption',type:'concept',page:'Skatt',sk:'fritaksmetoden'},
  {name:'Avanse',desc:'Påslag i % av varekost: Bruttofortjeneste / Varekost × 100',url:'/kalkyle/margin/#formel',tags:'avanse påslag paslag markup bruttofortjeneste varekost innkjøpspris prissetting formel',type:'concept',page:'Kalkyle'},
  {name:'Dekningsgrad',desc:'Fortjeneste i % av pris: Bruttofortjeneste / Pris × 100',url:'/kalkyle/margin/#formel',tags:'dekningsgrad dg margin bruttomargin bruttofortjeneste pris prissetting formel gross margin',type:'concept',page:'Kalkyle'},
  {name:'Deltakerligning',desc:'Overskudd fordeles og beskattes hos hver deltaker — ANS, DA og KS',url:'/selskap/#selskap-ans-card',tags:'deltakerligning deltakermodellen ansvarlig selskap kommandittselskap fordeling partner taxation',type:'concept',page:'Selskap',sk:'deltakerligning'},
  {name:'Selskapsskatt',desc:'22 % skatt på overskudd i aksjeselskap',url:'/skatt/utbytte/',tags:'selskapsskatt 22 prosent overskudd aksjeselskap as corporate tax',type:'concept',page:'Selskap',sk:'selskapsskatt'},
  {name:'Utbytteskatt',desc:'37,84 % skatt på utbytte til personlige aksjonærer (oppjustert)',url:'/skatt/utbytte/',tags:'utbytteskatt utbytte aksjonær oppjustert 37.84 1.72 dividend tax',type:'concept',page:'Selskap',sk:'utbytteskatt'},
  {name:'Komplementar',desc:'Aktiv leder i KS med ubegrenset personlig ansvar',url:'/selskap/#selskap-ks-card',tags:'komplementar ks kommandittselskap aktiv leder ubegrenset ansvar general partner',type:'concept',page:'Selskap',sk:'komplementar'},
  {name:'Kommandittist',desc:'Passiv investor i KS — ansvar begrenset til innskuddet',url:'/selskap/#selskap-ks-card',tags:'kommandittist ks investor passiv begrenset ansvar innskudd limited partner',type:'concept',page:'Selskap',sk:'kommandittist'},
  {name:'MVA-satser',desc:'25% generell, 15% mat, 12% transport/kultur, 0% eksport',url:'/avgift/#vat-info-card',tags:'mva satser 25 15 12 0 prosent mat transport kultur eksport vat rates',type:'concept',page:'Avgift',sk:'mvaSatser'},
  {name:'Omsetningsgrense MVA',desc:'Registreringsplikt ved omsetning over 50 000 kr',url:'/avgift/#vat-subj-card',tags:'omsetningsgrense mva registrering 50000 plikt næring turnover threshold',type:'concept',page:'Avgift',sk:'omsetning'},
  {name:'Fradragsrett MVA',desc:'Rett til å trekke fra inngående MVA på bedriftskjøp',url:'/lov/mvalov/#card-ded',tags:'fradragsrett mva inngående utgående trekke fra bedrift input vat deduction',type:'concept',page:'Avgift',sk:'fradragsrett'},

  // ══════ LOVHENVISNINGER (Nivå 3) ══════
  {name:'Skatteloven',desc:'Kapitler og paragrafer fra skatteloven',url:'/lov/skattelov/',tags:'skatteloven lov skatt kapittel paragraf tax act',type:'law',page:'Skatt',sk:'skatteloven'},
  {name:'Skatteloven kap. 2 — Skatteplikt',desc:'Hvem er skattepliktige til Norge?',url:'/lov/skattelov/#kap-skatteloven-2',tags:'skatteloven kap 2 skatteplikt bosted selskap tax liability',type:'law',page:'Skatt',sk:'sktlK2'},
  {name:'Skatteloven kap. 4 — Formue',desc:'Verdsettelse av formue, aksjer, bolig og rabatter',url:'/skatt/formue/',tags:'skatteloven kap 4 formue verdsettelse bolig aksjer wealth',type:'law',page:'Skatt',sk:'sktlK4'},
  {name:'Skatteloven kap. 5 — Inntekt',desc:'Skattepliktig inntekt, lønn, kapital og skattefrie ytelser',url:'/lov/skattelov/#kap-skatteloven-5',tags:'skatteloven kap 5 inntekt lønn kapital ytelser income',type:'law',page:'Skatt',sk:'sktlK5'},
  {name:'Skatteloven kap. 6 — Fradrag',desc:'Minstefradrag, gjeldsrenter og særfradrag',url:'/lov/skattelov/#kap-skatteloven-6',tags:'skatteloven kap 6 fradrag minstefradrag gjeldsrenter deductions',type:'law',page:'Skatt',sk:'sktlK6'},
  {name:'Skatteloven kap. 9 — Gevinst og tap',desc:'Realisasjon, boligsalg, arv, gave og utflytting',url:'/lov/skattelov/#kap-skatteloven-9',tags:'skatteloven kap 9 gevinst tap realisasjon boligsalg arv gains losses',type:'law',page:'Skatt',sk:'sktlK9'},
  {name:'Skatteloven kap. 10 — Selskaper',desc:'Utbytte, aksjegevinst, konsernbidrag og NOKUS',url:'/lov/skattelov/#kap-skatteloven-10',tags:'skatteloven kap 10 selskaper utbytte aksjegevinst konsernbidrag nokus companies',type:'law',page:'Skatt',sk:'sktlK10'},
  {name:'Skatteloven kap. 11 — Omdanning, fusjon og fisjon',desc:'Når selskaper kan slås sammen, deles eller omdannes uten skatt',url:'/lov/skattelov/#kap-skatteloven-11',tags:'skatteloven kap 11 omdanning fusjon fisjon skattefri konsern kontinuitet merger demerger',type:'law',page:'Skatt'},
  {name:'Skatteloven kap. 14 — Saldoavskrivning',desc:'Saldogrupper, satser og gevinst/tap ved realisasjon',url:'/kalkulator/avs/',tags:'skatteloven kap 14 saldoavskrivning saldogrupper avskrivningssatser depreciation',type:'law',page:'Skatt',sk:'sktlK14'},
  {name:'Merverdiavgiftsloven kap. 2 — Registrering',desc:'Fellesregistrering, frivillig registrering og forhåndsregistrering',url:'/lov/mvalov/#card-reg',tags:'merverdiavgiftsloven mval kap 2 registrering fellesregistrering vat registration',type:'law',page:'Avgift',sk:'mvalK2'},
  {name:'Merverdiavgiftsloven kap. 3 — Unntak',desc:'Hva er unntatt fra MVA-loven?',url:'/lov/mvalov/#card-unntak-fritak',tags:'merverdiavgiftsloven mval kap 3 unntak uttak innførsel exemptions',type:'law',page:'Avgift',sk:'mvalK3'},
  {name:'Merverdiavgiftsloven kap. 6 — Fritak',desc:'Nullsats — 0% utgående, full fradragsrett',url:'/lov/mvalov/#card-fritak',tags:'merverdiavgiftsloven mval kap 6 fritak nullsats eksport zero rate',type:'law',page:'Avgift',sk:'mvalK6'},
  {name:'Merverdiavgiftsloven kap. 8 — Fradrag',desc:'Hovedregel, delt bruk og begrensninger',url:'/lov/mvalov/#card-ded',tags:'merverdiavgiftsloven mval kap 8 fradrag delt bruk input deduction',type:'law',page:'Avgift',sk:'mvalK8'},
  {name:'Merverdiavgiftsloven kap. 9 — Justering',desc:'Kapitalvarer og justeringsperioder',url:'/lov/mvalov/#card-adj',tags:'merverdiavgiftsloven mval kap 9 justering kapitalvarer adjustment',type:'law',page:'Avgift',sk:'mvalK9'},
  {name:'Regnskapsloven § 5-3 — Avskrivning',desc:'Anleggsmidler med begrenset levetid skal avskrives',url:'/kalkulator/avs/',tags:'regnskapsloven rskl 5-3 avskrivning anleggsmidler levetid accounting act',type:'law',page:'Kalkulator',sk:'rskl53'},
  {name:'Aksjeloven',desc:'Lov om aksjeselskaper — stiftelse, kapital, styre og generalforsamling',url:'/lov/aksjelov/',tags:'aksjeloven lov aksjeselskap as 1997 stiftelse kapital companies act',type:'law',page:'Selskap',sk:'aksjeloven'},
  {name:'Selskapsloven',desc:'Lov om ansvarlige selskaper og kommandittselskaper',url:'/selskap/#selskap-ans-card',tags:'selskapsloven lov ansvarlig selskap kommandittselskap ans da ks 1985 partnership act',type:'law',page:'Selskap',sk:'selskapsloven'},

  // /lov/ — lovreferanser med /lov/ som landingsside (kapittel-oversikt og lovtekst-portal)
  {name:'Skatteloven',desc:'Inntektsskatt, formuesskatt og fradragsregler — kapittel-oversikt',url:'/lov/skattelov/',tags:'skatteloven sktl lov inntektsskatt formuesskatt fradrag tax act',type:'law',page:'Lover og standarder',sk:'skatteloven_portal'},
  {name:'Aksjeloven',desc:'Stiftelse, kapitalkrav, styre og generalforsamling for AS',url:'/lov/aksjelov/',tags:'aksjeloven asl lov aksjeselskap as stiftelse kapital styre companies act',type:'law',page:'Lover og standarder',sk:'aksjeloven_portal'},
  {name:'Merverdiavgiftsloven',desc:'MVA-plikt, fradragsrett og særskilte regler',url:'/lov/mvalov/',tags:'merverdiavgiftsloven mvaloven mval lov mva merverdiavgift fradragsrett vat act',type:'law',page:'Lover og standarder',sk:'mvaloven_portal'},
  {name:'Bokføringsloven',desc:'Bokføringsplikt, dokumentasjon og oppbevaring',url:'/lov/bokforingslov/',tags:'bokforingsloven bfl lov bokforing dokumentasjon oppbevaring bookkeeping act',type:'law',page:'Lover og standarder',sk:'bokforingsloven_portal'},
  {name:'Regnskapsloven',desc:'Regnskapsplikt, prinsipper, årsregnskap og innsending',url:'/lov/regnskapslov/',tags:'regnskapsloven rskl lov arsregnskap årsregnskap oppstillingsplan regnskapsplikt små foretak accounting act',type:'law',page:'Lover og standarder',sk:'regnskapsloven_portal'},
  {name:'Små foretak — grensene i regnskapsloven',desc:'Når et foretak regnes som lite og får enklere regler',url:'/lov/regnskapslov/#rskl-1-5',tags:'små foretak smaa mikroforetak terskler grenser balansesum salgsinntekter årsverk regnskapsloven 1-5 small entities',type:'law',page:'Lover og standarder'},
  {name:'Grunnleggende regnskapsprinsipper',desc:'Transaksjon, opptjening, sammenstilling, forsiktighet og sikring',url:'/lov/regnskapslov/#rskl-4-1',tags:'regnskapsprinsipper transaksjonsprinsippet opptjeningsprinsippet sammenstillingsprinsippet forsiktighetsprinsippet sikring regnskapsloven 4-1 accounting principles',type:'law',page:'Lover og standarder'},
  {name:'Regnskapsstandardene (NRS)',desc:'God regnskapsskikk forklart med enkle regneeksempler',url:'/lov/regnskapsstandarder/',tags:'regnskapsstandarder regnskapsstandard nrs god regnskapsskikk grs nrs 8 norsk regnskapsstiftelse accounting standards',type:'concept',page:'Lover og standarder'},
  {name:'Fullført kontrakts metode og løpende avregning',desc:'To måter å føre prosjekter over flere år på — og hva skatten sier',url:'/lov/regnskapsstandarder/#std-anleggskontrakter',tags:'fullført kontrakts metode fullført kontrakt løpende avregning fullføringsgrad anleggskontrakt tilvirkningskontrakt prosjekt arbeid under utførelse nrs 2 completed contract percentage of completion',type:'concept',page:'Lover og standarder'},
  {name:'Utsatt skatt og skattekostnad',desc:'Betalbar skatt pluss endring i utsatt skatt — med regneeksempel',url:'/lov/regnskapsstandarder/#std-skatt',tags:'utsatt skatt utsatt skattefordel skattekostnad midlertidig forskjell permanent forskjell resultatskatt deferred tax',type:'concept',page:'Lover og standarder'},
  {name:'Laveste verdis prinsipp for varer',desc:'Varelager til kostpris eller netto salgsverdi — det laveste',url:'/lov/regnskapsstandarder/#std-varer',tags:'laveste verdis prinsipp varelager varer nedskrivning netto salgsverdi fifo gjennomsnitt nrs 1 inventory',type:'concept',page:'Lover og standarder'},
  {name:'Hendelser etter balansedagen',desc:'Endre tallene eller bare skrive en note?',url:'/lov/regnskapsstandarder/#std-hendelser',tags:'hendelser etter balansedagen balansedag nrs 3 note konkurs etter nyttår events after reporting period',type:'concept',page:'Lover og standarder'},
  {name:'Små foretak (NRS 8)',desc:'Forenklingene for små foretak samlet',url:'/lov/regnskapsstandarder/#std-sma-foretak',tags:'nrs 8 små foretak god regnskapsskikk for små foretak forenklinger small entities',type:'concept',page:'Lover og standarder'},
  {name:'Frist for årsregnskapet',desc:'Vedtas innen seks måneder og sendes inn innen én måned etter',url:'/lov/regnskapslov/#kap-regnskapsloven-8',tags:'frist årsregnskap fastsette 30 juni innsending regnskapsregisteret brønnøysund forsinkelsesgebyr 1 august deadline annual accounts',type:'law',page:'Lover og standarder'},
  {name:'Hvordan lese en paragraf',desc:'Kapittel, paragraf, ledd og bokstav — oppbygning av en lovparagraf',url:'/lov/',tags:'paragraf lov kapittel ledd bokstav lese forklaring how to read law',type:'concept',page:'Lover og standarder',sk:'hvordanLeseParagraf'},

  // /regnskap/ — regnskaps-grunnlag begreper
  {name:'Standard kontoplan NS 4102',desc:'Norsk standard kontoplan — klasse 1 til 8 (søkbar referanse)',url:'/regnskap/kontoplan/',tags:'kontoplan ns4102 ns 4102 regnskap konto klasse standard chart of accounts kontoklasse eiendeler gjeld driftsinntekt varekostnad lonn debet kredit saf-t',type:'tool',page:'Regnskap',sk:'kontoplanNs4102'},
  {name:'Kontoklasse 1 — Eiendeler',desc:'Anleggsmidler og omløpsmidler i kontoplanen',url:'/regnskap/kontoplan/',tags:'kontoklasse 1 eiendeler anleggsmidler omlopsmidler bygninger maskiner varelager kundefordringer bank kontoplan',type:'concept',page:'Regnskap',sk:'kontoplanKlasse1'},
  {name:'Kontoklasse 3 — Salgs- og driftsinntekt',desc:'Inntektskonti i NS 4102 (klasse 3)',url:'/regnskap/kontoplan/',tags:'kontoklasse 3 salgsinntekt driftsinntekt leieinntekt provisjon avgiftspliktig avgiftsfri kontoplan',type:'concept',page:'Regnskap',sk:'kontoplanKlasse3'},
  {name:'Debet og kredit',desc:'Grunnregelen for dobbel bokføring — to sider av hver transaksjon',url:'/regnskap/',tags:'debet kredit bokforing dobbel regnskap konto debit credit',type:'concept',page:'Regnskap',sk:'debetKredit'},
  {name:'Regnskapsplikt',desc:'Hvem må føre regnskap etter regnskapsloven',url:'/regnskap/',tags:'regnskapsplikt regnskap plikt foretak as enk accounting obligation',type:'concept',page:'Regnskap',sk:'regnskapsplikt'},
  {name:'Bokføring',desc:'Daglig registrering av bilag og transaksjoner',url:'/regnskap/bokforing/',tags:'bokforing regnskap bilag transaksjon registrering daglig bookkeeping',type:'concept',page:'Regnskap',sk:'bokforingConcept'},
  {name:'Årsregnskap',desc:'Resultat, balanse og noter — formell avslutning av året',url:'/regnskap/',tags:'arsregnskap regnskap resultat balanse noter avslutning annual accounts',type:'concept',page:'Regnskap',sk:'arsregnskap'},
  {name:'Revisjon',desc:'Når kreves ekstern revisor — terskler og unntak',url:'/selskap/styre/',tags:'revisjon revisor revisjonsplikt regnskap ekstern audit',type:'concept',page:'Regnskap',sk:'revisjon'},
  {name:'Resultatregnskap',desc:'Driftsinntekter, driftskostnader, driftsresultat, finansposter, årsresultat — etter regnskapsloven § 6-1',url:'/regnskap/resultat/',tags:'resultatregnskap resultat regnskap driftsresultat arsresultat skatt regnskapsloven 6-1 oppstillingsplan AS ENK income statement',type:'tool',page:'Regnskap',sk:'resultatregnskap'},
  {name:'MVA-melding',desc:'Termin-vis MVA-oppgjør — utgående og inngående merverdiavgift, 4 satser',url:'/regnskap/mva/',tags:'mva merverdiavgift mvameld melding skattemelding rf-0002 25 15 12 0 prosent termin inngående utgående value added tax',type:'tool',page:'Regnskap',sk:'mvaMelding'},
  {name:'Balanse',desc:'Eiendeler = EK + Gjeld — sett opp balansen etter regnskapsloven § 6-2 med automatic balance-check',url:'/regnskap/balanse/',tags:'balanse regnskap eiendeler egenkapital gjeld anleggsmidler omlopsmidler regnskapsloven 6-2 oppstillingsplan AS balance sheet',type:'tool',page:'Regnskap',sk:'balanseregn'},
  {name:'Skatteavstemming',desc:'Avstem bokført skattekostnad mot 22 % av resultat før skatt — permanente forskjeller, fjorårskorreksjon og satsendring',url:'/regnskap/skatteavstemming/',tags:'skatteavstemming avstemming skattekostnad effektiv skattesats etr permanente forskjeller midlertidige forskjeller utsatt skatt betalbar skatt fritaksmetoden treprosentregelen note regnskapsloven 7-23 tax reconciliation effective tax rate',type:'tool',page:'Regnskap',sk:'skatteavstemming'},
  {name:'Avsetninger',desc:'Avsetning, note eller ingenting? Fire spørsmål om forpliktelsen — og hvilket svar som avgjør',url:'/regnskap/avsetninger/',tags:'avsetning avsetninger avsetning for forpliktelser note betinget forpliktelse usikker forpliktelse sannsynlighetsovervekt påløpt kostnad garanti rettssak nrs 13 ias 37 provision contingent liability',type:'tool',page:'Regnskap',sk:'avsetninger'},
  {name:'Periodisering',desc:'Forskuddsbetalt kostnad, påløpt kostnad og uopptjent inntekt — beløpet som hører til hvert år',url:'/regnskap/periodisering/',tags:'periodisering periodisere forskuddsbetalt kostnad påløpt kostnad uopptjent inntekt forskudd fra kunde tidsavgrensning årsskifte sammenstilling opptjening reversering accrual prepaid expense deferred income',type:'tool',page:'Regnskap',sk:'periodisering'},
  {name:'Bokføringsverktøy',desc:'Velg hva som skjedde — se føringen, resultatet, balansen og banken før du bokfører, og det kunden ser',url:'/regnskap/bokforing/',tags:'bokføring bokforing bokføringsverktøy føre bilag kvittering debet kredit konto kontering hovedbok saldobalanse reskontro mva-oppgjør utlegg enk as kundevisning t-konto bookkeeping ledger journal entry',type:'tool',page:'Regnskap',sk:'bokforingVerktoy'},
  {name:'Nøkkeltall',desc:'Lønnsomhet, likviditet og soliditet fra et årsregnskap — to år side om side',url:'/regnskap/nokkeltall/',tags:'nøkkeltall nokkeltall regnskapsanalyse rentabilitet totalkapitalrentabilitet egenkapitalrentabilitet likviditetsgrad arbeidskapital egenkapitalandel soliditet gjeldsgrad rentedekningsgrad driftsmargin kredittid omløpshastighet årsregnskap proff key ratios return on equity',type:'tool',page:'Regnskap',sk:'nokkeltall'},
  {name:'Årsoppgjør',desc:'Steg for steg fra avstemming til innsending — huskeliste for ENK og AS',url:'/regnskap/arsoppgjor/',tags:'årsoppgjør arsoppgjor årsavslutning årsregnskap sjekkliste huskeliste avstemming varetelling skattemelding næringsspesifikasjon aksjonærregisteroppgave regnskapsregisteret generalforsamling frister enk as year-end closing',type:'tool',page:'Regnskap',sk:'arsoppgjor'},

  // ══════ KALKYLE (bedriftskalkyle — seksjonen manglet helt i søket) ══════
  {name:'Kalkyle',desc:'Margin, selvkost, enhetskost, food cost og innførselskost',url:'/kalkyle/',tags:'kalkyle bedrift pris prissetting margin selvkost kostnad kalkulasjon costing section',type:'section',page:'Kalkyle',sk:'kalkyleSection'},
  {name:'Margin og påslag',desc:'Pris, margin og påslag fra varekost — avanse vs. dekningsgrad',url:'/kalkyle/margin/',tags:'margin påslag avanse dekningsgrad bruttofortjeneste varekost innkjøpspris utsalgspris prissetting markup margin',type:'tool',page:'Kalkyle'},
  {name:'Selvkost',desc:'Selvkost steg for steg — materiale, lønn og tillegg',url:'/kalkyle/selvkost/',tags:'selvkost selvkostkalkyle tilvirkningskost direkte materiale direkte lønn materialtillegg tilvirkningstillegg full cost',type:'tool',page:'Kalkyle'},
  {name:'Enhetskost',desc:'Kostnad per enhet — med divisjon eller ekvivalenstall',url:'/kalkyle/enhetskost/',tags:'enhetskost kostnad per enhet divisjonskalkyle ekvivalenstall stykkpris produksjon unit cost',type:'tool',page:'Kalkyle'},
  {name:'Food cost',desc:'Menypris fra råvarekost — eller food cost fra gitt menypris',url:'/kalkyle/foodcost/',tags:'food cost foodcost meny menypris råvarekost restaurant kafé porsjonspris svinn kjøkken bidrag',type:'tool',page:'Kalkyle'},
  {name:'Innførselskost',desc:'Hva en importert vare faktisk koster inn — frakt, toll og gebyr',url:'/kalkyle/landedcost/',tags:'innførselskost landed cost import toll frakt forsikring klarering emballasje varekost import',type:'tool',page:'Kalkyle'},
  {name:'Netthandel og enhetsøkonomi',desc:'Dekningsbidrag og break-even ROAS per ordre, LTV og churn',url:'/kalkyle/netthandel/',tags:'netthandel nettbutikk enhetsøkonomi unit economics roas cac ltv churn abonnement saas ordre dekningsbidrag ecommerce',type:'tool',page:'Kalkyle'},

  // ══════ SIDER SOM MANGLET I INDEKSEN ══════
  {name:'Refinansiering',desc:'Lønner det seg å refinansiere boliglånet? Sammenlign gammel og ny rente',url:'/boliglan/refi/',tags:'refinansiering refinansiere boliglån omstarte lån bytte bank ny rente besparelse gebyr refinance',type:'tool',page:'Boliglån'},
  {name:'Kontantstrømoppstilling',desc:'Fra årsresultat til faktiske penger inn og ut — regnskapsloven § 6-4',url:'/regnskap/kontantstrom/',tags:'kontantstrøm kontantstrømoppstilling indirekte modell drift investering finansiering regnskapsloven 6-4 cash flow',type:'tool',page:'Regnskap'},
  {name:'Personvern',desc:'Hva som lagres i nettleseren din, og hvordan du sletter alt',url:'/personvern/',tags:'personvern gdpr data lagring localstorage informasjonskapsler cookies slette data privacy kontakt',type:'concept',page:'Hjem'},
  {name:'Om Hverdagsverktøy',desc:'Hvem står bak, hvordan satsene verifiseres og hva siden er',url:'/om/',tags:'om oss hvem står bak kilder satser verifisert kontakt about',type:'concept',page:'Hjem'},

  // ══════ EDITORIAL PROTOTYPES (path-routing — /new-layout/ redesign) ══════
  {name:'Hverdagsverktøy',desc:'Gratis norske verktøy for økonomi',url:'/',tags:'hverdagsverktøy hjem hoved økonomi kalkulator',type:'section',page:'Hjem'},
  {name:'Ansattkostnad (AGA)',desc:'Beregn total årskostnad for en ansatt inkl. AGA og OTP',url:'/avgift/aga/',tags:'ansattkostnad aga arbeidsgiveravgift otp pensjon feriepenger lønn kostnad ansatt',type:'tool',page:'Avgift'},
  {name:'MVA-kalkulator',desc:'Beregn MVA-beløp og priser inkl/ekskl. avgift',url:'/avgift/vat/',tags:'mva moms merverdiavgift avgift vat 25 15 12 prosent',type:'tool',page:'Avgift'},
  {name:'Engangsavgift bil',desc:'Beregn engangsavgift ved registrering av personbil — vekt og CO₂ (2026)',url:'/avgift/engangsavgift/',tags:'engangsavgift bil import registrering vekt co2 utslipp elbil fritak vrakpant motorvogn avgiftsgruppe a registration tax car',type:'tool',page:'Avgift'},
  {name:'Avskrivning',desc:'Regnskapsmessig og skattemessig avskrivning',url:'/kalkulator/avs/',tags:'avskrivning saldoavskrivning lineær saldo avskrivningsgruppe restverdi',type:'tool',page:'Kalkulator'},
  {name:'NPV / IRR',desc:'Lønnsomhetsanalyse med netto nåverdi og internrente',url:'/kalkulator/npv/',tags:'npv irr nåverdi internrente lønnsomhetsanalyse investeringsanalyse tilbakebetalingstid diskonteringsrente wacc',type:'tool',page:'Kalkulator'},
  {name:'Effektiv rente',desc:'Beregn effektiv årsrente inkl. gebyrer og etableringsavgift',url:'/kalkulator/rente/',tags:'effektiv rente rentekalkulator nominell rente lånekalkulator årsrente etableringsavgift annuitetslån',type:'tool',page:'Kalkulator'},
  {name:'Dekningsbidrag',desc:'Beregn DB%, break-even-mengde og resultat',url:'/kalkulator/dekningsbidrag/',tags:'dekningsbidrag db dg dekningsgrad break-even break even bedrift kalkyle margin selvkost',type:'tool',page:'Kalkulator',sk:'kalkDekningsbidrag'},
  {name:'Tilbud / Anbud',desc:'Tilbudskalkyle med materiell, timer, påslag og MVA + CSV-eksport',url:'/kalkulator/tilbud/',tags:'tilbud anbud kalkyle pristilbud handverker freelance konsulent prising materiell timer mva',type:'tool',page:'Kalkulator',sk:'kalkTilbud'},
  {name:'Feriepenger',desc:'Beregn feriepenger ut fra årslønn og ferieordning',url:'/kalkulator/ferie/',tags:'feriepenger ferie ferielov ferieordning over 60 bonus ferietillegg',type:'tool',page:'Kalkulator'},
  {name:'Valutagevinst',desc:'Beregn gevinst eller tap ved kjøp og salg av valuta',url:'/kalkulator/valgevinst/',tags:'valutagevinst valutatap valuta kjøp salg kurs gevinst skatt',type:'tool',page:'Kalkulator'},
  {name:'Timepris-kalkulator',desc:'Fra nettoårsinntekt til brutto timepris — freelance, konsulent, selvstendig',url:'/kalkulator/timepris/',tags:'timepris time pris freelance konsulent selvstendig naeringsdrivende reverse kalk netto brutto fakturerbar overhead skatt ferie',type:'tool',page:'Kalkulator',sk:'kalkTimepris'},
  {name:'Lover og standarder',desc:'Skatteloven, aksjeloven, merverdiavgiftsloven, bokføringsloven, regnskapsloven og regnskapsstandardene',url:'/lov/',tags:'lov lover standarder skatteloven aksjeloven merverdiavgiftsloven bokføringsloven regnskapsloven regnskapsstandarder nrs god regnskapsskikk lovverk',type:'section',page:'Lover og standarder'},
  {name:'Abonnementskalkulator',desc:'Se totalkostnaden for alle abonnementene dine',url:'/personlig/abo/',tags:'abonnement streaming netflix spotify hbo viaplay subscription månedskostnad',type:'tool',page:'Privatøkonomi'},
  {name:'Aksjer (veiledning)',desc:'Hva er aksjer, risiko, skatt 37,84 % og 5 tips til nybegynnere',url:'/personlig/aksjer/',tags:'aksjer veiledning guide nybegynner risiko skjermingsfradrag utbytte ask aksjesparekonto',type:'concept',page:'Privatøkonomi'},
  {name:'Bilkostnad',desc:'Beregn hva bilen din faktisk koster per måned og km',url:'/personlig/bil/',tags:'bil bilkostnad bilhold kjøretøy drivstoff forsikring bompenger vedlikehold bensin diesel',type:'tool',page:'Privatøkonomi'},
  {name:'Budsjett',desc:'Lag et budsjett for deg selv eller bedriften, med inntekter og utgifter',url:'/personlig/budsjett/',tags:'budsjett økonomi personlig bedrift bedriftsbudsjett driftsresultat inntekt utgift spare penger husholdning',type:'tool',page:'Privatøkonomi'},
  {name:'Foreldrefradrag',desc:'Netto kostnad for barnehage og SFO etter fradrag og søskenmoderasjon',url:'/personlig/fam/',tags:'foreldrefradrag barnehage sfo aks barn søskenmoderasjon familie familieøkonomi barnepass fradrag childcare',type:'tool',page:'Privatøkonomi'},
  {name:'Forbrukslån',desc:'Beregn kostnad ved forbrukslån og sammenlikn renter',url:'/personlig/fbl/',tags:'forbrukslån forbruk lån rente effektivrente kostnad',type:'tool',page:'Privatøkonomi'},
  {name:'Fond og ASK',desc:'Aksjesparekonto, IPS eller vanlig fondskonto — hva passer for deg?',url:'/personlig/konto/',tags:'fond aksjefond ask aksjesparekonto ips fondskonto indeksfond sparing skatt konto bank investering funds',type:'tool',page:'Privatøkonomi'},
  {name:'Lønn etter skatt',desc:'Se hva du faktisk får utbetalt fra timelønnen din',url:'/personlig/lonn/',tags:'lønn timelønn netto brutto utbetalt lønn etter skatt nettolønn',type:'tool',page:'Privatøkonomi'},
  {name:'Sparekalkulator',desc:'Se kraften i rentes rente over tid',url:'/personlig/spare/',tags:'spare sparing rentes rente avkastning fond aksjer investering månedlig',type:'tool',page:'Privatøkonomi'},
  {name:'Studielån',desc:'Beregn stipend, lån og nedbetalingsplan fra Lånekassen',url:'/personlig/studie/',tags:'studielån lånekassen stipend student studie nedbetaling lån utdanning',type:'tool',page:'Privatøkonomi'},
  {name:'Sykepenger og NAV',desc:'Oversikt over sykepenger, dagpenger og NAV-ytelser',url:'/personlig/syk/',tags:'sykepenger nav dagpenger utbetaling arbeidsløs',type:'section',page:'Privatøkonomi'},
  {name:'Teknisk ordliste',desc:'Investeringsbegreper forklart — ETF, opsjoner, obligasjoner, shorting og gearing',url:'/personlig/teknisk/',tags:'ordliste begreper teknisk ips obligasjon opsjon etf shorting gearing utbytte skjermingsfradrag investering glossary',type:'concept',page:'Privatøkonomi'},
  {name:'Regnskap',desc:'Verktøy og kalkulator for regnskap og bokføring',url:'/regnskap/',tags:'regnskap bokføring regnskapsføring avskrivning driftsmiddel',type:'section',page:'Regnskap'},
  {name:'Formueskatt',desc:'Beregn formueskatt med verdsettelsesrabatter',url:'/skatt/formue/',tags:'formue formueskatt verdsettelsesrabatt bolig aksjer eiendom gjeld',type:'tool',page:'Skatt'},
  {name:'Reisefradrag',desc:'Fradrag for reise mellom hjem og arbeidssted',url:'/skatt/reise/',tags:'reisefradrag pendler reise arbeid km kilometer bom bompenger',type:'tool',page:'Skatt'},
  // De to eneste sidene i sitemap som manglet oppføring — «dokumentavgift» ga
  // «Ingen treff» selv om kalkulatoren har ligget ute lenge.
  {name:'Dokumentavgift og tinglysing',desc:'Dokumentavgift 2,5 % og tinglysingsgebyr ved boligkjøp',url:'/boliglan/dok/',tags:'dokumentavgift tinglysing tinglysingsgebyr boligkjøp borettslag nybygg arv fritak omkostninger',type:'tool',page:'Boliglån'},
  // Gruppe B (14.11.2026): tre nye kalkulatorer
  {name:'Prosentregning',desc:'Hvor mange prosent, økning og nedgang, pris etter rabatt og pris uten mva',url:'/kalkulator/prosent/',tags:'prosent prosentregning prosentkalkulator rabatt rabattkalkulator økning nedgang endring i prosent prosentpoeng pris før rabatt mva uten mva ta ut mva percentage percent discount',type:'tool',page:'Kalkulator'},
  {name:'Prosent og vekstfaktor',desc:'Reglene fra 10. klasse med eksempler du kan endre, oppgaver med løsning og jukselapp',url:'/kalkulator/vekstfaktor/',tags:'vekstfaktor prosent og vekstfaktor prosentregning regler 10. klasse ungdomsskole matte matematikk veien om 1 % veien om en prosent rabatt prisøkning opprinnelig pris pris før rabatt renters rente rentes rente prosentpoeng oppgaver øve jukselapp growth factor',type:'tool',page:'Kalkulator'},
  {name:'Dager mellom datoer',desc:'Dager, uker og virkedager mellom to datoer, eller legg til dager med norske helligdager',url:'/kalkulator/datoer/',tags:'dager mellom datoer datokalkulator dagskalkulator virkedager arbeidsdager uker helligdager påske pinse kristi himmelfart legge til dager frist days between dates working days business days',type:'tool',page:'Kalkulator'},
  {name:'Kroneverdi og inflasjon',desc:'Hva et beløp fra et tidligere år er verdt i dag, regnet med konsumprisindeksen',url:'/kalkulator/kroneverdi/',tags:'kroneverdi inflasjon kpi konsumprisindeks prisvekst kjøpekraft verdien av penger prisstigning priskalkulator ssb inflation purchasing power',type:'tool',page:'Kalkulator'},
  {name:'Lag skattemelding',desc:'Gå gjennom skattemeldingen steg for steg med et eksempel',url:'/skatt/skattemelding/',tags:'skattemelding selvangivelse skatteoppgjør lever levere restskatt tilbake penger tilgode fradrag eksempel steg for steg',type:'tool',page:'Skatt'},
  {name:'Skattemelding for aksjeselskap',desc:'Fra resultatet i regnskapet til skattepliktig inntekt og 22 % skatt',url:'/skatt/skattemelding/#as',tags:'skattemelding aksjeselskap as selskapsskatt skattepliktig inntekt permanente midlertidige forskjeller fritaksmetoden representasjon saldoavskrivning underskudd næringsspesifikasjon',type:'tool',page:'Skatt'},
  {name:'Skattemelding for enkeltpersonforetak',desc:'Næringsinntekt, personinntekt og skjermingsfradrag i eierens skattemelding',url:'/skatt/skattemelding/#enk',tags:'skattemelding enkeltpersonforetak enk næringsinntekt personinntekt skjermingsfradrag trygdeavgift 10,8 næringsdrivende forskuddsskatt',type:'tool',page:'Skatt'},
  // ══════ AVANSERT (2026-11-15): Finans + Avansert skatt, flyttet fra /modellering/ og /skatt/avansert/ ══════
  {name:'Avansert',desc:'Vanskelige spørsmål forklart enkelt: verdsettelse, prognose, skatteregler og IFRS for selskaper',url:'/avansert/',tags:'avansert vanskelig komplisert finans skatt selskap bedrift verdsettelse prognose fusjon fisjon omdanning ifrs advanced section',type:'section',page:'Avansert'},
  // Avansert skatt (avansert/skatt/): oversikten og de 11 temasidene.
  {name:'Avansert skatt',desc:'Fusjon, fisjon, omdanning, rentebegrensning, SkatteFUNN og seks andre regler for selskaper',url:'/avansert/skatt/',tags:'avansert skatt selskap selskapsskatt konsern omorganisering skattefri fusjon fisjon omdanning rentebegrensning skattefunn underskudd fritaksmetoden advanced corporate tax',type:'section',page:'Avansert'},
  {name:'Trekke fra nå eller over flere år',desc:'Når en utgift kan trekkes fra med en gang, og når den må aktiveres og avskrives',url:'/avansert/skatt/aktivering-fradrag/',tags:'aktivering aktivere fradrag avskrivning vedlikehold påkostning driftsmiddel 30000 saldo kostnadsføre capitalize expense',type:'concept',page:'Avansert'},
  {name:'Omdanning til AS',desc:'Enkeltpersonforetak, ANS, DA eller KS til aksjeselskap uten skatt nå',url:'/avansert/skatt/omdanning/',tags:'omdanning omdanne enk enkeltpersonforetak ans da ks til as aksjeselskap skattefri kontinuitet 11-20 conversion',type:'concept',page:'Avansert'},
  {name:'ANS, DA og KS: eierne betaler skatten',desc:'Deltakermodellen: skatt på overskudd og på det eierne tar ut',url:'/avansert/skatt/deltakerlignede-selskap/',tags:'deltakerlignet deltakerfastsetting ans da ks ansvarlig selskap kommandittselskap deltakermodellen utdeling skjerming partnership',type:'concept',page:'Avansert'},
  {name:'Kjøpe innmaten i en bedrift',desc:'Virksomhetskjøp: kjøpesummen fordeles på eiendelene, goodwill og tomt',url:'/avansert/skatt/virksomhetskjop-innmat/',tags:'virksomhetskjøp innmat innmatssalg kjøpe bedrift eiendeler goodwill avskrivning tomt asset deal',type:'concept',page:'Avansert'},
  {name:'Når et AS eier aksjer i utlandet',desc:'Fritaksmetoden, lavskatteland og tap på utenlandske aksjer',url:'/avansert/skatt/utenlandske-aksjer/',tags:'utenlandske aksjer fritaksmetoden lavskatteland eøs utbytte gevinst tap 10 prosent 2-38 foreign shares',type:'concept',page:'Avansert'},
  {name:'Tap på lån og andre krav',desc:'Når tap på fordringer gir fradrag, og når det er stengt mellom nærstående',url:'/avansert/skatt/tap-fordringer/',tags:'tap på fordringer tap på lån kundefordring nærstående 90 prosent konstatert tap bad debt',type:'concept',page:'Avansert'},
  {name:'SkatteFUNN',desc:'Fradrag i skatten for 19 % av kostnadene til godkjente forskningsprosjekter',url:'/avansert/skatt/skattefunn/',tags:'skattefunn forskning utvikling fou skattefradrag 19 prosent timesats forskningsrådet r&d tax credit',type:'concept',page:'Avansert'},
  {name:'Fusjon',desc:'To selskaper blir ett uten skatt nå, så lenge vilkårene er oppfylt',url:'/avansert/skatt/fusjon/',tags:'fusjon fusjonere slå sammen selskaper skattefri kontinuitet vederlag 20 prosent merger',type:'concept',page:'Avansert'},
  {name:'Fisjon',desc:'Et aksjeselskap deles i to eller flere uten skatt nå',url:'/avansert/skatt/fisjon/',tags:'fisjon fisjonere dele selskap skattefri kontinuitet demerger split',type:'concept',page:'Avansert'},
  {name:'Kjøpe et selskap med underskudd',desc:'Når underskuddet følger med inn i konsernet, og når det faller bort',url:'/avansert/skatt/nytt-konsernselskap-skatteposisjoner/',tags:'underskudd kjøpe selskap med underskudd 14-90 konsernbidrag skatteposisjoner hovedformål tax loss carryforward nol',type:'concept',page:'Avansert'},
  {name:'Rentebegrensning',desc:'Tak på rentefradraget når selskapet har store renteutgifter: 25 % av skattemessig EBITDA',url:'/avansert/skatt/rentebegrensning/',tags:'rentebegrensning rentefradrag renteregelen 6-41 ebitda 25 prosent terskelbeløp 5 millioner interest limitation',type:'concept',page:'Avansert'},
  // Finans (avansert/finans/): DCF og treårsprognose.
  {name:'Finans',desc:'Verdsettelse med DCF og treårsprognose med resultat, balanse og kontantstrøm',url:'/avansert/finans/',tags:'finans finansiell modellering finansmodell modell verdsettelse prognose budsjett selskap verdi section',type:'section',page:'Avansert'},
  {name:'Verdsettelse (DCF)',desc:'Hva er selskapet verdt? Fri kontantstrøm, WACC, terminalverdi og verdi per aksje',url:'/avansert/finans/dcf/',tags:'dcf verdsettelse verdivurdering selskapsverdi aksjeverdi verdi per aksje kontantstrømmodell diskontert kontantstrøm fri kontantstrøm wacc kapitalkostnad avkastningskrav capm beta terminalverdi gordon nåverdi følsomhet enterprise value discounted cash flow valuation',type:'tool',page:'Avansert'},
  {name:'Treårsprognose',desc:'Resultat, balanse og kontantstrøm for tre år som henger sammen',url:'/avansert/finans/prognose/',tags:'prognose treårsprognose budsjett resultatbudsjett balansebudsjett likviditetsbudsjett kontantstrømprognose finansmodell tremodell three statement model forecast fremskrivning vekst margin arbeidskapital investeringer',type:'tool',page:'Avansert'},
  // IFRS (avansert/ifrs/): hvem som må, NRS og IFRS side om side, og alle standardene.
  {name:'IFRS: de internasjonale regnskapsstandardene',desc:'Hvem som må bruke IFRS, forskjellene fra NRS og alle standardene forklart kort',url:'/avansert/ifrs/',tags:'ifrs ias internasjonale regnskapsstandarder iasb børsnotert konsernregnskap ifrs-standardene international financial reporting standards',type:'concept',page:'Avansert'},
  {name:'Hvem må bruke IFRS?',desc:'Aksjer eller obligasjoner på regulert marked gir plikt for konsernregnskapet, regnskapsloven § 3-9',url:'/avansert/ifrs/#ifrs-hvem',tags:'hvem må bruke ifrs plikt børs børsnotert oslo børs regulert marked 3-9 ias-forordningen ifrs-forskriften børsnotering',type:'concept',page:'Avansert'},
  {name:'Forenklet IFRS',desc:'IFRS med norske unntak for utbytte, konsernbidrag og konsernintern leie',url:'/avansert/ifrs/#ifrs-forenklet',tags:'forenklet ifrs forenklet anvendelse internasjonale regnskapsstandarder datterselskap ifrs-konsern simplified ifrs',type:'concept',page:'Avansert'},
  {name:'NRS og IFRS side om side',desc:'Forskjellene mellom norsk regnskapsskikk og IFRS i ni temaer, med eksempler',url:'/avansert/ifrs/#ifrs-nrs',tags:'nrs ifrs forskjeller forskjell sammenligning god regnskapsskikk ngaap norsk regnskapsstandard versus',type:'concept',page:'Avansert'},
  {name:'IFRS 16 Leieavtaler',desc:'Leie i balansen som bruksrett og leiegjeld, med regneeksempel',url:'/avansert/ifrs/#ifrs-driftsmidler',tags:'ifrs 16 leieavtaler leasing leie bruksrett leiegjeld leieforpliktelse nrs 14 lease right of use',type:'concept',page:'Avansert'},
  {name:'IFRS 18',desc:'Ny standard for resultatregnskapet fra 2027, erstatter IAS 1',url:'/avansert/ifrs/#ifrs-18',tags:'ifrs 18 ias 1 presentasjon resultatregnskap driftsresultat delsum nøkkeltall 2027 ny standard presentation disclosure',type:'concept',page:'Avansert'},
  {name:'Alle IFRS- og IAS-standardene',desc:'Hver standard forklart kort, og om den gjelder i Norge',url:'/avansert/ifrs/#ifrs-standardene',tags:'ifrs ias liste standarder ifrs 9 ifrs 15 ias 12 ias 19 ias 36 ias 37 ifrs 19 ifrs 20 oversikt',type:'concept',page:'Avansert'}
];

/* Forsiden har sin egen søke-UI og kjørte på en lokal 19-treffs kopi av dette
   registeret — 14 av 18 verktøynavn ga «Ingen treff» fra hovedinngangen.
   Registeret eksponeres her så forsiden kan lese det samme, uten at det
   finnes to lister som driver fra hverandre. Hele fila er en IIFE, så uten
   dette er SEARCH_DATA utilgjengelig utenfra. */
window.HVT_SEARCH_DATA = SEARCH_DATA;

/* ─── Foreslåtte (popular searches — translated) ─── */
var SUGGESTED = [
  {labelKey:'suggestLonn',    fallback:'Lønn etter skatt', url:'/personlig/lonn/'},
  {labelKey:'suggestBoliglan',fallback:'Boliglån',         url:'/boliglan/mor/'},
  {labelKey:'suggestKalk',    fallback:'Kalkulator',       url:'/kalkulator/'},
  {labelKey:'suggestBsu',     fallback:'BSU',              url:'/boliglan/bsu/'},
  {labelKey:'suggestMva',     fallback:'MVA',              url:'/avgift/vat/'},
  {labelKey:'suggestBilkost', fallback:'Bilkostnad',       url:'/personlig/bil/'},
  {labelKey:'suggestFerie',   fallback:'Feriepenger',      url:'/kalkulator/ferie/'},
  {labelKey:'suggestBudsjett',fallback:'Budsjett',         url:'/personlig/budsjett/'},
  {labelKey:'suggestStudie',  fallback:'Studielån',        url:'/personlig/studie/'}
];

/* ─── Type labels (translated) ─── */
function typeLabel(type){
  if(type==='tool') return T('searchTagTool','Verktøy');
  if(type==='concept') return T('searchTagConcept','Begrep');
  if(type==='law') return T('searchTagLaw','Lov');
  if(type==='question') return T('searchTagQuestion','Spørsmål');
  return '';
}

/* ─── Normalize string for matching ─── */
// Unicode-safe: preserves letters in ALL scripts (Latin, Cyrillic, Arabic,
// CJK, Ge'ez/Tigrinya, etc.) while stripping punctuation and diacritics.
// This is what allows search to work in every supported language.
function norm(s){
  if(s==null) return '';
  var out = String(s).toLowerCase();
  // Norwegian/Danish/Swedish special handling — map to Latin equivalents so
  // searches work regardless of whether the user types ø/o, æ/ae, å/a.
  out = out.replace(/æ/g,'ae').replace(/ø/g,'o').replace(/å/g,'a');
  // Strip combining diacritics (é→e, ü→u, ś→s, ą→a, etc.)
  try { out = out.normalize('NFD').replace(/[\u0300-\u036f]/g,''); } catch(e){}
  // Keep unicode letters + digits + spaces, replace everything else with space.
  try { out = out.replace(/[^\p{L}\p{N} ]/gu, ' '); }
  catch(e){ out = out.replace(/[^a-z0-9 ]/g,' '); }
  return out.replace(/\s+/g,' ').trim();
}

/* ─── Section detection (E192 — section-first search) ───
   Each tool/concept URL begins with its section prefix. We use this both to
   detect which section the *current page* belongs to, and to group results so
   the page's own tools surface first. Returns the canonical `page` label used
   in SEARCH_DATA, or null for the homepage / unknown paths. */
var SECTION_BY_PREFIX = [
  ['/personlig/', 'Privatøkonomi'],
  ['/skatt/',     'Skatt'],
  ['/avgift/',    'Avgift'],
  ['/boliglan/',  'Boliglån'],
  ['/selskap/',   'Selskap'],
  ['/kalkulator/','Kalkulator'],
  ['/regnskap/',  'Regnskap'],
  ['/lov/',       'Lover og standarder'],
  ['/kalkyle/',   'Kalkyle'],
  ['/avansert/',  'Avansert']
];
function sectionFromUrl(url){
  if(!url) return null;
  for(var i=0;i<SECTION_BY_PREFIX.length;i++){
    if(url.indexOf(SECTION_BY_PREFIX[i][0]) === 0) return SECTION_BY_PREFIX[i][1];
  }
  return null;
}
// Section of the page the search bar lives on — set once in initSearch().
var CURRENT_SECTION = null;

/* ─── URL → translation key map ───
   Maps each tool URL to a list of keys in R() whose translated values should
   be included in the item's multilingual search haystack. Keeps SEARCH_DATA
   clean and makes it trivial to add more mappings later. */
var URL_TO_I18N_KEYS = {
  // Privatøkonomi
  '/personlig/budsjett/':          ['budsjettTitle','budsjettDesc','budsjettHowtoTitle','budsjettHowtoDesc','tabPerso','dashDescPerso'],
  '/personlig/bil/':               ['bilTitle','bilDesc'],
  '/personlig/spare/':             ['spareTitle','spareDesc'],
  '/personlig/studie/':            ['studieTitle','studieDesc'],
  '/personlig/lonn/':              ['lonnTitle','lonnDesc','lonnHowtoTitle','lonnHowtoDesc'],
  '/personlig/abo/':               ['aboTitle','aboDesc'],
  // Boliglån
  '/boliglan/mor/':        ['morTitle','morDesc','morInfoTitle','morInfoDesc','tabMor'],
  '/boliglan/maxlan/':     ['maxlanTitle','maxlanDesc'],
  '/boliglan/bvl/':        ['bvlTitle','bvlDesc'],
  '/boliglan/bsu/':       ['morBsuTitle','morBsuDesc'],
  // Kalkulator (fagkalkulatorer)
  '/kalkulator/':                  ['tabBasic','cmBasic','cmLabel'],
  '/kalkulator/enkel/':            ['cmBasic'],
  '/kalkulator/scientific/':       ['cmScientific'],
  '/kalkulator/unit/':             ['cmUnit'],
  '/kalkulator/finance/':          ['cmFinance','cmFinCalcs'],
  '/avgift/aga/':                  ['lblAga','agaRTotal','agaSal','salAgaTitle','salAgaDesc'],
  '/kalkulator/avs/':              ['lblAvs'],
  '/kalkulator/ferie/':            ['lblFerie','agaFerie','lonnRlFeriepenger'],
  '/kalkulator/rente/':            ['lblRente','renteEffLabel','renteAmountLabel','renteIntro'],
  '/kalkulator/valgevinst/':       ['lblValgevinst'],
  '/kalkulator/likviditet/':       ['lblLikvid','likvidIntro'],
  '/kalkulator/npv/':              ['npvTitle','npvDesc','cmFcNpv'],
  '/kalkulator/dekningsbidrag/':  ['kalkDekningsbidragTitle','kalkDekningsbidragSubtitle','kalkToolDbTitle','kalkToolDbDesc'],
  '/personlig/pensjon/':           ['lblPensjon','pensjonHint'],
  '/kalkulator/tilbud/':          ['kalkTilbudHeroTitle','kalkTilbudHeroDesc','kalkTilbudHowtoTitle'],
  '/kalkulator/lonnut/':           ['lblLvu','lvuRSal','lvuRDiv','lvuGross'],
  // Skatt
  '/skatt/inntekt/':               ['salTitle','salDesc','tabSal','cmFcSal','skattHeroToolInntektTitle'],
  '/skatt/uttak/':                 ['uttakTitle','uttakDesc','tabSal'],
  '/skatt/utbytte/':               ['utdelingTitle','utdelingDesc','tabSal'],
  '/skatt/formue/':                ['formueTitle','formueDesc'],
  '/skatt/reise/':                 ['reiseTitle','reiseDesc'],
  // Avgift
  '/avgift/vat/':                  ['vatTitle','vatDesc','tabVat','cmFcVat'],
  '/avgift/vat/#vat-adj-section':  ['adjTitle','adjDesc','tabVat'],
  // Selskap
  '/selskap/#selskap-velg-card':    ['tabSelskap','dashDescSelskap'],
  '/selskap/#selskap-as-card':     ['tabSelskap','dashDescSelskap'],
  '/selskap/#selskap-enk-card':    ['tabSelskap','dashDescSelskap'],
  '/selskap/#selskap-ans-card':    ['tabSelskap','dashDescSelskap'],
  '/selskap/#selskap-ks-card':     ['tabSelskap','dashDescSelskap'],
  '/selskap/#selskap-andre-card':  ['tabSelskap','dashDescSelskap'],
  '/selskap/#selskap-compare-card':['tabSelskap','dashDescSelskap'],
  '/selskap/#selskap-skatt-card':  ['tabSelskap','dashDescSelskap'],
  '/selskap/#selskap-reg-card':    ['tabSelskap','dashDescSelskap'],
  '/selskap/aksjeutvanning/':      ['selskapAksjeutvHero','selskapAksjeutvLead','tabSelskap','dashDescSelskap']
};

/* ─── URL → display key map ───
   Maps each search item's URL to translation keys for the DISPLAYED
   title and description. Used when rendering result rows so the
   dropdown respects the active UI language. Falls back to the
   hardcoded Norwegian name/desc when a key is missing or empty.
   Navn og beskrivelser som mangler her, oversettes av _ph-ordboka i
   core.js (hele teksten, f.eks. «Enkel kalkulator» → «Simple calculator»).
   notNo: gjelder ikke på norsk — der vises teksten i SEARCH_DATA
   (nøkkelen er ofte en kort etikett, f.eks. «Abonnement»). */
var URL_TO_DISPLAY = {
  // Privatøkonomi
  '/personlig/budsjett/':         {title:'budsjettTitle', desc:'budsjettDesc', notNo:true},
  '/personlig/lonn/':             {title:'lonnTitle',     desc:'lonnDesc', notNo:true},
  '/personlig/bil/':              {title:'bilTitle',      desc:'bilDesc', notNo:true},
  '/personlig/spare/':            {desc:'spareDesc',      notNo:true},
  '/personlig/abo/':              {title:'aboTitle',      notNo:true},
  // Boliglån
  '/boliglan/mor/':       {title:'morTitle',      desc:'morDesc'},
  '/boliglan/maxlan/':    {title:'maxlanTitle',   desc:'maxlanDesc'},
  '/boliglan/bvl/':       {title:'bvlTitle',      desc:'bvlDesc'},
  '/boliglan/bsu/':      {title:'morBsuTitle',   desc:'morBsuDesc'},
  // Kalkulator
  '/kalkulator/timer/':           {title:'timerTitle',    desc:'timerSearchDesc'},
  '/avgift/aga/':                 {title:'lblAga',        notNo:true},
  '/kalkulator/valgevinst/':      {title:'lblValgevinst', notNo:true},
  '/kalkulator/npv/':             {title:'npvTitle',      notNo:true},
  '/kalkulator/dekningsbidrag/': {title:'kalkToolDbTitle', desc:'kalkToolDbDesc'},
  '/personlig/pensjon/':          {title:'lblPensjon',    notNo:true},
  // Skatt — salTitle er «Lønn etter skatt», samme navn som /personlig/lonn/
  '/skatt/inntekt/':              {title:'skattHeroToolInntektTitle', notNo:true},
  '/skatt/uttak/':                {title:'uttakTitle',    notNo:true},
  '/skatt/formue/':               {title:'formueTitle',   notNo:true},
  // Avgift
  '/avgift/vat/#vat-adj-section': {title:'adjTitle',      notNo:true},
  // Selskap
  '/selskap/#selskap-velg-card':    {title:'selskapVelgTitle',    desc:'selskapVelgDesc'},
  '/selskap/#selskap-enk-card':     {title:'selskapEnkTitle',     desc:'selskapEnkDesc'},
  '/selskap/#selskap-as-card':      {title:'selskapAsTitle',      desc:'selskapAsDesc'},
  '/selskap/#selskap-ans-card':     {title:'selskapAnsTitle',     desc:'selskapAnsDesc'},
  '/selskap/#selskap-ks-card':      {title:'selskapKsTitle',      desc:'selskapKsDesc'},
  '/selskap/#selskap-compare-card': {title:'selskapCompareTitle', desc:'selskapCompareDesc'},
  '/selskap/#selskap-reg-card':     {title:'selskapRegTitle',     desc:'selskapRegDesc'},
  '/selskap/#selskap-andre-card':   {title:'selskapAndreTitle',   desc:'selskapAndreDesc'},
  '/selskap/aksjeutvanning/':       {title:'selskapAksjeutvHero', desc:'selskapAksjeutvLead'}
};

/* ─── Page label → translation key ───
   Maps the hardcoded Norwegian `page` strings in SEARCH_DATA to
   translation keys so the "page" chip in each result also
   follows the active UI language. */
var PAGE_KEY = {
  'Privatøkonomi': 'tabNpv',
  'Boliglån':          'tabMor',
  'Kalkulator':        'tabBasic',
  'Skatt':             'tabSal',
  'Avgift':            'tabVat',
  'Selskap':           'tabSelskap'
};

/* ─── Resolve display strings for a search item ───
   Returns {name, desc, page} with translations applied when available.
   Title/desc translation is only applied to tool items — several
   concepts and laws legitimately share a URL with a tool (e.g.
   Annuitetslån concept + Boliglånskalkulator tool both on
   /boliglan/mor/), and we must not collapse those distinct
   entries into the same displayed name. Page label is always
   translated since it's purely a category. */
function resolveDisplay(item){
  var out = { name: item.name, desc: item.desc, page: item.page };
  try {
    var r = (typeof R === 'function') ? R() : null;
    if(!r) return out;
    var lang = (typeof region !== 'undefined') ? region : 'no';
    if(item.type === 'tool'){
      var disp = URL_TO_DISPLAY[item.url];
      if(disp && !(lang === 'no' && disp.notNo)){
        if(disp.title && typeof r[disp.title]==='string' && r[disp.title].trim()) out.name = r[disp.title];
        if(disp.desc  && typeof r[disp.desc]==='string'  && r[disp.desc].trim())  out.desc = r[disp.desc];
      }
    } else if(item.sk && r.searchDn && r.searchDn[item.sk]){
      // Concept/law items: look up translated display name by sk key
      out.name = r.searchDn[item.sk];
      if(r.searchDs && r.searchDs[item.sk]) out.desc = r.searchDs[item.sk];
    }
    var pk = PAGE_KEY[item.page];
    if(pk && typeof r[pk]==='string' && r[pk].trim()) out.page = r[pk];
  } catch(e){}
  return out;
}

/* ─── Multilingual haystack cache ─── */
// For each item, precompute a haystack that includes translated strings from
// the currently active language dictionary. Rebuilds when the language
// changes. This lets users type in their own language and still find tools.
var _i18nHaystacks = null;
var _i18nLang = null;
function buildI18nHaystacks(){
  try {
    var r = (typeof R === 'function') ? R() : null;
    if(!r) return null;
    // Collect all translated string values from R() into one big blob.
    var allVals = [];
    for(var k in r){
      if(Object.prototype.hasOwnProperty.call(r,k)){
        var v = r[k];
        if(typeof v === 'string') allVals.push(v);
        else if(Array.isArray(v)){
          // Flatten arrays of strings / nested arrays one level deep
          for(var i2=0;i2<v.length;i2++){
            if(typeof v[i2]==='string') allVals.push(v[i2]);
            else if(Array.isArray(v[i2])) allVals.push(v[i2].join(' '));
          }
        }
      }
    }
    var globalBlob = norm(allVals.join(' '));
    // Per-item i18n haystacks: resolve translation keys from URL_TO_I18N_KEYS
    // (or item.i18nKeys) and normalize the resulting strings.
    var hays = [];
    for(var i=0; i<SEARCH_DATA.length; i++){
      var it = SEARCH_DATA[i];
      var parts = [];
      var keys = it.i18nKeys || URL_TO_I18N_KEYS[it.url] || null;
      if(keys){
        for(var j=0;j<keys.length;j++){
          var kk=keys[j];
          var val=r[kk];
          if(!val) continue;
          if(typeof val==='string') parts.push(norm(val));
          else if(Array.isArray(val)) parts.push(norm(val.join(' ')));
        }
      }
      // Per-item translated keywords (searchKw[sk]) — primary source of
      // multilingual search terms for concepts, laws, and tools whose
      // URLs aren't in URL_TO_I18N_KEYS.
      if(it.sk && r.searchKw && r.searchKw[it.sk]){
        parts.push(norm(r.searchKw[it.sk]));
      }
      hays.push(parts.join(' '));
    }
    return {perItem:hays, global:globalBlob};
  } catch(e){ return null; }
}
function getI18nHaystacks(){
  var curLang = (typeof region !== 'undefined') ? region : 'no';
  if(!_i18nHaystacks || _i18nLang !== curLang){
    _i18nHaystacks = buildI18nHaystacks();
    _i18nLang = curLang;
  }
  return _i18nHaystacks;
}

/* ─── Score a search item against query ─── */
function scoreItem(item, q, itemIdx, hays){
  var qn = norm(q);
  var words = qn.split(' ').filter(Boolean);
  if(!words.length) return 0;

  var nameN = norm(item.name);
  var descN = norm(item.desc);
  var tagsN = norm(item.tags);
  // Append per-item translated haystack (if available) to the tag bag so
  // queries in the active UI language can hit translated names/descriptions.
  var i18nN = '';
  if(hays && hays.perItem && hays.perItem[itemIdx]){
    i18nN = hays.perItem[itemIdx];
    if(i18nN){ tagsN = tagsN + ' ' + i18nN; }
  }
  var score = 0;

  // Exact name match → highest
  if(nameN === qn) score += 100;
  // Prefiks teller fullt bare på ordgrense: «avanse» skal ikke gi «Avansert» 80.
  else if(nameN.indexOf(qn) === 0) score += /[a-z0-9æøå]/.test(nameN.charAt(qn.length)) ? 30 : 80;
  else if(nameN.indexOf(qn) >= 0) score += 60;
  // Søket er et helt ord i navnet eller taggene → klart relevant.
  if((' ' + nameN + ' ' + tagsN + ' ').indexOf(' ' + qn + ' ') >= 0) score += 60;

  // Word-by-word matching
  var matched = 0;
  for(var i=0; i<words.length; i++){
    var w = words[i];
    if(nameN.indexOf(w) >= 0) { score += 20; matched++; }
    else if(tagsN.indexOf(w) >= 0) { score += 10; matched++; }
    else if(descN.indexOf(w) >= 0) { score += 5; matched++; }
    else {
      var tagWords = tagsN.split(' ');
      var found = false;
      for(var j=0; j<tagWords.length; j++){
        if(tagWords[j].indexOf(w) === 0){ score += 8; matched++; found = true; break; }
      }
      if(!found){
        // Also try prefix in name words
        var nameWords = nameN.split(' ');
        for(var k=0; k<nameWords.length; k++){
          if(nameWords[k].indexOf(w) === 0){ score += 12; matched++; break; }
        }
      }
    }
  }

  if(matched < words.length) return 0;

  // Type priority
  if(item.type === 'section') score += 30;
  else if(item.type === 'tool') score += 15;
  else if(item.type === 'concept') score += 5;

  // Section-first boost (E192): nudge the current page's own tools up so they
  // survive the result cap. Final here/else ordering is enforced by grouping.
  if(CURRENT_SECTION && sectionFromUrl(item.url) === CURRENT_SECTION) score += 25;

  return score;
}

/* ─── Lazy-load search-intents.js (80KB) — only when search is actually used.
   Pages without search never pay the download. matchIntent() returns null
   gracefully if not yet loaded (race-safe for first keystroke). */
var __hvtIntentsLoadStarted = false;
function loadSearchIntents(){
  if(__hvtIntentsLoadStarted || window.SEARCH_INTENTS) return;
  __hvtIntentsLoadStarted = true;
  var s = document.createElement('script');
  s.src = '/shared/search-intents.js?v=v5';
  s.async = true;
  document.head.appendChild(s);
}

/* ─── Ordlista (shared/ordliste.js) — lastes først når noen bruker søket.
   Hvert ord blir et begrep i søket. Har ordet en egen god side (direkte:1),
   går treffet dit; ellers til ordet på /ordliste/. Ord som allerede har en
   oppføring med samme navn her, hoppes over — den gamle vinner. */
var __hvtOrdStarted = false;
function loadOrdliste(){
  if(__hvtOrdStarted) return;
  __hvtOrdStarted = true;
  if(window.HVT_ORDLISTE){ mergeOrdliste(); return; }
  var s = document.createElement('script');
  s.src = '/shared/ordliste.js?v=v541';
  s.async = true;
  s.onload = mergeOrdliste;
  document.head.appendChild(s);
}
// Navnet uten forklaring i parentes eller etter tankestrek: «Arbeidsgiveravgift (AGA)» → «arbeidsgiveravgift»
function baseName(s){ return norm(String(s || '').split(/ — | \(/)[0]); }
function mergeOrdliste(){
  var list = window.HVT_ORDLISTE;
  if(!list || !list.length || mergeOrdliste.done) return;
  mergeOrdliste.done = true;
  var finnes = {};
  for(var i=0; i<SEARCH_DATA.length; i++){ var k = baseName(SEARCH_DATA[i].name); if(!finnes[k]) finnes[k] = SEARCH_DATA[i]; }
  for(var j=0; j<list.length; j++){
    var o = list[j];
    var gammel = finnes[baseName(o.ord)];
    if(gammel){
      // Den gamle oppføringen vinner, men får ordlistas søkeord, så de ikke går tapt
      if(o.alias && o.alias.length){ gammel.tags = (gammel.tags || '') + ' ' + o.alias.join(' '); gammel.alias = (gammel.alias || []).concat(o.alias); }
      continue;
    }
    SEARCH_DATA.push({
      name: o.ord, desc: o.tekst,
      url: (o.direkte && o.side) ? o.side : '/ordliste/#' + o.id,
      tags: (o.alias || []).join(' '), type: 'concept', page: o.omr, alias: o.alias || []
    });
  }
  _i18nHaystacks = null;
  // Skriver noen allerede, vises treffene på nytt med ordene med
  var inp = document.getElementById('search-input') || document.getElementById('searchInput');
  if(inp && inp.value && inp.value.trim() && document.activeElement === inp) inp.dispatchEvent(new Event('input'));
}
window.__mergeOrdliste = mergeOrdliste;

/* ─── Question-suggestion matcher (2026-04-20) ─── */
/* Triggers when query starts with Norwegian question-word. Returns array of
   matching questions from SEARCH_INTENTS[section].questions. All-words-present
   substring match so "hvordan mva" matches "hvordan beregne mva". */
var Q_PREFIXES = ['hvordan','hva er','hva koster','hva betyr','hvor mye','hvor mange','når','hvorfor','hvem','hvilken','hvilke','kan jeg','er det'];
var Q_ACRONYMS = /\b(mva|aga|bsu|npv|irr|otp|ips|ask|as|asa|ans|da|ks|nuf|enk|nav|moms|eps|bps|ebit|wacc|roce|roe|kpi|sifo|eu|eøs|sepa|iban|bic|kid)\b/gi;
function formatQuestion(s){
  if(!s) return '';
  s = s.charAt(0).toUpperCase() + s.slice(1);
  s = s.replace(Q_ACRONYMS, function(m){ return m.toUpperCase(); });
  if(!/[?!.]$/.test(s)) s += '?';
  return s;
}
function matchQuestions(q){
  if(typeof window.SEARCH_INTENTS !== 'object' || !window.SEARCH_INTENTS) return [];
  var qn = q.toLowerCase().trim();
  if(!qn) return [];
  var isQ = false;
  for(var p=0;p<Q_PREFIXES.length;p++){
    var pref = Q_PREFIXES[p];
    if(qn.indexOf(pref) === 0){ isQ = true; break; }
    if(qn.length >= 3 && pref.indexOf(qn) === 0){ isQ = true; break; }
  }
  if(!isQ) return [];
  var words = qn.split(/\s+/).filter(Boolean);
  var bySection = {};
  for(var section in window.SEARCH_INTENTS){
    var data = window.SEARCH_INTENTS[section];
    if(!data || !data.questions) continue;
    var targetMap = {};
    (data.targets||[]).forEach(function(t){ targetMap[t.id] = t; });
    bySection[section] = [];
    for(var i=0;i<data.questions.length;i++){
      var qi = data.questions[i];
      var qt = (qi.q||'').toLowerCase();
      var allIn = true;
      for(var w=0;w<words.length;w++){ if(qt.indexOf(words[w]) < 0){ allIn = false; break; } }
      if(!allIn) continue;
      var t = targetMap[qi.target];
      if(!t || !t.url) continue;
      var startsWith = qt.indexOf(qn) === 0 ? 1 : 0;
      bySection[section].push({
        url: t.url,
        name: formatQuestion(qi.q),
        desc: (t.name||'') + (t.description ? ' — ' + t.description : ''),
        section: section,
        _rank: startsWith
      });
    }
    bySection[section].sort(function(a,b){ return b._rank - a._rank; });
  }
  // Round-robin interleave across sections so no single section hogs all slots
  var out = [];
  var sections = Object.keys(bySection);
  var maxLen = 0;
  for(var s=0;s<sections.length;s++){ if(bySection[sections[s]].length > maxLen) maxLen = bySection[sections[s]].length; }
  for(var idx=0; idx<maxLen; idx++){
    for(var s2=0; s2<sections.length; s2++){
      var arr = bySection[sections[s2]];
      if(arr[idx]) out.push(arr[idx]);
    }
  }
  return out;
}

/* ─── Intent pre-matcher (Mac-leveranse 2026-04-19) ─── */
// Et nøkkelord treffer bare fra starten av et ord i søket, og korte nøkkelord
// (4 tegn eller færre) bare som hele ord. Før traff «enk» inne i «egenkapital»,
// «budsjett» inne i «likviditetsbudsjett» og «nv» inne i «investering».
function kwHit(qn, kw){
  var i = qn.indexOf(kw);
  while(i >= 0){
    var foran = i === 0 || !/[a-z0-9æøå]/.test(qn.charAt(i - 1));
    var etter = kw.length > 4 || i + kw.length === qn.length || !/[a-z0-9æøå]/.test(qn.charAt(i + kw.length));
    if(foran && etter) return true;
    i = qn.indexOf(kw, i + 1);
  }
  return false;
}
function matchIntent(q){
  if(typeof window.SEARCH_INTENTS !== 'object' || !window.SEARCH_INTENTS) return null;
  var qn = q.toLowerCase().trim();
  if(!qn) return null;
  for(var section in window.SEARCH_INTENTS){
    var data = window.SEARCH_INTENTS[section];
    if(!data) continue;
    var targetMap = {};
    (data.targets||[]).forEach(function(t){ targetMap[t.id] = t; });
    var intents = data.intents || [];
    for(var i=0; i<intents.length; i++){
      var it = intents[i];
      var qMatch = (it.q||'').toLowerCase() === qn;
      var kwMatch = false;
      var kws = it.keywords || [];
      for(var j=0; j<kws.length; j++){
        if(kws[j] && kwHit(qn, kws[j].toLowerCase())){ kwMatch = true; break; }
      }
      if(qMatch || kwMatch){
        var t = targetMap[it.target];
        if(t && t.url) return { url:t.url, name:t.name, desc:t.description };
      }
    }
  }
  return null;
}

/* ─── Search function ─── */
function search(q){
  if(!q || !q.trim()) return [];
  var hays = getI18nHaystacks();
  var results = [];
  for(var i=0; i<SEARCH_DATA.length; i++){
    var s = scoreItem(SEARCH_DATA[i], q, i, hays);
    if(s > 0) results.push({item:SEARCH_DATA[i], score:s});
  }
  results.sort(function(a,b){ return b.score - a.score; });
  var intent = matchIntent(q);
  if(intent){
    var dupIdx = -1;
    for(var k=0; k<results.length; k++){ if(results[k].item.url === intent.url){ dupIdx = k; break; } }
    if(dupIdx >= 0){
      results[dupIdx].score = 1000;
      results.sort(function(a,b){ return b.score - a.score; });
    } else {
      results.unshift({ item:{ name:intent.name, desc:intent.desc||'', url:intent.url, tags:'', type:'tool', page:'' }, score:1000 });
    }
  }
  // Skriver du hele navnet på et begrep, et ord fra ordlista eller et verktøy, kommer det først — foran
  // snarveiene. Seksjonene er holdt utenfor: «boliglån» og «kalkulator» skal fortsatt gi kalkulatoren.
  var qb = norm(q), exact = false;
  for(var e=0; e<results.length; e++){
    var it = results[e].item;
    if(it.type === 'section') continue;
    var hit = baseName(it.name) === qb;
    for(var a=0; !hit && it.alias && a<it.alias.length; a++) hit = norm(it.alias[a]) === qb;
    if(hit){ results[e].score = 1500; exact = true; }
  }
  if(exact) results.sort(function(a,b){ return b.score - a.score; });
  // Question-suggestions — prepend when query starts with question-word
  var questions = matchQuestions(q);
  if(questions.length > 0){
    var seen = {};
    for(var r2=0; r2<results.length; r2++){ seen[results[r2].item.url + '|' + results[r2].item.name] = true; }
    for(var qi=questions.length-1; qi>=0; qi--){
      var qq = questions[qi];
      var key = qq.url + '|' + qq.name;
      if(seen[key]) continue;
      results.unshift({ item:{ name:qq.name, desc:qq.desc, url:qq.url, tags:'', type:'question', page:'' }, score: 2000 + qi });
      seen[key] = true;
    }
  }
  // Return a wider candidate set; renderResults() dedupes, groups by section
  // and applies the final per-group display caps.
  return results.slice(0, 12);
}
// Invalidate translated haystacks when language changes — core.js should call
// this after setRegion(), but we also detect lazily on each search.
window.hvtSearchInvalidate = function(){ _i18nHaystacks = null; _i18nLang = null; };

/* ─── Find injection point — homepage only ─── */
function findInjectionPoint(){
  // Priority 1: Dashboard tools title (homepage)
  var toolsTitle = document.getElementById('dash-tools-title');
  if(toolsTitle) return {parent: toolsTitle.parentNode, before: toolsTitle, suppressChips: false};

  // Priority 2: Hero dash rule (homepage alt)
  var dashRule2 = document.getElementById('hero-dash-rule2');
  if(dashRule2) return {parent: dashRule2.parentNode, before: dashRule2, suppressChips: false};

  // Priority 3: Editorial prototype anchor (index-new.html landings) — skip chips, style.css ikke lastet
  var protoAnchor = document.getElementById('site-search-anchor');
  if(protoAnchor) return {parent: protoAnchor.parentNode, before: protoAnchor, suppressChips: true};

  // Subpages: do not inject search
  return null;
}

/* ─── Inject the search component stylesheet (E192) ───
   The full dropdown styling historically lived only in shared/style.css, which
   the canonical (new-design) pages do NOT load — so the box got an inline
   fallback but the results dropdown rendered with raw browser defaults. The
   search component now owns its own presentation: one injected <style> covers
   every page that loads search.js (canonical landings, self-contained sub-pages
   and language copies alike), using canonical design tokens with fallbacks so
   it resolves on all themes. */
function injectSearchStyles(){
  if(document.getElementById('hvt-search-styles')) return;
  var css =
  '#site-search{position:relative;max-width:520px;margin:0 auto;width:100%;font:14px/1.45 var(--font-sans,"Geist","Inter",system-ui,sans-serif);}' +
  '.search-box{position:relative;display:flex;align-items:center;gap:10px;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:10px 14px;transition:border-color .2s,box-shadow .2s;}' +
  // --line-warm er en hårlinje på 14 % alpha og målte 1,13–1,48:1 mot flaten —
  // langt under WCAG 2.2 sitt krav på 3:1 for fokusmarkering, og #search-input
  // har outline:0. Temaets --accent gir 3,1–17,7:1 i alle ni temaer.
  '.search-box:focus-within{border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 32%,transparent);}' +
  '.search-icon{color:var(--ink3);flex-shrink:0;transition:color .2s;}' +
  '.search-box:focus-within .search-icon{color:var(--accent);}' +
  '#search-input{flex:1;min-width:0;background:transparent;border:0;outline:0;color:var(--ink);font:inherit;padding:2px 0;text-overflow:ellipsis;}' +
  '#search-input::placeholder{color:var(--ink4,var(--ink3));}' +
  // Tastetipset har samme form som på forsiden: to taster, en strek foran.
  '.search-keys{position:relative;display:inline-flex;gap:4px;align-items:center;padding-left:12px;flex-shrink:0;}' +
  '.search-keys::before{content:"";position:absolute;left:0;top:50%;width:1px;height:18px;margin-top:-9px;background:var(--line-2);}' +
  '.search-keys kbd{font:600 11px/1 var(--font-sans);letter-spacing:.4px;color:var(--ink2);background:color-mix(in srgb,var(--ink) 4%,transparent);border:1px solid var(--line-2);border-radius:4px;padding:5px 6px;min-width:18px;box-sizing:border-box;text-align:center;}' +
  '.search-box:focus-within .search-keys{display:none;}' +
  // Tastetipset gir ingen mening uten tastatur.
  '@media (pointer:coarse){.search-keys{display:none;}}' +
  // Søkefeltet i toppmenyen (lov, regnskap): den tomme forslagsraden har 10px topp-marg,
  // som dyttet feltet ut av midten av raden.
  '.nav-right .search-suggestions:not(.visible){margin-top:0;}' +
  // Glass er det ene temaet med halvgjennomsiktig --surface (hvit .62). Et
  // flytende panel må være ugjennomsiktig for å være lesbart — nedtrekket har
  // ingen backdrop-filter, så med --surface leser sideinnholdet rett gjennom
  // trefflista. --menu-bg (shared/themes.css) er tokenet som bærer dette;
  // fallbacken til --surface holder de åtte andre temaene — og sider som ikke
  // definerer --menu-bg — uendret. Søkeboksen over ligger i normal flyt og
  // beholder --surface med vilje.
  '.search-dropdown{position:absolute;top:calc(100% + 6px);left:0;right:0;z-index:100;background:var(--menu-bg,var(--surface));border:1px solid var(--line);border-radius:12px;box-shadow:var(--sh-lg,0 12px 32px -8px rgba(0,0,0,.45));max-height:min(70vh,440px);overflow-y:auto;display:none;padding:6px;}' +
  '.search-dropdown.visible{display:block;}' +
  '.search-group-label{font-size:10.5px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--ink3);opacity:.72;padding:9px 12px 4px;}' +
  '.search-result{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;border-radius:8px;text-decoration:none;color:inherit;transition:background .12s;}' +
  '.search-result:hover,.search-result-active{background:var(--surface-2,var(--surface));}' +
  '.search-result-left{flex:1;min-width:0;}' +
  '.search-result-name{font-size:14px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
  '.search-result-name mark{background:color-mix(in srgb,var(--accent) 22%,transparent);color:var(--accent);border-radius:2px;padding:0 1px;}' +
  '.search-result-desc{font-size:12px;color:var(--ink3);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
  '.search-result-right{display:flex;flex-direction:column;align-items:flex-end;gap:3px;flex-shrink:0;}' +
  '.search-result-tag{font-size:9.5px;font-weight:700;letter-spacing:.3px;text-transform:uppercase;padding:2px 6px;border-radius:4px;line-height:1.3;color:var(--ink3);background:var(--surface-2,var(--bg));}' +
  '.search-result-page{font-size:10px;color:var(--ink3);opacity:.62;}' +
  '.search-no-results{padding:16px 12px;text-align:center;}' +
  '.search-no-results-text{font-size:13px;color:var(--ink2,var(--ink3));}' +
  '.search-missing-link{display:inline-block;margin-top:8px;font-size:12.5px;color:var(--accent);text-decoration:none;}' +
  '.search-missing-link:hover{text-decoration:underline;}' +
  '.search-suggestions{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;margin-top:10px;opacity:0;max-height:0;overflow:hidden;transition:opacity .2s,max-height .2s;}' +
  '.search-suggestions.visible{opacity:1;max-height:140px;}' +
  '.search-chip-label{font-size:11px;color:var(--ink3);font-weight:500;opacity:.65;flex:0 0 100%;text-align:center;margin-bottom:2px;}' +
  '.search-chip{font-size:12px;font-weight:500;color:var(--ink2,var(--ink));background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:4px 12px;text-decoration:none;transition:border-color .15s,color .15s;white-space:nowrap;}' +
  '.search-chip:hover{border-color:var(--accent);color:var(--accent);}' +
  '@media (max-width:560px){.search-result-right{display:none;}.search-dropdown{max-height:min(60vh,360px);}}';
  var st = document.createElement('style');
  st.id = 'hvt-search-styles';
  st.textContent = css;
  document.head.appendChild(st);
}

/* ─── Render one flat list of result rows ─── */
function groupRowsHtml(results, q){
  var html = '';
  for(var i=0; i<results.length; i++){
    var r = results[i].item;
    var d = resolveDisplay(r);
    var tag = typeLabel(r.type);
    html += '<a href="'+r.url+'" class="search-result" data-idx="'+i+'" role="option" aria-selected="false">' +
      '<div class="search-result-left">' +
        '<div class="search-result-name">'+highlight(d.name, q)+'</div>' +
        '<div class="search-result-desc">'+escHtml(d.desc||'')+'</div>' +
      '</div>' +
      '<div class="search-result-right">' +
        (tag ? '<span class="search-result-tag">'+escHtml(tag)+'</span>' : '') +
        (d.page ? '<span class="search-result-page">'+escHtml(d.page)+'</span>' : '') +
      '</div>' +
    '</a>';
  }
  return html;
}

/* ─── Render results, section-first (E192) ───
   On a section page, the page's own tools render under "På denne siden" and the
   rest of the site under "Ellers på hverdagsverktøy". Dedupes by display name
   first (kills near-duplicate intent + index entries), then groups. Falls back
   to a single flat, unlabelled list on the homepage or when one group is empty. */
function renderResults(results, q){
  // Dedupe by resolved display name, preferring the entry that carries a page label.
  var seen = {}, deduped = [];
  for(var i=0; i<results.length; i++){
    var dn = norm(resolveDisplay(results[i].item).name);
    if(seen[dn] == null){ seen[dn] = deduped.length; deduped.push(results[i]); }
    else if(!resolveDisplay(deduped[seen[dn]].item).page && resolveDisplay(results[i].item).page){
      deduped[seen[dn]] = results[i];
    }
  }
  if(!CURRENT_SECTION || deduped.length === 0) return groupRowsHtml(deduped.slice(0,7), q);

  // Har du skrevet hele ordet eller navnet (se search()), står det treffet øverst, også når det
  // ligger i en annen seksjon — ellers havnet «fradrag» under seksjonens egne treff på /skatt/.
  var top = '';
  if(deduped[0].score >= 1500 && sectionFromUrl(deduped[0].item.url) !== CURRENT_SECTION){
    top = groupRowsHtml([deduped[0]], q);
    deduped = deduped.slice(1);
  }

  var here = [], rest = [];
  for(var k=0; k<deduped.length; k++){
    if(sectionFromUrl(deduped[k].item.url) === CURRENT_SECTION) here.push(deduped[k]);
    else rest.push(deduped[k]);
  }
  if(here.length && rest.length){
    return top + '<div class="search-group-label" role="presentation">'+escHtml(T('searchGroupHere','På denne siden'))+'</div>' +
           groupRowsHtml(here.slice(0,5), q) +
           '<div class="search-group-label" role="presentation">'+escHtml(T('searchGroupElse','Ellers på hverdagsverktøy'))+'</div>' +
           groupRowsHtml(rest.slice(0, top ? 3 : 4), q);
  }
  return top + groupRowsHtml(deduped.slice(0, top ? 6 : 7), q);
}

/* ─── Tastetipset ───
   «/» krever Shift+7 på norsk tastatur, så tipset viser snarveien som er kjent fra andre
   nettsteder: ⌘ K på Mac og Ctrl K ellers. Begge er koblet nederst i initSearch, og «/»
   virker fortsatt. Forsiden har ⌘ skrevet fast i HTML og rettes her. */
var IS_MAC = /Mac|iPhone|iPad|iPod/.test(navigator.platform || '');
var KBD_LABEL = IS_MAC ? '⌘ K' : 'Ctrl K';
function fixHomeKbd(){
  if(IS_MAC) return;
  var kbds = document.querySelectorAll('.nav-search-pill kbd,.search-shell .search-kbd kbd');
  for(var i=0; i<kbds.length; i++) kbds[i].textContent = kbds[i].textContent.replace('⌘K','Ctrl K').replace('⌘','Ctrl');
}

/* ─── Plassholderen skal aldri kuttes midt i et ord ───
   Viser den lengste teksten som får plass: full tekst, kortversjonen på norsk, eller første
   ledd av språkets egen tekst («Search for tools…»), så alle språk virker uten nye nøkler.
   core.js bytter placeholder-attributtet ved språkskifte, derfor MutationObserver;
   bredden endrer seg med skjermen, skriften og toppmenyen, derfor ResizeObserver. */
function fitPlaceholder(input){
  var long = input.getAttribute('placeholder') || '', shown = long;
  var ctx = document.createElement('canvas').getContext('2d');
  function fit(){
    var cur = input.getAttribute('placeholder') || '';
    if(cur !== shown) long = cur;
    var room = input.clientWidth;
    if(!room || !ctx) return;
    var cs = getComputedStyle(input);
    ctx.font = cs.fontStyle+' '+cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;
    var first = long.split(/[,،、፣]/)[0].replace(/…$/,'').trim()+'…';
    var opts = /^Søk\b/.test(long) ? [long,'Søk etter verktøy og begreper',first] : [long,first];
    var want = first;
    for(var i=0; i<opts.length; i++){
      if(ctx.measureText(opts[i]).width <= room){ want = opts[i]; break; }
    }
    shown = want;
    if(cur !== want) input.setAttribute('placeholder', want);
  }
  fit();
  if(window.MutationObserver) new MutationObserver(fit).observe(input, {attributes:true, attributeFilter:['placeholder']});
  if(window.ResizeObserver) new ResizeObserver(fit).observe(input);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
}

/* ─── Build and inject the search bar ─── */
function initSearch(){
  fixHomeKbd();
  // Forsiden har sitt eget søkefelt, men leser det samme registeret — last ordlista når det brukes
  var homeInput = document.getElementById('searchInput');
  if(homeInput) homeInput.addEventListener('focus', loadOrdliste);
  var point = findInjectionPoint();
  if(!point) return;
  injectSearchStyles();
  CURRENT_SECTION = sectionFromUrl(location.pathname);

  var wrap = document.createElement('div');
  wrap.id = 'site-search';

  var placeholder = T('searchPlaceholder','Søk etter verktøy eller begrep...');
  var kbdHint = T('searchKbdHint','Trykk / for å fokusere søket').replace('/', KBD_LABEL);

  wrap.innerHTML =
    '<div class="search-box">' +
      '<svg class="search-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
      '<input type="text" id="search-input" placeholder="'+placeholder+'" data-i18n-placeholder="searchPlaceholder" autocomplete="off" spellcheck="false" aria-label="'+placeholder+'" role="combobox" aria-expanded="false" aria-controls="search-dropdown">' +
      '<span class="search-keys" role="img" title="'+kbdHint+'" aria-label="'+kbdHint+'"><kbd>'+(IS_MAC ? '⌘' : 'Ctrl')+'</kbd><kbd>K</kbd></span>' +
    '</div>' +
    '<div class="search-dropdown" id="search-dropdown" role="listbox"></div>' +
    '<div id="search-status" role="status" aria-live="polite" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;"></div>' +
    '<div class="search-suggestions" id="search-suggestions"></div>';

  point.parent.insertBefore(wrap, point.before);

  var input    = document.getElementById('search-input');
  var dropdown = document.getElementById('search-dropdown');
  var statusEl = document.getElementById('search-status');
  var chips    = document.getElementById('search-suggestions');
  fitPlaceholder(input);
  var activeIdx = -1;

  // Combobox open/close — holder aria-expanded synk med dropdownen (a11y H9)
  function setOpen(open){
    dropdown.classList.toggle('visible', open);
    input.setAttribute('aria-expanded', open ? 'true' : 'false');
    if(!open){
      input.removeAttribute('aria-activedescendant');
      // Tom lista, ellers holder :not(:empty){display:block} den synlig (WCAG 1.4.13)
      dropdown.innerHTML = '';
      statusEl.textContent = '';
    }
  }

  // Build suggestion chips (rebuildable on language change)
  // Skipp paa nye landings (point.suppressChips) — style.css er ikke lastet, chips renderer ustylet
  function buildChips(){
    if(point.suppressChips){ chips.innerHTML=''; return; }
    var popularLabel = T('searchPopular','Populære:');
    var chipHTML = '<span class="search-chip-label">'+popularLabel+'</span>';
    for(var i=0; i<SUGGESTED.length; i++){
      chipHTML += '<a href="'+SUGGESTED[i].url+'" class="search-chip">'+T(SUGGESTED[i].labelKey, SUGGESTED[i].fallback)+'</a>';
    }
    chips.innerHTML = chipHTML;
  }
  buildChips();
  // Expose so setRegion() / language switcher can retranslate chips
  window.hvtSearchRebuildChips = buildChips;

  // Show chips on focus (if input is empty) + close language dropdown + kickstart intents-load
  input.addEventListener('focus', function(){
    loadSearchIntents();
    loadOrdliste();
    // Close language dropdown when search is focused
    var rdd=document.getElementById('rdd');if(rdd)rdd.classList.remove('open');
    if(!input.value.trim()){
      chips.classList.add('visible');
      setOpen(false);
    } else if(!dropdown.classList.contains('visible')){
      // Treffene ble lukket (Esc eller klikk utenfor): vis dem igjen når feltet får fokus
      input.dispatchEvent(new Event('input'));
    }
  });
  // Backup: load intents at idle time even if user never focuses search
  if('requestIdleCallback' in window){
    requestIdleCallback(loadSearchIntents, { timeout: 4000 });
  } else {
    setTimeout(loadSearchIntents, 3000);
  }

  // Handle input
  input.addEventListener('input', function(){
    var q = input.value.trim();
    activeIdx = -1;
    input.removeAttribute('aria-activedescendant');

    if(!q){
      setOpen(false);
      chips.classList.add('visible');
      return;
    }

    chips.classList.remove('visible');
    var results = search(q);

    if(results.length === 0){
      var noResultsText = T('searchNoResults','Ingen resultater for').replace('{q}','');
      var missingText = T('searchMissing','Savner du noe? Gi oss beskjed →');
      dropdown.innerHTML =
        '<div class="search-no-results">' +
          '<div class="search-no-results-text">'+noResultsText+' «<strong>'+escHtml(q)+'</strong>»</div>' +
          '<a href="#" class="search-missing-link" data-missing-query="'+escHtml(q)+'">'+missingText+'</a>' +
        '</div>';
      var missingLink = dropdown.querySelector('.search-missing-link');
      if(missingLink){
        missingLink.addEventListener('click', function(ev){
          ev.preventDefault();
          if(typeof openContactWithSuggestion === 'function') openContactWithSuggestion(this.dataset.missingQuery || '');
        });
      }
      setOpen(true);
      statusEl.textContent = T('searchNoResults','Ingen treff');
      return;
    }

    dropdown.innerHTML = renderResults(results, q);
    setOpen(true);
    statusEl.textContent = T('searchResultCount','{n} treff').replace('{n}', dropdown.querySelectorAll('.search-result').length);
  });

  // Keyboard navigation
  input.addEventListener('keydown', function(e){
    var items = dropdown.querySelectorAll('.search-result');
    if(e.key === 'ArrowDown'){
      e.preventDefault();
      activeIdx = Math.min(activeIdx + 1, items.length - 1);
      updateActive(items);
    } else if(e.key === 'ArrowUp'){
      e.preventDefault();
      activeIdx = Math.max(activeIdx - 1, -1);
      updateActive(items);
    } else if(e.key === 'Enter'){
      e.preventDefault();
      if(activeIdx >= 0 && items[activeIdx]){
        window.location.href = items[activeIdx].getAttribute('href');
      } else if(items.length === 1){
        window.location.href = items[0].getAttribute('href');
      } else if(items.length === 0 && input.value.trim()){
        openContactWithSuggestion(input.value.trim());
      }
    } else if(e.key === 'Escape'){
      // Første Esc lukker lista og beholder fokus i feltet; Esc på lukket liste forlater feltet
      if(dropdown.classList.contains('visible')){
        setOpen(false);
      } else {
        input.blur();
      }
      chips.classList.remove('visible');
    }
  });

  function updateActive(items){
    for(var i=0; i<items.length; i++){
      var on = (i === activeIdx);
      items[i].classList.toggle('search-result-active', on);
      if(!items[i].id) items[i].id = 'search-opt-' + i;
      items[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    if(activeIdx >= 0 && items[activeIdx]){
      input.setAttribute('aria-activedescendant', items[activeIdx].id);
      items[activeIdx].scrollIntoView({block:'nearest'});
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  }

  // Close on click outside
  document.addEventListener('click', function(e){
    if(!wrap.contains(e.target)){
      setOpen(false);
      chips.classList.remove('visible');
    }
  });

  // Keyboard shortcut: "/" or Cmd+K (macOS) / Ctrl+K (Windows/Linux) to focus search
  document.addEventListener('keydown', function(e){
    if(e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA' && document.activeElement.tagName !== 'SELECT'){
      e.preventDefault();
      input.focus();
      input.select();
    }
    if((e.metaKey || e.ctrlKey) && e.key === 'k' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA' && document.activeElement.tagName !== 'SELECT'){
      e.preventDefault();
      input.focus();
      input.select();
    }
  });
}

/* ─── Helpers ─── */
function escHtml(s){ return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

function highlight(text, q){
  if(!q) return escHtml(text);
  var lower = text.toLowerCase();
  var qLower = q.toLowerCase();
  var idx = lower.indexOf(qLower);
  if(idx < 0) return escHtml(text);
  return escHtml(text.substring(0, idx)) +
    '<mark>' + escHtml(text.substring(idx, idx + q.length)) + '</mark>' +
    escHtml(text.substring(idx + q.length));
}

/* ─── Open contact form pre-filled with missing feature ─── */
window.openContactWithSuggestion = function(query){
  var overlay = document.getElementById('contact-overlay');
  if(overlay){
    overlay.classList.add('open');
    document.body.style.overflow='hidden';
    document.getElementById('contact-form').style.display='';
    var successEl=document.getElementById('con-success');if(successEl)successEl.classList.remove('show');
    var subjectEl = document.getElementById('con-subject');
    if(subjectEl) subjectEl.value = 'feature';
    var msgEl = document.getElementById('con-message');
    if(msgEl) msgEl.value = T('searchFeedbackMsg','Jeg søkte etter «{q}» men fant ingen resultater. Det hadde vært nyttig med et verktøy eller informasjon om dette.').replace('{q}', query);
    var nameEl = document.getElementById('con-name');
    if(nameEl) nameEl.focus();
    return;
  }
  var subject = encodeURIComponent(T('trSharedSearchMailSubject', 'Forslag: {q}').split('{q}').join(query));
  var body = encodeURIComponent(T('trSharedSearchMailBody', 'Jeg søkte etter «{q}» på hverdagsverktøy.no, men fant ingen resultater.\n\nDet hadde vært nyttig med et verktøy eller informasjon om dette.').split('{q}').join(query));
  window.location.href = 'mailto:kontakt@hverdagsverktoy.com?subject=' + subject + '&body=' + body;
};

/* ─── Init on page load ─── */
if(document.readyState === 'loading'){
  document.addEventListener('DOMContentLoaded', initSearch);
} else {
  initSearch();
}

})();
