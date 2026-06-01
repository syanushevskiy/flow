#!/usr/bin/env python3
import os
from _gen_svg import node_svg, edge_svg, svg_document, text_lines

HERE = os.path.dirname(os.path.abspath(__file__))

BLUE = ("#dae8fc", "#6c8ebf")    # shared
GREEN = ("#d5e8d4", "#82b366")   # host side
ORANGE = ("#ffe6cc", "#d79b00")  # iframe side
GRAY = ("#f5f5f5", "#666666")    # leaf / contract

# id -> (x, y, w, h, [lines], (fill,stroke))
N = {
    "api":        (40,  240, 190, 50, ["com.db.tws.xsight.flow.api", "leaf · types only · zero deps"], GRAY),
    "logger":     (40,  450, 190, 50, ["com.db.tws.xsight.flow.valtio-logger", "leaf · dev-only store logging"], ORANGE),
    "core":       (300, 240, 190, 50, ["com.db.tws.xsight.flow.core", "pure transformations"], BLUE),
    "schema":     (560, 130, 190, 50, ["com.db.tws.xsight.flow.schema", "zod runtime validation"], BLUE),
    "components": (560, 370, 190, 50, ["com.db.tws.xsight.flow.components", "shadcn/ui · node & edge types"], ORANGE),
    "fetch":      (820, 30,  190, 50, ["com.db.tws.xsight.flow.fetch", "http FlowData loader"], GREEN),
    "client":     (820, 170, 190, 50, ["com.db.tws.xsight.flow.client", "host SDK · FlowProvider/Editor"], GREEN),
    "examples":   (820, 310, 190, 50, ["com.db.tws.xsight.flow.data-examples", "sample FlowData payloads"], BLUE),
    "editor":     (820, 450, 190, 50, ["com.db.tws.xsight.flow.editor", "iframe runtime · valtio stores"], ORANGE),
    "playground": (1080, 170, 190, 50, ["com.db.tws.xsight.flow.playground", "host simulator (dev only)"], GREEN),
    "main":       (1080, 410, 190, 50, ["apps/main", "iframe editor app (Vite)"], ORANGE),
}

# dependent -> dependency  (arrow reads "A depends on B")
E = [
    ("core", "api"), ("schema", "core"), ("schema", "api"),
    ("components", "api"), ("components", "core"),
    ("fetch", "api"), ("fetch", "schema"),
    ("client", "api"), ("client", "core"),
    ("examples", "api"), ("examples", "core"),
    ("editor", "api"), ("editor", "core"), ("editor", "components"),
    ("editor", "schema"), ("editor", "logger"),
    ("playground", "client"), ("playground", "fetch"), ("playground", "examples"),
    ("main", "editor"), ("main", "components"),
]

def rect(i):
    x, y, w, h, _, _ = N[i]
    return (x, y, w, h)

body = []
body.append('<text x="20" y="56" font-family="Helvetica,Arial,sans-serif" font-size="11" fill="#555555">'
            'Arrow A &#8594; B reads &quot;A depends on B&quot;.  api is the leaf (zero deps); every package imports the contract types from api.</text>')
# edges first (under nodes)
for s, d in E:
    body.append(edge_svg(rect(s), rect(d)))
# nodes on top
for i, (x, y, w, h, lines, (fill, stroke)) in N.items():
    body.append(node_svg(x, y, w, h, lines, fill, stroke))

# legend
legend = [("#dae8fc", "#6c8ebf", "Shared", 40), ("#d5e8d4", "#82b366", "Host side", 150),
          ("#ffe6cc", "#d79b00", "Iframe side", 260), ("#f5f5f5", "#666666", "Leaf / contract", 380)]
body.append('<text x="20" y="575" font-family="Helvetica,Arial,sans-serif" font-size="11" font-weight="bold">Legend</text>')
for fill, stroke, label, lx in legend:
    body.append(f'<rect x="{lx}" y="585" width="100" height="26" rx="6" fill="{fill}" stroke="{stroke}"/>')
    body.append(f'<text x="{lx+50}" y="602" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="10">{label}</text>')

with open(os.path.join(HERE, "flow-dependency-graph.drawio"), encoding="utf-8") as fh:
    drawio_xml = fh.read()

svg = svg_document(1300, 640, "\n".join(body), drawio_xml, title="Flow — Internal Package Dependency Graph")
with open(os.path.join(HERE, "flow-dependency-graph.drawio.svg"), "w", encoding="utf-8") as fh:
    fh.write(svg)
print("wrote flow-dependency-graph.drawio.svg")
