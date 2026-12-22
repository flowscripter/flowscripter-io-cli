import { homedir } from "node:os";
import { dirname, join } from "node:path";

export const PLUGGABLE_IO_FRAMEWORK_PACKAGE_JSON_NAMESPACE =
  "pluggable-io-framework";

/**
 * Local plugin install directory shared between the CLI's built-in plugin
 * service (`plugin add`/`plugin list`, see cli.ts) and our own
 * NpmPluginRepository scan for provider-factory extensions (see
 * providerRegistry.ts) - both must point at the same install location.
 */
export function getPluginsNodeModulesPath(): string {
  return join(homedir(), ".flowscripter-io-cli", "plugins", "node_modules");
}

/**
 * Folder for native libraries, `lib` next to `plugins`
 * (`~/.flowscripter-io-cli/lib`). Native plugins installed under
 * `plugins/node_modules` derive the same folder from their own location
 * through `@flowscripter/bun-ffi-loader`; packages compiled into the CLI
 * binary are given it explicitly.
 */
export function getLibPath(): string {
  return join(dirname(dirname(getPluginsNodeModulesPath())), "lib");
}
