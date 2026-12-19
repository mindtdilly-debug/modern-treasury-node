#!/usr/bin/env node

import { selectTools } from './server';
import { McpOptions, parseCLIOptions } from './options';
import { launchStdioServer } from './stdio';
import { launchStreamableHTTPServer } from './http';
import type { McpTool } from './types';
import { configureLogger, getLogger } from './logger';

async function main() {
  const options = parseOptionsOrError();
  configureLogger({
    level: options.debug ? 'debug' : 'info',
    pretty: options.logFormat === 'pretty',
  });

  const selectedTools = await selectToolsOrError(options);

  getLogger().info(
    { tools: selectedTools.map((e) => e.tool.name) },
    `MCP Server starting with ${selectedTools.length} tools`,
  );

  switch (options.transport) {
    case 'stdio':
      await launchStdioServer(options);
      break;
    case 'http':
      await launchStreamableHTTPServer({
        mcpOptions: options,
        port: options.socket ?? options.port,
      });
      break;
  }
}

// When Prisma Compute (or `prisma dev`) boots this file as a deployed
// service, it imports it rather than runs it as the process entry, and the
// reserved port arrives as a COMPOSER_<SERVICE_ADDRESS>_PORT variable.
const bootedAsDeployedService = Object.keys(globalThis.process?.env ?? {}).some((name) =>
  /^COMPOSER_[A-Z0-9_]+_PORT$/.test(name),
);

if (require.main === module || bootedAsDeployedService) {
  main().catch((error) => {
    // Logger might not be initialized yet
    console.error('Fatal error in main()', error);
    process.exit(1);
  });
}

function parseOptionsOrError() {
  try {
    return parseCLIOptions();
  } catch (error) {
    // Logger is initialized after options, so use console.error here
    console.error('Error parsing options', error);
    process.exit(1);
  }
}

async function selectToolsOrError(options: McpOptions): Promise<McpTool[]> {
  try {
    const includedTools = selectTools(options);
    if (includedTools.length === 0) {
      getLogger().error('No tools match the provided filters');
      process.exit(1);
    }
    return includedTools;
  } catch (error) {
    getLogger().error({ error }, 'Error filtering tools');
    process.exit(1);
  }
}
