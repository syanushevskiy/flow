import type { FlowDataExample } from "../types";

export const orgChart: FlowDataExample = {
  name: "Org Chart",
  description:
    "5-node organizational chart with departments and teams. Edges and viewport are derived automatically from the hierarchy.",
  data: {
    kind: "hierarchy",
    nodes: [
      {
        id: "org-acme",
        type: "regular",
        label: "Acme Corp",
        data: { role: "organization" },
        children: [
          {
            id: "dept-engineering",
            type: "regular",
            label: "Engineering",
            data: { role: "department" },
            children: [
              {
                id: "team-frontend",
                type: "regular",
                label: "Frontend",
                data: { role: "team" },
              },
              {
                id: "team-backend",
                type: "regular",
                label: "Backend",
                data: { role: "team" },
              },
            ],
          },
          {
            id: "dept-sales",
            type: "regular",
            label: "Sales",
            data: { role: "department" },
          },
        ],
      },
    ],
  },
};
