#!/usr/bin/env python3
"""Wrap a hand-authored SVG body into a draw.io-compatible .drawio.svg.

Usage:
  python3 wrap_drawio_svg.py --drawio FOO.drawio --body FOO.body.svg \
      --out FOO.drawio.svg --width 900 --height 500

- FOO.drawio       : the editable mxfile XML (embedded verbatim into content="")
- FOO.body.svg     : raw SVG fragment (shapes only, NO outer <svg>) — the visual
- Result renders on GitHub/markdown AND opens editable in draw.io / Confluence.

A white background + a shared <marker id="arrow"> (open arrowhead) are injected
automatically, so the body can use marker-end="url(#arrow)".
"""
import argparse


def esc_attr(s: str) -> str:
    return (s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
             .replace('"', "&quot;").replace("\n", "&#10;"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--drawio", required=True)
    ap.add_argument("--body", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--width", required=True, type=int)
    ap.add_argument("--height", required=True, type=int)
    a = ap.parse_args()

    with open(a.drawio, encoding="utf-8") as fh:
        drawio_xml = fh.read()
    with open(a.body, encoding="utf-8") as fh:
        body = fh.read()

    marker = ('<defs>'
              '<marker id="arrow" markerWidth="12" markerHeight="12" refX="8" refY="3" '
              'orient="auto" markerUnits="strokeWidth">'
              '<path d="M0,0 L8,3 L0,6" fill="none" stroke="#666666" stroke-width="1.2"/>'
              '</marker>'
              '<marker id="arrowfill" markerWidth="12" markerHeight="12" refX="7" refY="3" '
              'orient="auto" markerUnits="strokeWidth">'
              '<path d="M0,0 L8,3 L0,6 z" fill="#666666"/>'
              '</marker>'
              '</defs>')

    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" '
           f'xmlns:xlink="http://www.w3.org/1999/xlink" '
           f'width="{a.width}px" height="{a.height}px" '
           f'viewBox="0 0 {a.width} {a.height}" content="{esc_attr(drawio_xml)}">\n'
           f'<rect x="0" y="0" width="{a.width}" height="{a.height}" fill="#ffffff"/>\n'
           f'{marker}\n{body}\n</svg>\n')

    with open(a.out, "w", encoding="utf-8") as fh:
        fh.write(svg)
    print(f"wrote {a.out} ({a.width}x{a.height})")


if __name__ == "__main__":
    main()
