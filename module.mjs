// @ts-check
import { appRoot } from "@prisma/composer";
import modernTreasuryMcpService from "./packages/mcp-server/service.mjs";

export default appRoot("modern-treasury-node", ({ provision }) => {
  provision(modernTreasuryMcpService, { id: "moderntreasurymcp" });
});
