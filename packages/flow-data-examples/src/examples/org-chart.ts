import type { FlowDataExample } from "../types";

export const orgChart: FlowDataExample = {
  name: "Org Chart",
  description:
    "5-node organizational chart with departments and teams. Explicit parent→child edges; positions and viewport are derived by the layout engine.",
  data: {
    kind: "hierarchy",
    nodes: [
      { id: "org-acme", type: "regular", title: "Acme Corp", data: { role: "organization" } },
      {
        id: "dept-engineering",
        type: "regular",
        title: "Engineering",
        data: { role: "department" },
      },
      { id: "team-frontend", type: "regular", title: "Frontend", data: { role: "team" } },
      { id: "team-backend", type: "regular", title: "Backend", data: { role: "team" } },
      { id: "dept-sales", type: "regular", title: "Sales", data: { role: "department" } },
    ],
    edges: [
      { id: "org-acme->dept-engineering", source: "org-acme", target: "dept-engineering" },
      {
        id: "dept-engineering->team-frontend",
        source: "dept-engineering",
        target: "team-frontend",
      },
      { id: "dept-engineering->team-backend", source: "dept-engineering", target: "team-backend" },
      { id: "org-acme->dept-sales", source: "org-acme", target: "dept-sales" },
    ],
  },
};
