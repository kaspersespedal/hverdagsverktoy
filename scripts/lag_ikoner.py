"""Lager nettstedets ikoner fra H-merket: favicon.ico, apple-touch-icon og PWA-ikonene.

Kjør fra repo-roten:  python3 scripts/lag_ikoner.py   (krever Pillow)
Skriv ut SVG-faviconen som står i <head> på hver side:  python3 scripts/lag_ikoner.py --svg

Merket er en messingfarget flis (#d8ad7e) med en mørk serif-H (#1a1714). H-en er
omrisset av bokstaven i Newsreader 600 (SIL Open Font License), samme skrift som
ordmerket «Hverdagsverktøy». Samme bokstav brukes i alle størrelser.

Flisa er lys med vilje. Safari på Mac legger en hvit plate bak mørke ikoner når
fanelinja er mørk, og den gamle mørke flisa fikk derfor en hvit ring rundt seg.

Flisa går helt ut i kantene, uten runde hjørner og uten gjennomsiktige piksler.
Safari på iPhone legger ikoner med gjennomsiktige områder på en hvit flis. iOS,
Android og nettleserne runder av hjørnene selv.

To utsnitt av samme merke:
- Hjemskjerm (180, 192, 512 px): H-en er 52 % av flisa og står midt på. Da ligger
  hjørnene på seriffene innenfor den sikre sirkelen (40 % radius) som Android
  bruker for «maskable»-ikoner.
- Fane (SVG-faviconen og favicon.ico): H-en er 60 % av flisa, fordi ikonet bare er
  16 px. Den står 0,4 px over midten, slik at den tynne tverrstreken treffer én
  pikselrad i 16 px i stedet for å bli smurt over to.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROT = Path(__file__).resolve().parent.parent
FLIS = (0xD8, 0xAD, 0x7E)
MERKE = (0x1A, 0x17, 0x14)
OVERSAMPLING = 8

# Omrisset av «H» i Newsreader 600, i skriftas enheter (y oppover fra grunnlinja).
H_OMRISS = [
    [(506, 91), (661, 39), (661, 0), (69, 0), (69, 39), (223, 91), (223, 1279),
     (69, 1331), (69, 1370), (661, 1370), (661, 1331), (506, 1279)],
    [(1437, 91), (1591, 39), (1591, 0), (999, 0), (999, 39), (1154, 91), (1154, 1279),
     (999, 1331), (999, 1370), (1591, 1370), (1591, 1331), (1437, 1279)],
    [(348, 652), (348, 753), (1311, 753), (1311, 652)],
]
H_VENSTRE, H_HOYRE, H_HOYDE = 69, 1591, 1370

# (flisas side, avstand fra flisas topp til H-ens topp), begge i skriftas enheter.
HJEMSKJERM = (2635, 632)   # 1370 / 2635 = 52 %, midt på
FANE = (2264, 394)         # 1370 / 2264 = 60 %, tverrstreken midt i pikselrad 7 av 16


def punkter(utsnitt):
    """Omrisset flyttet inn på flisa, med y nedover (som i SVG og Pillow)."""
    side, topp = utsnitt
    dx = (side - (H_HOYRE - H_VENSTRE)) // 2 - H_VENSTRE
    return [[(x + dx, topp + H_HOYDE - y) for x, y in kontur] for kontur in H_OMRISS]


def merke(px: int, utsnitt) -> Image.Image:
    """Tegner merket i px × px, først stort og så skalert ned for glatte kanter."""
    stor = px * OVERSAMPLING
    k = stor / utsnitt[0]
    im = Image.new("RGB", (stor, stor), FLIS)
    d = ImageDraw.Draw(im)
    for kontur in punkter(utsnitt):
        d.polygon([(x * k, y * k) for x, y in kontur], fill=MERKE)
    # BOX (snitt av hver 8 × 8-rute), ikke LANCZOS: LANCZOS gir en glorie rundt
    # H-en i 16 px.
    return im.resize((px, px), Image.BOX)


def favicon_svg() -> str:
    """SVG-faviconen som data-adresse, slik den står i <link rel="icon"> på sidene."""
    side = FANE[0]
    d = "".join("M" + "L".join(f"{x} {y}" for x, y in kontur) + "z" for kontur in punkter(FANE))
    return ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' "
            f"viewBox='0 0 {side} {side}'%3E%3Crect width='{side}' height='{side}' fill='%23d8ad7e'/%3E"
            f"%3Cpath fill='%231a1714' d='{d}'/%3E%3C/svg%3E")


def main() -> None:
    if "--svg" in sys.argv:
        print(favicon_svg())
        return
    ikoner = ROT / "icons"
    merke(180, HJEMSKJERM).save(ikoner / "apple-touch-icon.png", optimize=True)
    merke(192, HJEMSKJERM).save(ikoner / "icon-192.png", optimize=True)
    merke(512, HJEMSKJERM).save(ikoner / "icon-512.png", optimize=True)
    # Hver størrelse tegnes for seg: skalert ned fra 48 px blir 16 px-utgaven uskarp.
    merke(48, FANE).save(ROT / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)],
                         append_images=[merke(16, FANE), merke(32, FANE)])
    print("Lagret icons/apple-touch-icon.png, icons/icon-192.png, icons/icon-512.png og favicon.ico")


if __name__ == "__main__":
    main()
