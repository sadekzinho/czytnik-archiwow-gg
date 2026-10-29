#!/usr/bin/env python3
"""
Składa czytnik w jeden samodzielny plik HTML (czytnik-gg.html), który można pobrać i otworzyć
w przeglądarce bez instalowania czegokolwiek.

    python build.py

Źródła:
    src/index.html, src/style.css  — strona i wygląd
    src/silnik/*.js                — odczyt archives.dat i analizy (bez dostępu do strony)
    src/start/*.js                 — ekran startowy: wybór folderu, postęp, błędy
    src/js/*.js                    — widoki aplikacji, uruchamiane po wczytaniu archiwum: startApp(DATA)
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / 'src'
OUT = ROOT / 'czytnik-gg.html'


def read_all(folder):
    return '\n'.join(p.read_text(encoding='utf-8') for p in sorted((SRC / folder).glob('*.js')))


def build():
    html = (SRC / 'index.html').read_text(encoding='utf-8')
    css = (SRC / 'style.css').read_text(encoding='utf-8')
    js = ("(() => {\n'use strict';\n" + read_all('silnik') + '\n' + read_all('start')
          + '\nfunction startApp(DATA) {\n' + read_all('js') + '\n}\n})();')
    if '</script' in js.lower():
        raise SystemExit('Kod zawiera "</script" — to przerwałoby osadzenie w HTML.')
    for name, value in (('/*__CSS__*/', css), ('/*__JS__*/', js)):
        assert name in html, name
        html = html.replace(name, value, 1)
    OUT.write_text(html, encoding='utf-8', newline='\n')
    print('Gotowe: %s (%d kB)' % (OUT.name, OUT.stat().st_size // 1024))


if __name__ == '__main__':
    build()
