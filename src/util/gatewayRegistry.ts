import {
  DefaultPluginManager,
  NpmPluginRepository,
} from "@flowscripter/dynamic-plugin-framework";
import { GatewayRegistry } from "@flowscripter/pluggable-io-framework";
import {
  PLUGGABLE_IO_FRAMEWORK_PACKAGE_JSON_NAMESPACE,
  getPluginsNodeModulesPath,
} from "./pluginsDir.ts";

/**
 * Creates a `GatewayRegistry` over the local plugin store that the CLI's
 * `plugin:add` command installs into, and discovers every installed gateway
 * factory. This package has no dependency on any gateway plugin; one must be
 * installed first, e.g.
 * `flowscripter-io-cli plugin:add @flowscripter/io-gateway-http`.
 * `cli()` does not call this: only a command that serves a native tool
 * needs a gateway, so other commands never load gateway plugins.
 * `registerSharedIOApi()` must have run before this is called.
 * `nodeModulesPath` defaults to that store; tests pass a temp folder.
 */
export async function createGatewayRegistry(
  nodeModulesPath: string = getPluginsNodeModulesPath(),
): Promise<GatewayRegistry> {
  const repository = new NpmPluginRepository({
    nodeModulesPath,
    packageJsonNamespace: PLUGGABLE_IO_FRAMEWORK_PACKAGE_JSON_NAMESPACE,
  });
  const registry = new GatewayRegistry(new DefaultPluginManager([repository]));
  await registry.discover();
  return registry;
}
