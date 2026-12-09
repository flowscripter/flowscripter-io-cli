import type { ProviderRegistry } from "@flowscripter/pluggable-io-framework";

/**
 * Throws an error naming `plugin:add` when no IO provider plugin is
 * installed, so a command taking a location fails clearly before using it.
 */
export function requireProvider(registry: ProviderRegistry): void {
  if (registry.getProtocols().length === 0) {
    throw new Error(
      "No IO provider plugin is installed. Install one with: flowscripter-io-cli plugin:add <package>",
    );
  }
}
