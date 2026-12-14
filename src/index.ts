#!/usr/bin/env node

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js"
import { Transport } from "@modelcontextprotocol/sdk/shared/transport.js"
import { OpenAPIServer } from "./server.js"
import { loadConfig } from "./config.js"
import { StreamableHttpServerTransport } from "./transport/StreamableHttpServerTransport.js"
import { loadPrompts, loadResources } from "./content-loader.js"
import { Logger } from "./utils/logger.js"

/**
 * Main entry point for CLI usage
 */
async function main(): Promise<void> {
  const logger = new Logger(true)

  try {
    const config = loadConfig()
    logger.setVerbose(config.verbose)

    // Load prompts from file/URL/inline if specified
    if (config.promptsPath || config.promptsInline) {
      const prompts = await loadPrompts(config.promptsPath, config.promptsInline)
      if (prompts) {
        config.prompts = prompts
        logger.error(`Loaded ${prompts.length} prompt(s)`)
      }
    }

    // Load resources from file/URL/inline if specified
    if (config.resourcesPath || config.resourcesInline) {
      const resources = await loadResources(config.resourcesPath, config.resourcesInline)
      if (resources) {
        config.resources = resources
        logger.error(`Loaded ${resources.length} resource(s)`)
      }
    }

    const server = new OpenAPIServer(config)

    // Choose transport based on config
    let transport: Transport
    if (config.transportType === "http") {
      transport = new StreamableHttpServerTransport(
        config.httpPort!,
        config.httpHost,
        config.endpointPath,
        undefined,
        config.verbose,
      )
      await server.start(transport)
      logger.error(
        `OpenAPI MCP Server running on http://${config.httpHost}:${config.httpPort}${config.endpointPath}`,
      )
    } else {
      transport = new StdioServerTransport()
      await server.start(transport)
      logger.error("OpenAPI MCP Server running on stdio")
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Unknown argument")) {
      logger.fatal(error.message)
      process.exit(1)
    }

    logger.fatal("Failed to start server:", error)
    process.exit(1)
  }
}

// Re-export important classes for library usage
export * from "./server.js"
export * from "./api-client.js"
export * from "./config.js"
export * from "./tools-manager.js"
export * from "./openapi-loader.js"
export * from "./auth-provider.js"
export * from "./transport/StreamableHttpServerTransport.js"
export * from "./prompts-manager.js"
export * from "./resources-manager.js"
export * from "./prompt-types.js"
export * from "./resource-types.js"
export * from "./types/extra-tools.js"
export * from "./utils/logger.js"
export { BinaryResponse } from "./utils/media-types.js"

// Export the main function for programmatic usage
export { main }
