# ═══════════════════════════════════════════════════════════
# lov-koblinger.py — kobler sidene og lovsidene sammen (den røde tråden).
#
# Kjør fra repo-rota etter at en side har fått eller mistet en lovhenvisning:
#   python scripts/lov-koblinger.py           skriver endringene
#   python scripts/lov-koblinger.py --sjekk   skriver ingenting, feiler hvis noe er utdatert
#
# Skriptet gjør to ting:
# 1. Lenker: en henvisning i vanlig tekst, f.eks. «sktl. § 6-24» eller
#    «asl. §§ 13-12 og 13-13», blir en lenke. Har lovsiden vår paragrafen
#    (id som #sktl-6-24), går lenka dit. Ellers går den til paragrafen på Lovdata.
#    En § uten lovnavn foran i samme tekstbit lenkes ikke (vi vet ikke hvilken lov).
#    Tekst i <a>, <script>, <style>, <svg>, <head> og i elementer med data-i18n
#    røres ikke (data-i18n-tekst skrives over av språkfilene).
# 2. «Brukes i»: under hvert kapittel på lovsidene står sidene som lenker til
#    kapitlet eller en paragraf i det. Linja lages på nytt hver gang.
# ═══════════════════════════════════════════════════════════
import re, sys, html, pathlib
sys.stdout.reconfigure(encoding='utf-8')
ROOT = pathlib.Path(__file__).resolve().parent.parent
SJEKK = '--sjekk' in sys.argv

# nøkkel -> (Lovdata-sti, vår lovside, id-prefiks, forskrift med tredelte nummer?)
LOVER = {
    'sktl': ('lov/1999-03-26-14', 'skattelov', 'sktl', False),
    'rskl': ('lov/1998-07-17-56', 'regnskapslov', 'rskl', False),
    'bfl': ('lov/2004-11-19-73', 'bokforingslov', 'bfl', False),
    'asl': ('lov/1997-06-13-44', 'aksjelov', 'asl', False),
    'asal': ('lov/1997-06-13-45', None, None, False),
    'mval': ('lov/2009-06-19-58', 'mvalov', 'mval', False),
    'sktfvl': ('lov/2016-05-27-14', None, None, False),
    'ftrl': ('lov/1997-02-28-19', None, None, False),
    'ferieloven': ('lov/1988-04-29-21', None, None, False),
    'aml': ('lov/2005-06-17-62', None, None, False),
    'fsfin': ('forskrift/1999-11-19-1158', None, None, True),
    'fmva': ('forskrift/2009-12-15-1540', None, None, True),
}
NAVN = {
    'sktl.': 'sktl', 'skatteloven': 'sktl', 'skattelovens': 'sktl',
    'rskl.': 'rskl', 'regnskapsloven': 'rskl', 'regnskapslovens': 'rskl',
    'bfl.': 'bfl', 'bokføringsloven': 'bfl', 'bokføringslovens': 'bfl',
    'asl.': 'asl', 'aksjeloven': 'asl', 'aksjelovens': 'asl',
    'asal.': 'asal', 'allmennaksjeloven': 'asal',
    'mval.': 'mval', 'merverdiavgiftsloven': 'mval', 'mvaloven': 'mval',
    'sktfvl.': 'sktfvl', 'skatteforvaltningsloven': 'sktfvl',
    'ftrl.': 'ftrl', 'folketrygdloven': 'ftrl',
    'ferieloven': 'ferieloven', 'aml.': 'aml', 'arbeidsmiljøloven': 'aml',
    'fsfin': 'fsfin', 'fmva': 'fmva',
}
SP = r'(?:\s|&nbsp;| )'
LOVNAVN = r'(?<![\w-])(' + '|'.join(re.escape(n) for n in sorted(NAVN, key=len, reverse=True)) + r')(?![\w])'
PARA = r'(§{1,2}|&sect;&sect;|&sect;)'
SETNING = r'[.!?]\s+(?=(?-i:[A-ZÆØÅ]))'
# En annen kilde (en lov vi ikke kjenner, forskrift, vedtak, Skatte-ABC …) gjør at loven glemmes.
ANNEN = r'(?<![\w-])([\wæøå-]*(?:loven|lova|lovens|forskriften|forskrift|vedtak|vedtaket|direktivet|ABC))(?![\w])'
TOKEN = re.compile(LOVNAVN + '|' + PARA + '|(' + SETNING + ')|' + ANNEN, re.I)

def num_re(lov):
    # 6-1, 3 a, 1-3 a, 3a; forskrifter også 9-3-3. Bokstav med mellomrom bare a–h,
    # så «§ 2-38 i fritaksmetoden» ikke blir paragraf «2-38 i».
    # Bindestreken kan være vanlig eller ikke-brytende (U+2011 / &#x2011;).
    tre = LOVER[lov][3]
    return re.compile(SP + r'*(\d+(?:%s\d+){0,%d}(?:\s[a-h](?![a-zæøå\d])|[a-z](?![a-zæøå\d]))?)' % (HY, 2 if tre else 1))
HY = r'(?:&#x2060;|&#8288;|⁠)?(?:-|‑|&#x2011;|&#8209;)(?:&#x2060;|&#8288;|⁠)?'
LISTE = re.compile(r'(' + SP + r'*(?:,|og|til|eller|–|—)' + SP + r'*)')

def finn_sider():
    for p in sorted(ROOT.rglob('index.html')):
        s = p.relative_to(ROOT).as_posix()
        if s.startswith(('_arkiv/', '.claude/', 'node_modules/', 'research/', 'audit/')): continue
        if re.match(r'^(ar|en|fr|lt|pl|so|ti|uk|zh)/', s): continue  # frosne språkkopier / videresendinger
        yield p

def side_url(p):
    d = p.parent.relative_to(ROOT).as_posix()
    return '/' if d == '.' else '/' + d + '/'

# ── Id-ene på lovsidene ──
LOV_IDER = {}
for lov, (_, slug, _, _) in LOVER.items():
    if slug:
        f = ROOT / 'lov' / slug / 'index.html'
        LOV_IDER[lov] = set(re.findall(r'\bid="([^"]+)"', f.read_text(encoding='utf-8'))) if f.exists() else set()

def mål(lov, num):
    base, slug, pre, _ = LOVER[lov]
    n = num.replace(' ', ' ').replace('&nbsp;', ' ')
    n = re.sub(HY, '-', n)
    n = re.sub(r'\s+', ' ', n).strip().lower()
    pid = f'{pre}-' + n.replace(' ', '-') if pre else None
    if pid and pid in LOV_IDER.get(lov, ()):
        return f'/lov/{slug}/#{pid}', False
    return f'https://lovdata.no/{base}/§' + n.replace(' ', ''), True

def lenke(href, ekstern, tekst):
    ex = ' target="_blank" rel="noopener"' if ekstern else ''
    return f'<a href="{href}"{ex}>{tekst}</a>'

# Bare disse har paragrafer uten bindestrek (§ 2, § 3 a). I de andre er «§ 14» et kapittel.
ENKEL = {'bfl', 'ferieloven'}
def gyldig(lov, num):
    return lov in ENKEL or re.search(HY, num) is not None

def lenk_tekst(t):
    """Lenker henvisningene i én tekstbit. Returnerer ny tekst og antall lenker."""
    ut, i, lov, n = [], 0, None, 0
    for m in TOKEN.finditer(t):
        if m.start() < i: continue
        if m.group(1):                       # lovnavn
            lov = NAVN[m.group(1).lower()]; continue
        if m.group(3) or m.group(4):         # ny setning eller annen kilde: glem loven
            lov = None; continue
        if not lov: continue
        tegn = m.group(2); dobbel = tegn in ('§§', '&sect;&sect;')
        nr = num_re(lov)
        m1 = nr.match(t, m.end())
        if not m1 or not gyldig(lov, m1.group(1)): continue
        ut.append(t[i:m.start()])
        if not dobbel:
            href, ex = mål(lov, m1.group(1))
            ut.append(lenke(href, ex, t[m.start():m1.end()])); n += 1; i = m1.end(); continue
        ut.append(t[m.start():m1.start(1)])
        href, ex = mål(lov, m1.group(1)); ut.append(lenke(href, ex, m1.group(1))); n += 1
        j = m1.end()
        while True:
            ms = LISTE.match(t, j)
            if not ms: break
            mn = nr.match(t, ms.end())
            if not mn or not gyldig(lov, mn.group(1)): break
            ut.append(t[j:mn.start(1)])
            href, ex = mål(lov, mn.group(1)); ut.append(lenke(href, ex, mn.group(1))); n += 1
            j = mn.end()
        i = j
    ut.append(t[i:])
    return ''.join(ut), n

BESKYTT = re.compile(r'<!--.*?-->|<(script|style|svg|head|textarea|title)\b.*?</\1\s*>', re.S | re.I)
TAG = re.compile(r'<[^>]+>')
TOMME = {'br', 'img', 'meta', 'link', 'input', 'wbr', 'hr', 'source', 'col', 'area', 'base', 'embed', 'param', 'track'}

def lenk_side(src):
    deler, n, pos = [], 0, 0
    beskyttet = [(m.start(), m.end()) for m in BESKYTT.finditer(src)]
    stabel = []   # (tag, hopp_over)
    def kan(tekst):
        return ('§' in tekst or '&sect;' in tekst) and not any(h for _, h in stabel)
    def behandle(stykke):
        nonlocal n
        res, k = [], 0
        for m in TAG.finditer(stykke):
            tekst = stykke[k:m.start()]
            if kan(tekst):
                tekst, c = lenk_tekst(tekst); n += c
            res.append(tekst); tag = m.group(0); res.append(tag); k = m.end()
            mt = re.match(r'<(/?)([a-zA-Z][\w-]*)', tag)
            if not mt: continue
            navn = mt.group(2).lower()
            if navn in TOMME or tag.endswith('/>'): continue
            if mt.group(1):
                for x in range(len(stabel) - 1, -1, -1):
                    if stabel[x][0] == navn: del stabel[x:]; break
            else:
                stabel.append((navn, navn in ('a', 'button', 'code', 'option') or 'data-i18n' in tag))
        tekst = stykke[k:]
        if kan(tekst):
            tekst, c = lenk_tekst(tekst); n += c
        res.append(tekst)
        return ''.join(res)
    for a, b in beskyttet:
        deler.append(behandle(src[pos:a])); deler.append(src[a:b]); pos = b
    deler.append(behandle(src[pos:]))
    return ''.join(deler), n

# ── 1. Lenker ──
endret, totalt = {}, 0
for p in finn_sider():
    src = p.read_text(encoding='utf-8', newline='')
    ny, c = lenk_side(src)
    if c:
        endret[p] = ny; totalt += c

# ── 2. «Brukes i» ──
def sidenavn(src):
    m = re.search(r'<title>([^<]*)</title>', src)
    t = html.unescape(m.group(1)) if m else ''
    return re.split(r' · | — |: ', t)[0].strip()   # «Avansert skatt: fusjon …» -> «Avansert skatt»

innhold = {p: endret.get(p) or p.read_text(encoding='utf-8', newline='') for p in finn_sider()}
peker = {}   # (lovside, id) -> {side_url: navn}
OVERSIKTER = ('/lov/', '/ordliste/')   # lenker herfra er oversikt, ikke bruk
for p, src in innhold.items():
    url = side_url(p); navn = sidenavn(src)
    if url in OVERSIKTER: continue
    for slug, frag in re.findall(r'href="/lov/([a-z-]+)/#([^"]+)"', src):
        peker.setdefault((slug, frag), {})
        if url != f'/lov/{slug}/': peker[(slug, frag)][url] = navn

BRUK = re.compile(r'[ \t]*<p class="chap-bruk">.*?</p>\r?\n', re.S)
KAP = re.compile(r'(<section class="lov-chapter" id="([^"]+)">)(.*?)(\n[ \t]*<nav class="chap-pager"|\n[ \t]*</section>)', re.S)
for p, src in list(innhold.items()):
    url = side_url(p)
    if not url.startswith('/lov/') or url == '/lov/': continue
    slug = url.strip('/').split('/')[1]
    nl = '\r\n' if '\r\n' in src else '\n'
    ny = BRUK.sub('', src)
    def sett_inn(m):
        kid, kropp = m.group(2), m.group(3)
        ider = {kid} | set(re.findall(r'<article class="par[^"]*" id="([^"]+)"', kropp))
        sider = {}
        for i in ider: sider.update(peker.get((slug, i), {}))
        if not sider: return m.group(0)
        lenker = ' · '.join(f'<a href="{u}">{html.escape(n, quote=False)}</a>' for u, n in sorted(sider.items(), key=lambda x: x[1].lower()))
        # CRLF-filer: \r før linjeskiftet hører til kroppen, så det settes tilbake etter den nye linja.
        cr = '\r' if kropp.endswith('\r') else ''
        return m.group(1) + kropp.rstrip('\r') + f'{nl}          <p class="chap-bruk"><strong>Brukes i:</strong> {lenker}</p>{cr}' + m.group(4)
    ny = KAP.sub(sett_inn, ny)
    if ny != src:
        innhold[p] = ny; endret[p] = ny

# ── Skriv eller sjekk ──
if SJEKK:
    if endret:
        print(f'Utdatert: {len(endret)} side(r). Kjør: python scripts/lov-koblinger.py')
        for p in endret: print('  ' + p.relative_to(ROOT).as_posix())
        sys.exit(1)
    print('Lovkoblingene er oppdatert.'); sys.exit(0)
for p, ny in endret.items():
    p.write_text(ny, encoding='utf-8', newline='')
print(f'{totalt} nye lenker, {len(endret)} side(r) skrevet.')
