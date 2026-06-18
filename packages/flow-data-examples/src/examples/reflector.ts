import type { FlowDataExample } from "../types";

export const reflector: FlowDataExample = {
  name: "Reflector",
  description:
    'Two nodes whose `type`s (`jdbc-data-pump`, `sftp-file-download`) are host-specific and have no bespoke renderer registered — they exercise the unknown-type fallback, rendering as regular nodes instead of React Flow\'s bare default box. Also carries a deliberately dangling edge (target `"Stop"` does not exist) to exercise edge validation: the editor ignores it and warns in the console while the rest of the layout loads.',
  data: {
    kind: "hierarchy",
    nodes: [
      {
        id: "Extract Audit Logs",
        type: "jdbc-data-pump",
        title: "Extract Audit Logs",
        subTitle: "JDBC query",
        description: "Extract audit logs",
        data: {},
      },
      {
        id: "Extract Transfer Files",
        type: "sftp-file-download",
        title: "Extract Transfer Files",
        subTitle: "SFTP download",
        description: "Extract transfer files",
        data: {},
      },
    ],
    edges: [
      {
        id: "default-Extract Audit Logs-Extract Transfer Files",
        source: "Extract Audit Logs",
        target: "Extract Transfer Files",
      },
      // Deliberately dangling: target "Stop" is not a declared node. The
      // editor must ignore this edge (and warn in the console) rather than
      // letting ELK choke on the missing endpoint.
      {
        id: "dangling-Extract Transfer Files-Stop",
        source: "Extract Transfer Files",
        target: "Stop",
      },
    ],
  },
};
