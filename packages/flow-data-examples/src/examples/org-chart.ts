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
        title: "Acme Corp",
        data: { role: "organization" },
        children: [
          {
            id: "dept-engineering",
            type: "regular",
            title: "Engineering",
            data: { role: "department" },
            children: [
              {
                id: "team-frontend",
                type: "regular",
                title: "Frontend",
                data: { role: "team" },
              },
              {
                id: "team-backend",
                type: "regular",
                title: "Backend",
                data: { role: "team" },
              },
            ],
          },
          {
            id: "dept-sales",
            type: "regular",
            title: "Sales",
            data: { role: "department" },
          },
        ],
      },
    ],
  },
};
