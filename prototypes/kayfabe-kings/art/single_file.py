# PROTOTYPE - NOT FOR PRODUCTION
"""Packs the whole game into one offline HTML file: python art/single_file.py <out.html>
Scripts and fonts are inlined; sprite sheets are embedded as lossless WebP."""
import base64, io, os, re, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: open(os.path.join(ROOT, p), encoding='utf-8').read()
b64 = lambda b: base64.b64encode(b).decode()


def webp(name):
    im = Image.open(os.path.join(ROOT, 'assets/sprites', name)).convert('RGBA')
    f = io.BytesIO(); im.save(f, 'WEBP', lossless=True, quality=60, method=3, exact=False)
    back = Image.open(io.BytesIO(f.getvalue())).convert('RGBA')
    a, b = Image.new('RGBA', im.size), Image.new('RGBA', im.size)
    a.alpha_composite(im); b.alpha_composite(back)
    assert a.tobytes() == b.tobytes(), name
    return name, 'data:image/webp;base64,' + b64(f.getvalue())


def main(out):
    h = rd('index.html')
    h = re.sub(r'\s*<script src="tune\.js"></script>', '', h)
    h = re.sub(r'url\((vendor/fonts/[^)]+\.woff2)\)', lambda m: 'url(data:font/woff2;base64,%s)' % b64(open(os.path.join(ROOT, m.group(1)), 'rb').read()), h)
    d = os.path.join(ROOT, 'assets/sprites')
    pngs = sorted(f for f in os.listdir(d) if f.endswith('.png'))
    with ThreadPoolExecutor(4) as ex: art = list(ex.map(webp, pngs))
    pre = '<script>window.KK_ASSETS={' + ',\n'.join('"%s":"%s"' % a for a in art) + '};</script>\n'
    pre += ''.join('<script>%s</script>\n' % rd('assets/sprites/' + f) for f in sorted(os.listdir(d)) if re.match(r't\d+\.js$', f))
    inline = lambda m: '<script>\n%s\n</script>' % rd(m.group(1)).replace('</script', '<\\/script')
    first = h.index('<script src=')
    h = h[:first] + pre + re.sub(r'<script src="([^"]+)"></script>', inline, h[first:])
    left = re.findall(r'<script src=|<link [^>]*href=|url\((?!data:)[a-z]+/', h)
    assert not left, left
    open(out, 'w', encoding='utf-8').write(h)
    print(out, round(os.path.getsize(out) / 1e6, 1), 'MB')


main(sys.argv[1])
