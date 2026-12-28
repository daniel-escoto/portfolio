#!/usr/bin/env python3
"""Download Monet series paintings, resize, extract hour themes, write data files."""

from __future__ import annotations

import colorsys
import io
import json
import math
import re
import time
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
HOURS_DIR = ROOT / "public" / "hours"
META_PATH = ROOT / "scripts" / "hours-meta.json"
HOURS_TS = ROOT / "src" / "data" / "hours.ts"

UA = {
    "User-Agent": "DanielEscotoPortfolioBot/1.0 (educational; personal site hour-art rebuild)"
}

TARGET_LONG_EDGE = 1600
JPEG_QUALITY = 88

# hour -> painting metadata + download source
# Prefer series motifs that drift through the day; late night uses darkest fog/dusk.
PAINTINGS = [
    {
        "hour": 0,
        "title": "The Houses of Parliament (Effect of Fog)",
        "date": "1903–1904",
        "period": "Deep night",
        "museum": "The Metropolitan Museum of Art",
        "sourceUrl": "https://commons.wikimedia.org/wiki/File:The_Houses_of_Parliament_(Effect_of_Fog)_MET_DT1893.jpg",
        "download": {
            "kind": "commons",
            "file": "The Houses of Parliament (Effect of Fog) MET DT1893.jpg",
        },
    },
    {
        "hour": 1,
        "title": "Houses of Parliament in the Fog",
        "date": "1903",
        "period": "Deep night",
        "museum": "High Museum of Art",
        "sourceUrl": "https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Houses_of_Parliament_in_the_Fog_-_High_Museum_of_Art.jpg",
        "download": {
            "kind": "commons",
            "file": "Claude Monet - Houses of Parliament in the Fog - High Museum of Art.jpg",
        },
    },
    {
        "hour": 2,
        "title": "Waterloo Bridge, Effect of Fog",
        "date": "1903",
        "period": "Deep night",
        "museum": "Formerly State Hermitage Museum",
        "sourceUrl": "https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Waterloo-Br%C3%BCcke_-_1903.jpeg",
        "download": {
            "kind": "commons",
            "file": "Claude Monet - Waterloo-Brücke - 1903.jpeg",
        },
    },
    {
        "hour": 3,
        "title": "Charing Cross Bridge (Overcast Day)",
        "date": "1900",
        "period": "Deep night",
        "museum": "Museum of Fine Arts, Boston",
        "sourceUrl": "https://collections.mfa.org/objects/34284/charing-cross-bridge-overcast-day-1900",
        "download": {
            "kind": "commons",
            "file": "Claude Monet - Charing Cross bridge - Museum of Fine Arts, Boston.jpg",
        },
    },
    {
        "hour": 4,
        "title": "Branch of the Seine near Giverny (Mist)",
        "date": "1897",
        "period": "Pre-dawn",
        "museum": "Art Institute of Chicago",
        "sourceUrl": "https://www.artic.edu/artworks/16564/branch-of-the-seine-near-giverny-mist",
        "download": {
            "kind": "aic",
            "image_id": "838d8c33-a3b4-68ea-587b-87ceec2011af",
        },
    },
    {
        "hour": 5,
        "title": "Morning on the Seine near Giverny",
        "date": "1897",
        "period": "Blue hour",
        "museum": "The Metropolitan Museum of Art",
        "sourceUrl": "https://commons.wikimedia.org/wiki/File:Morning_on_the_Seine_near_Giverny_MET_DT1903.jpg",
        "download": {
            "kind": "commons",
            "file": "Morning on the Seine near Giverny MET DT1903.jpg",
        },
    },
    {
        "hour": 6,
        "title": "Haystacks, Snow Effect",
        "date": "1891",
        "period": "Sunrise",
        "museum": "National Galleries of Scotland",
        "sourceUrl": "https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Haystacks,_Snow_Effect_-_NG_2283_-_National_Galleries_of_Scotland.jpg",
        "download": {
            "kind": "commons",
            "file": "Claude Monet - Haystacks, Snow Effect - NG 2283 - National Galleries of Scotland.jpg",
        },
    },
    {
        "hour": 7,
        "title": "Rouen Cathedral, Façade and Tour d'Albane (Morning Effect)",
        "date": "1894",
        "period": "Early morning",
        "museum": "Museum of Fine Arts, Boston",
        "sourceUrl": "https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Rouen_Cathedral_Fa%C3%A7ade_and_Tour_d%27Albane_(Morning_Effect)_-_Google_Art_Project.jpg",
        "download": {
            "kind": "commons",
            "file": "Claude Monet - Rouen Cathedral Façade and Tour d'Albane (Morning Effect) - Google Art Project.jpg",
        },
    },
    {
        "hour": 8,
        "title": "Morning on the Seine",
        "date": "1897",
        "period": "Morning",
        "museum": "Google Arts & Culture / Wikimedia Commons",
        "sourceUrl": "https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Morning_on_the_Seine_-_Google_Art_Project.jpg",
        "download": {
            "kind": "commons",
            "file": "Claude Monet - Morning on the Seine - Google Art Project.jpg",
        },
    },
    {
        "hour": 9,
        "title": "Rouen Cathedral, West Façade",
        "date": "1894",
        "period": "Morning",
        "museum": "National Gallery of Art, Washington",
        "sourceUrl": "https://commons.wikimedia.org/wiki/File:Rouen_Cathedral,_West_Fa%C3%A7ade_by_Claude_Monet_(4990896019).jpg",
        "download": {
            "kind": "commons",
            "file": "Rouen Cathedral, West Façade by Claude Monet (4990896019).jpg",
        },
    },
    {
        "hour": 10,
        "title": "Stacks of Wheat (End of Summer)",
        "date": "1890–1891",
        "period": "Mid-morning",
        "museum": "Art Institute of Chicago",
        "sourceUrl": "https://www.artic.edu/artworks/64818/stacks-of-wheat-end-of-summer",
        "download": {
            "kind": "aic",
            "image_id": "a38e2828-ec6f-ece1-a30f-70243449197b",
        },
    },
    {
        "hour": 11,
        "title": "Rouen Cathedral, West Façade, Sunlight",
        "date": "1894",
        "period": "Late morning",
        "museum": "National Gallery of Art, Washington",
        "sourceUrl": "https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Rouen_Cathedral,_West_Fa%C3%A7ade,_Sunlight_-_Google_Art_Project.jpg",
        "download": {
            "kind": "commons",
            "file": "Claude Monet - Rouen Cathedral, West Façade, Sunlight - Google Art Project.jpg",
        },
    },
    {
        "hour": 12,
        "title": "Water Lilies",
        "date": "1906",
        "period": "Noon",
        "museum": "Art Institute of Chicago",
        "sourceUrl": "https://www.artic.edu/artworks/16568/water-lilies",
        "download": {
            "kind": "aic",
            "image_id": "3c27b499-af56-f0d5-93b5-a7f2f1ad5813",
        },
    },
    {
        "hour": 13,
        "title": "Rouen Cathedral, The Portal (Sunlight)",
        "date": "1894",
        "period": "Early afternoon",
        "museum": "The Metropolitan Museum of Art",
        "sourceUrl": "https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Rouen_Cathedral_-_The_Portal_(Sunlight).jpg",
        "download": {
            "kind": "commons",
            "file": "Claude Monet - Rouen Cathedral - The Portal (Sunlight).jpg",
        },
    },
    {
        "hour": 14,
        "title": "Stack of Wheat",
        "date": "1890–1891",
        "period": "Afternoon",
        "museum": "Art Institute of Chicago",
        "sourceUrl": "https://www.artic.edu/artworks/111318/stack-of-wheat",
        "download": {
            "kind": "aic",
            "image_id": "27c1d720-8ca5-79a4-5e51-530bf75c1591",
        },
    },
    {
        "hour": 15,
        "title": "Water Lily Pond",
        "date": "1900",
        "period": "Afternoon",
        "museum": "Art Institute of Chicago",
        "sourceUrl": "https://www.artic.edu/artworks/87088/water-lily-pond",
        "download": {
            "kind": "aic",
            "image_id": "8534685d-1102-e1e3-e194-94f6e925e8b0",
        },
    },
    {
        "hour": 16,
        "title": "Stacks of Wheat (End of Day, Autumn)",
        "date": "1890–1891",
        "period": "Late afternoon",
        "museum": "Art Institute of Chicago",
        "sourceUrl": "https://www.artic.edu/artworks/14624/stacks-of-wheat-end-of-day-autumn",
        "download": {
            "kind": "aic",
            "image_id": "4c364c64-2108-4e19-5fc5-1ab26ba924a7",
        },
    },
    {
        "hour": 17,
        "title": "Grainstacks at Giverny, Sunset",
        "date": "1888–1889",
        "period": "Golden hour",
        "museum": "Museum of Fine Arts, Boston / Wikimedia Commons",
        "sourceUrl": "https://commons.wikimedia.org/wiki/File:Monet_grainstacks-at-giverny-sunset_W1213.jpg",
        "download": {
            "kind": "commons",
            "file": "Monet grainstacks-at-giverny-sunset W1213.jpg",
        },
    },
    {
        "hour": 18,
        "title": "London, Houses of Parliament. The Sun Shining through the Fog",
        "date": "1904",
        "period": "Sunset",
        "museum": "Musée d'Orsay",
        "sourceUrl": "https://commons.wikimedia.org/wiki/File:London,_the_Houses_of_Parliament,_Sunlight_Opening_in_Fog,_by_Claude_Monet.jpg",
        "download": {
            "kind": "commons",
            "file": "London, the Houses of Parliament, Sunlight Opening in Fog, by Claude Monet.jpg",
        },
    },
    {
        "hour": 19,
        "title": "Waterloo Bridge, London, at Dusk",
        "date": "1904",
        "period": "Dusk",
        "museum": "National Gallery of Art, Washington",
        "sourceUrl": "https://commons.wikimedia.org/wiki/File:Claude_Monet,_Waterloo_Bridge,_London,_at_Dusk,_1904,_NGA_61377.jpg",
        "download": {
            "kind": "commons",
            "file": "Claude Monet, Waterloo Bridge, London, at Dusk, 1904, NGA 61377.jpg",
        },
    },
    {
        "hour": 20,
        "title": "Charing Cross Bridge",
        "date": "1902–1904",
        "period": "Blue hour",
        "museum": "Amgueddfa Cymru – National Museum Wales",
        "sourceUrl": "https://museum.wales/collections/online/object/7bf7d372-7663-3225-8772-a4f09993dc44/Charing-Cross-Bridge/",
        "download": {
            "kind": "commons",
            "file": "Monet - Charing Cross Bridge, NMW A 2483.jpg",
        },
    },
    {
        "hour": 21,
        "title": "Waterloo Bridge, Morning Fog",
        "date": "1901",
        "period": "Evening",
        "museum": "Philadelphia Museum of Art",
        "sourceUrl": "https://commons.wikimedia.org/wiki/File:Monet_-_Waterloo_Bridge,_Morning_Fog,_1901.jpg",
        "download": {
            "kind": "commons",
            "file": "Monet - Waterloo Bridge, Morning Fog, 1901.jpg",
        },
    },
    {
        "hour": 22,
        "title": "Houses of Parliament, London",
        "date": "1900–1901",
        "period": "Night",
        "museum": "Art Institute of Chicago",
        "sourceUrl": "https://www.artic.edu/artworks/16584/houses-of-parliament-london",
        "download": {
            "kind": "aic",
            "image_id": "03930df3-1e6c-eeca-8660-c0b22ca477ff",
        },
    },
    {
        "hour": 23,
        "title": "Waterloo Bridge, Effect of Fog",
        "date": "1903",
        "period": "Deep night",
        "museum": "Formerly State Hermitage Museum",
        "sourceUrl": "https://commons.wikimedia.org/wiki/File:Monet,_Claude_-_Waterloo_Bridge._Effect_of_Fog.jpg",
        "download": {
            "kind": "commons",
            "file": "Monet, Claude - Waterloo Bridge. Effect of Fog.jpg",
        },
    },
]


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def commons_thumb_url(filename: str, width: int = 1600) -> str:
    title = filename if filename.startswith("File:") else f"File:{filename}"
    params = urllib.parse.urlencode(
        {
            "action": "query",
            "titles": title,
            "prop": "imageinfo",
            "iiprop": "url|size",
            "iiurlwidth": width,
            "format": "json",
        }
    )
    data = json.loads(
        fetch(f"https://commons.wikimedia.org/w/api.php?{params}").decode()
    )
    page = next(iter(data["query"]["pages"].values()))
    if "imageinfo" not in page:
        raise RuntimeError(f"Commons missing: {filename}")
    ii = page["imageinfo"][0]
    # Prefer scaled thumb when original is huge; fall back to original if smaller.
    return ii.get("thumburl") or ii["url"]


def aic_url(image_id: str, width: int = 1686) -> str:
    return f"https://www.artic.edu/iiif/2/{image_id}/full/{width},/0/default.jpg"


def clamp(n: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return max(lo, min(hi, n))


def rgb_to_hex(r: float, g: float, b: float) -> str:
    return "#{:02x}{:02x}{:02x}".format(
        int(clamp(r) * 255 + 0.5),
        int(clamp(g) * 255 + 0.5),
        int(clamp(b) * 255 + 0.5),
    )


def relative_luminance(r: float, g: float, b: float) -> float:
    def f(c: float) -> float:
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4

    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def contrast_ratio(a: tuple[float, float, float], b: tuple[float, float, float]) -> float:
    la, lb = relative_luminance(*a), relative_luminance(*b)
    lighter, darker = max(la, lb), min(la, lb)
    return (lighter + 0.05) / (darker + 0.05)


def extract_colors(img: Image.Image, hour: int | None = None) -> dict:
    sample = img.convert("RGB").resize((80, 80), Image.Resampling.BOX)
    pixels = list(sample.getdata())  # type: ignore[attr-defined]
    n = len(pixels)
    ar = sum(p[0] for p in pixels) / n / 255
    ag = sum(p[1] for p in pixels) / n / 255
    ab = sum(p[2] for p in pixels) / n / 255
    lum = relative_luminance(ar, ag, ab)

    # Accent: most saturated reasonably bright pixel average of top sat
    scored = []
    for r, g, b in pixels:
        rf, gf, bf = r / 255, g / 255, b / 255
        h, s, v = colorsys.rgb_to_hsv(rf, gf, bf)
        scored.append((s * (0.35 + 0.65 * v), h, s, v, rf, gf, bf))
    scored.sort(reverse=True)
    top = scored[: max(8, n // 10)]
    ah = sum(t[1] for t in top) / len(top)
    as_ = sum(t[2] for t in top) / len(top)
    av = sum(t[3] for t in top) / len(top)
    accent = colorsys.hsv_to_rgb(ah, clamp(as_, 0.35, 0.75), clamp(av, 0.35, 0.75))

    is_dark = lum < 0.28 or (lum < 0.36 and max(ar, ag, ab) < 0.42)
    # Hour bias: late night / dusk stay dark; daytime hours use light themes
    # pulled from the painting's wash so contrast stays readable on the page.
    if hour is not None:
        if hour in {0, 1, 2, 3, 19, 20, 21, 22, 23}:
            is_dark = True
        elif 4 <= hour <= 15:
            is_dark = False
        elif hour in {16, 17, 18}:
            # Golden hour / sunset: dark when the canvas is warm and dim.
            is_dark = lum < 0.34

    if is_dark:
        # Dark page: pull background from deep tones
        dark_pixels = sorted(pixels, key=lambda p: relative_luminance(p[0] / 255, p[1] / 255, p[2] / 255))
        deep = dark_pixels[: n // 5]
        br = sum(p[0] for p in deep) / len(deep) / 255
        bg_ = sum(p[1] for p in deep) / len(deep) / 255
        bb = sum(p[2] for p in deep) / len(deep) / 255
        # Keep quite dark for readability
        h, s, v = colorsys.rgb_to_hsv(br, bg_, bb)
        background = colorsys.hsv_to_rgb(h, clamp(s * 0.85, 0.05, 0.35), clamp(v * 0.45, 0.06, 0.18))
        surface = colorsys.hsv_to_rgb(h, clamp(s * 0.7, 0.05, 0.3), clamp(v * 0.7, 0.12, 0.26))
        border = colorsys.hsv_to_rgb(h, clamp(s * 0.5, 0.04, 0.25), clamp(v * 1.1, 0.18, 0.34))
        text = (0.961, 0.941, 0.910)  # #f5f0e8
        muted = (0.706, 0.686, 0.659)  # #b4afa8
        # Ensure accent readable on dark
        ah2, as2, av2 = colorsys.rgb_to_hsv(*accent)
        accent = colorsys.hsv_to_rgb(ah2, clamp(as2, 0.25, 0.65), clamp(max(av2, 0.55), 0.55, 0.82))
    else:
        # Light page: soft wash from painting average
        h, s, v = colorsys.rgb_to_hsv(ar, ag, ab)
        background = colorsys.hsv_to_rgb(h, clamp(s * 0.35, 0.02, 0.18), clamp(max(v, 0.82), 0.86, 0.96))
        surface = colorsys.hsv_to_rgb(h, clamp(s * 0.28, 0.02, 0.16), clamp(max(v * 0.95, 0.78), 0.8, 0.92))
        border = colorsys.hsv_to_rgb(h, clamp(s * 0.22, 0.02, 0.14), clamp(v * 0.82, 0.7, 0.86))
        text = (0.110, 0.110, 0.118)  # #1c1c1e
        muted = (0.373, 0.373, 0.392)  # #5f5f64
        ah2, as2, av2 = colorsys.rgb_to_hsv(*accent)
        accent = colorsys.hsv_to_rgb(ah2, clamp(as2, 0.35, 0.7), clamp(av2, 0.28, 0.55))

    # Bump contrast if needed
    if contrast_ratio(text, background) < 7:
        if is_dark:
            text = (0.98, 0.96, 0.93)
        else:
            text = (0.08, 0.08, 0.09)

    return {
        "background": rgb_to_hex(*background),
        "surface": rgb_to_hex(*surface),
        "text": rgb_to_hex(*text),
        "muted": rgb_to_hex(*muted),
        "accent": rgb_to_hex(*accent),
        "border": rgb_to_hex(*border),
        "isDark": is_dark,
        "themeColor": rgb_to_hex(*background),
    }


def resize_for_site(img: Image.Image) -> Image.Image:
    img = img.convert("RGB")
    w, h = img.size
    long_edge = max(w, h)
    if long_edge > TARGET_LONG_EDGE:
        scale = TARGET_LONG_EDGE / long_edge
        img = img.resize((int(w * scale), int(h * scale)), Image.Resampling.LANCZOS)
    return img


def download_image(entry: dict) -> Image.Image:
    dl = entry["download"]
    if dl["kind"] == "commons":
        url = commons_thumb_url(dl["file"], width=1600)
    elif dl["kind"] == "aic":
        url = aic_url(dl["image_id"], width=1686)
    else:
        raise ValueError(dl["kind"])
    print(f"  fetching {url[:100]}...")
    data = fetch(url)
    return Image.open(io.BytesIO(data))


def ts_escape(s: str) -> str:
    return (
        s.replace("\\", "\\\\")
        .replace('"', '\\"')
        .replace("\u2013", "\\u2013")
        .replace("\u2014", "\\u2014")
        .replace("\u2019", "\\u2019")
        .replace("\u00e7", "\\u00e7")
        .replace("\u00e9", "\\u00e9")
        .replace("\u00e8", "\\u00e8")
        .replace("\u00e0", "\\u00e0")
        .replace("\u00ea", "\\u00ea")
    )


def write_hours_ts(entries: list[dict]) -> None:
    chunks = []
    for e in entries:
        c = e["colors"]
        chunks.append(
            f"""  {{
    hour: {e['hour']},
    artist: "Claude Monet",
    title: "{ts_escape(e['title'])}",
    date: "{ts_escape(e['date'])}",
    image: "/hours/hour-{e['hour']:02d}.jpg",
    period: "{ts_escape(e['period'])}",
    colors: {{
      background: "{c['background']}",
      surface: "{c['surface']}",
      text: "{c['text']}",
      muted: "{c['muted']}",
      accent: "{c['accent']}",
      border: "{c['border']}",
      isDark: {str(c['isDark']).lower()},
      themeColor: "{c['themeColor']}",
    }},
  }}"""
        )
    content = f"""export interface HourColors {{
  background: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  border: string;
  isDark: boolean;
  themeColor: string;
}}

export interface HourArtwork {{
  hour: number;
  artist: string;
  title: string;
  date: string;
  image: string;
  period: string;
  colors: HourColors;
}}

/** One Monet series painting per local hour (0–23). Public-domain works. */
export const hours: HourArtwork[] = [
{',\n'.join(chunks)},
];

export function getHourArtwork(hour: number): HourArtwork {{
  const normalized = ((hour % 24) + 24) % 24;
  return hours[normalized];
}}
"""
    HOURS_TS.write_text(content)


def main() -> None:
    HOURS_DIR.mkdir(parents=True, exist_ok=True)
    meta: dict[str, dict] = {}
    entries: list[dict] = []

    for painting in PAINTINGS:
        hour = painting["hour"]
        print(f"\n[{hour:02d}] {painting['title']}")
        time.sleep(0.5)
        img = download_image(painting)
        img = resize_for_site(img)
        colors = extract_colors(img, hour=hour)
        out_path = HOURS_DIR / f"hour-{hour:02d}.jpg"
        img.save(out_path, "JPEG", quality=JPEG_QUALITY, optimize=True)
        size_kb = out_path.stat().st_size // 1024
        print(
            f"  saved {out_path.name} {img.size[0]}x{img.size[1]} {size_kb}KB "
            f"dark={colors['isDark']} bg={colors['background']} accent={colors['accent']}"
        )

        entry = {
            **painting,
            "artist": "Claude Monet",
            "image": f"/hours/hour-{hour:02d}.jpg",
            "colors": colors,
            "sourceFile": painting["download"].get("file")
            or painting["download"].get("image_id"),
        }
        entries.append(entry)
        meta[str(hour)] = {
            "artist": "Claude Monet",
            "title": painting["title"],
            "date": painting["date"],
            "image": entry["image"],
            "sourceFile": entry["sourceFile"],
            "museum": painting["museum"],
            "sourceUrl": painting["sourceUrl"],
            "colors": colors,
            "period": painting["period"],
        }

    META_PATH.write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n")
    write_hours_ts(entries)
    print(f"\nWrote {META_PATH} and {HOURS_TS}")


if __name__ == "__main__":
    main()
