# SPDX-FileCopyrightText: 2026 Felipe Fonseca
# SPDX-License-Identifier: AGPL-3.0-only
"""Recorta as fontes da DDR-022 para os caracteres usados na aplicação.

Uso, na raiz do repositório, depois de `npm run build` e `npm run build:web`:
    python scripts/subset-fonts.py PASTA_DAS_ORIGINAIS

Requer Python 3.10+, fonttools e brotli (`pip install fonttools brotli`). As originais que faltarem
na pasta são baixadas de google/fonts no commit fixado abaixo. A pasta deve ficar fora do repositório.
Saída: src/fonts/*.woff2 e src/fonts/fonts.json.

Todo recorte é uma versão modificada e recebe outro nome de família: Saira Condensed e Saira Extra
Condensed reservam o nome "Saira" (SIL OFL, item 3), e a Ubuntu Font Licence (item 2c) exige
"Ubuntu Mono derivative <nome>".
"""
import hashlib
import json
import re
import sys
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

COMMIT = 'ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9'
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'src' / 'fonts'
UBUNTU = 'Ubuntu Mono derivative ModAtlas'
# Componente da barreira de publicação (src/publication-gate.mjs) de cada pasta de google/fonts.
RIGHTS = {'wdxllubrifontsc': 'fonte-wdxl-lubrifont', 'saira': 'fonte-saira', 'sairacondensed': 'fonte-saira-condensed',
          'sairaextracondensed': 'fonte-saira-extra-condensed', 'ubuntumono': 'fonte-ubuntu-mono'}

# (arquivo de saída, família no CSS, peso no CSS, original em google/fonts, texto fixo ou None)
# O chinês (I18N-01) entra aqui: WDXL Lubrifont SC nos títulos e Noto Sans SC no texto corrido.
FONTS = [
    ('logo', 'ModAtlas Logo', '400', 'ofl/wdxllubrifontsc/WDXLLubrifontSC-Regular.ttf', 'ModAtlas'),
    ('title-600', 'ModAtlas Titulo', '500 600', 'ofl/sairacondensed/SairaCondensed-SemiBold.ttf', None),
    ('title-700', 'ModAtlas Titulo', '700 800', 'ofl/sairacondensed/SairaCondensed-Bold.ttf', None),
    ('text', 'ModAtlas Texto', '400 700', 'ofl/saira/Saira[wdth,wght].ttf', None),
    ('label-500', 'ModAtlas Rotulo', '400 500', 'ofl/sairaextracondensed/SairaExtraCondensed-Medium.ttf', None),
    ('label-600', 'ModAtlas Rotulo', '600 700', 'ofl/sairaextracondensed/SairaExtraCondensed-SemiBold.ttf', None),
    ('mono-400', UBUNTU, '400 500', 'ufl/ubuntumono/UbuntuMono-Regular.ttf', None),
    ('mono-700', UBUNTU, '600 800', 'ufl/ubuntumono/UbuntuMono-Bold.ttf', None),
]


def used_characters():
    """ASCII visível e acentos do português (busca digitada) mais tudo o que a página e os dados da saída web contêm."""
    html = (ROOT / 'dist' / 'index.html').read_text(encoding='utf-8')
    html = re.sub(r'<style>.*?</style>', '', html, flags=re.S)
    html = re.sub(r'<pre class="font-license"[^>]*>.*?</pre>', '', html, flags=re.S)
    html += ''.join(f.read_text(encoding='utf-8') for f in sorted((ROOT / 'dist' / 'web' / 'data').rglob('*.json')))
    chars = {chr(c) for c in range(0x20, 0x7F)} | set('ÀÁÂÃÇÉÊÍÓÔÕÚÜàáâãçéêíóôõúü\u00a0\u202fºª°–—‘’“”…−×·')
    chars |= {c for c in html if ord(c) > 0x7F and needs_glyph(c)}
    return chars


def needs_glyph(char):
    """Fora os controles e os separadores de linha, como em tests/fonts.test.mjs. Os espaços inseparáveis entram."""
    category = unicodedata.category(char)
    return category[0] != 'C' and category not in ('Zl', 'Zp')


def source(folder, path):
    target = folder / path.rsplit('/', 1)[1]
    if not target.exists():
        url = f'https://raw.githubusercontent.com/google/fonts/{COMMIT}/{urllib.parse.quote(path)}'
        urllib.request.urlretrieve(url, target)
    return target


def rename(font, family, subfamily):
    names = font['name']
    full = f'{family} {subfamily}'.strip()
    values = {1: full if subfamily not in ('Regular', 'Bold') else family,
              2: subfamily if subfamily in ('Regular', 'Bold') else 'Regular',
              3: full, 4: full, 6: full.replace(' ', '')}
    # Só ficam direitos (0), licença (13 e 14) e os nomes novos.
    names.names = [n for n in names.names if n.nameID in (0, 13, 14)]
    for name_id, value in values.items():
        names.setName(value, name_id, 3, 1, 0x409)
    if 'CFF ' in font:
        cff = font['CFF '].cff
        cff.fontNames = [values[6]]
        top = cff[cff.fontNames[0]]
        for key in ('FamilyName', 'FullName'):
            if hasattr(top, key):
                setattr(top, key, full)


def check(path, family, expected):
    """Reabre o WOFF2 gravado e confere os nomes internos e os caracteres que ele de fato contém."""
    font = TTFont(path)
    shown = [font['name'].getDebugName(i) or '' for i in (1, 4, 6)]
    if any(re.search('Saira|WDXL|Lubrifont', name) for name in shown) or not shown[1].startswith(family):
        sys.exit(f'{path.name}: nome interno inesperado {shown}')
    missing = expected - {chr(c) for c in font.getBestCmap()}
    if missing:
        sys.exit(f'{path.name}: faltam {ascii("".join(sorted(missing)))}')


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    folder = Path(sys.argv[1]).resolve()
    folder.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    chars = used_characters()
    manifest = []
    for key, family, weight, path, text in FONTS:
        origin = source(folder, path)
        font = TTFont(origin, recalcTimestamp=False)
        wanted = set(text) if text else chars
        if 'fvar' in font:
            low, high = map(int, weight.split())
            font = instancer.instantiateVariableFont(font, {'wdth': 100, 'wght': (low, high)})
        options = subset.Options()
        options.layout_features += ['tnum', 'lnum']
        options.name_IDs = [0, 1, 2, 3, 4, 6, 13, 14]
        options.recalc_timestamp = False
        subsetter = subset.Subsetter(options)
        subsetter.populate(unicodes=[ord(c) for c in wanted])
        subsetter.subset(font)
        subfamily = key.rsplit('-', 1)[1] if '-' in key else ''
        subfamily = {'400': 'Regular', '700': 'Bold', '500': 'Medium', '600': 'SemiBold'}.get(subfamily, 'Regular')
        rename(font, family, subfamily)
        font.flavor = 'woff2'
        font.save(OUT / f'{key}.woff2')
        cmap = TTFont(origin).getBestCmap()
        check(OUT / f'{key}.woff2', family, {c for c in wanted if ord(c) in cmap})
        manifest.append({
            'file': f'{key}.woff2', 'family': family, 'weight': weight, 'source': path,
            'rights_source': RIGHTS[path.split('/')[1]],
            'sha256': hashlib.sha256((OUT / f'{key}.woff2').read_bytes()).hexdigest(),
            'source_sha256': hashlib.sha256(origin.read_bytes()).hexdigest(),
            'characters': ''.join(sorted(c for c in wanted if ord(c) in cmap)),
            'not_in_source': ''.join(sorted(c for c in wanted if ord(c) not in cmap)),
        })
        print(f'{key}: {(OUT / f"{key}.woff2").stat().st_size} bytes, {len(manifest[-1]["characters"])} caracteres, '
              f'fora da original: {ascii(manifest[-1]["not_in_source"])}')
    data = {'repository': 'https://github.com/google/fonts', 'commit': COMMIT, 'fonts': manifest}
    (OUT / 'fonts.json').write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    main()
