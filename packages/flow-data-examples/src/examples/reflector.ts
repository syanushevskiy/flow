import type { FlowDataExample } from "../types";

export const reflector: FlowDataExample = {
  name: "Reflector",
  description:
    'Exercises `FlowData` sanitization. Two nodes carry host-specific `type`s (`jdbc-data-pump`, `sftp-file-download`) with no registered renderer, and two more carry an empty `type` (`""`); `sanitizeFlowData` normalizes all of them to `regular` on ingest and logs a console summary. It also carries a deliberately dangling edge (target `"Stop"` does not exist), which `pruneDanglingEdges` drops with its own warning while the rest of the layout loads.',
  data: {
    nodes: [
      {
        id: "Extract Audit Logs",
        type: "jdbc-data-pump",
        title: "Extract Audit Logs",
        subTitle: "JDBC query",
        description: "Extract audit logs",
      },
      {
        id: "Extract Transfer Files",
        type: "sftp-file-download",
        title: "Extract Transfer Files",
        subTitle: "SFTP download",
        description: "Extract transfer files",
      },
      // Empty `type` — `sanitizeFlowData` resets these to `"regular"` on
      // ingest (and warns), the same path as the unknown types above.
      {
        id: "Empty Type A",
        type: "",
        title: "Empty Type A",
        subTitle: "no type",
        description: "type is an empty string",
      },
      {
        id: "Empty Type B",
        type: "",
        title: "Empty Type B",
        subTitle: "no type",
        description: "type is an empty string",
      },
    ],
    edges: [
      {
        id: "default-Extract Audit Logs-Extract Transfer Files",
        source: "Extract Audit Logs",
        target: "Extract Transfer Files",
      },
      {
        id: "Extract Transfer Files-Empty Type A",
        source: "Extract Transfer Files",
        target: "Empty Type A",
      },
      {
        id: "Empty Type A-Empty Type B",
        source: "Empty Type A",
        target: "Empty Type B",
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
