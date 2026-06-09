#!/usr/bin/env python3
"""Helper to emit draw.io-compatible .drawio.svg files.

A .drawio.svg is a normal SVG (renders on GitHub / in markdown) that ALSO carries
the editable draw.io model in the root <svg content="..."> attribute, so opening it
in draw.io / the Confluence draw.io macro round-trips to a fully editable diagram.

This module only provides primitives; each diagram has its own small generator.
"""
import html
import xml.sax.saxutils as su


def esc_attr(s: str) -> str:
    # draw.io stores the mxfile XML in the content attribute, fully escaped.
    return (s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
             .replace('"', "&quot;").replace("\n", "&#10;"))


def text_lines(label):
    """Accept a string with <br> or a list -> list of plain lines."""
    if isinstance(label, list):
        return label
    return label.replace("<br/>", "<br>").split("<br>")


def node_svg(x, y, w, h, lines, fill, stroke, rx=8):
    out = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" ry="{rx}" '
           f'fill="{fill}" stroke="{stroke}" stroke-width="1.5"/>']
    n = len(lines)
    line_h = 15
    total = n * line_h
    cy = y + h / 2 - total / 2 + 11
    for i, ln in enumerate(lines):
        if i == 0:
            attrs = 'font-size="11" font-weight="bold" fill="#222222"'
        else:
            attrs = 'font-size="10" fill="#555555"'
        out.append(f'<text x="{x + w/2}" y="{cy + i*line_h}" text-anchor="middle" '
                   f'font-family="Helvetica,Arial,sans-serif" {attrs}>'
                   f'{su.escape(ln)}</text>')
    return "\n".join(out)


def clip_to_rect(cx, cy, rect):
    """Point where line from rect center toward (cx,cy) meets the rect border."""
    rx, ry, rw, rh = rect
    mx, my = rx + rw / 2, ry + rh / 2
    dx, dy = cx - mx, cy - my
    if dx == 0 and dy == 0:
        return mx, my
    sx = (rw / 2) / abs(dx) if dx != 0 else float("inf")
    sy = (rh / 2) / abs(dy) if dy != 0 else float("inf")
    s = min(sx, sy)
    return mx + dx * s, my + dy * s


def edge_svg(src_rect, dst_rect, color="#888888", dashed=False, label=None):
    sx, sy, sw, sh = src_rect
    dx, dy, dw, dh = dst_rect
    smx, smy = sx + sw / 2, sy + sh / 2
    dmx, dmy = dx + dw / 2, dy + dh / 2
    x1, y1 = clip_to_rect(dmx, dmy, src_rect)
    x2, y2 = clip_to_rect(smx, smy, dst_rect)
    dash = ' stroke-dasharray="5 4"' if dashed else ""
    out = [f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" '
           f'stroke="{color}" stroke-width="1.4"{dash} marker-end="url(#arrow)"/>']
    if label:
        out.append(f'<text x="{(x1+x2)/2:.1f}" y="{(y1+y2)/2 - 4:.1f}" text-anchor="middle" '
                   f'font-family="Helvetica,Arial,sans-serif" font-size="9" fill="#444">'
                   f'<tspan dy="0" style="background:#fff">{su.escape(label)}</tspan></text>')
    return "\n".join(out)


def svg_document(width, height, body, drawio_xml, title=None):
    content = esc_attr(drawio_xml)
    marker = ('<defs><marker id="arrow" markerWidth="10" markerHeight="10" refX="8" refY="3" '
              'orient="auto" markerUnits="strokeWidth">'
              '<path d="M0,0 L8,3 L0,6" fill="none" stroke="#888888" stroke-width="1.2"/>'
              '</marker></defs>')
    t = ""
    if title:
        t = (f'<text x="20" y="30" font-family="Helvetica,Arial,sans-serif" '
             f'font-size="16" font-weight="bold">{su.escape(title)}</text>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" '
            f'xmlns:xlink="http://www.w3.org/1999/xlink" '
            f'width="{width}px" height="{height}px" viewBox="0 0 {width} {height}" '
            f'content="{content}">\n'
            f'<rect x="0" y="0" width="{width}" height="{height}" fill="#ffffff"/>\n'
            f'{marker}\n{t}\n{body}\n</svg>\n')
