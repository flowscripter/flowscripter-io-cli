import { mkdir, mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type {
  ComplexOption,
  SubCommand,
  Values,
} from "@flowscripter/dynamic-cli-framework";
import type {
  GatewayRegistry,
  ProviderRegistry,
} from "@flowscripter/pluggable-io-framework";
import { createGatewayRegistry } from "../../src/util/gatewayRegistry.ts";
import { createProviderRegistry } from "../../src/util/providerRegistry.ts";
import { registerSharedIOApi } from "../../src/util/sharedModules.ts";

async function createPluginStore(...packages: string[]): Promise<string> {
  const pluginsPath = await mkdtemp(
    join(tmpdir(), "flowscripter-io-cli-plugins-test-"),
  );
  await mkdir(join(pluginsPath, "@flowscripter"), { recursive: true });
  for (const name of packages) {
    await symlink(
      resolve(
        import.meta.dir,
        "..",
        "..",
        "node_modules",
        "@flowscripter",
        name,
      ),
      join(pluginsPath, "@flowscripter", name),
      "junction",
    );
  }
  registerSharedIOApi();
  return pluginsPath;
}

/**
 * Simulates `flowscripter-io-cli plugin:add @flowscripter/io-plugin-filesystem`
 * by symlinking the published package (a devDependency purely for tests)
 * into a temp plugin store, then discovers it through the CLI's registry.
 * Returns the store path and a cleanup function.
 */
export async function installFilesystemPlugin(): Promise<{
  registry: ProviderRegistry;
  pluginsPath: string;
  cleanup: () => Promise<void>;
}> {
  const pluginsPath = await createPluginStore("io-plugin-filesystem");
  const registry = await createProviderRegistry(pluginsPath);
  return {
    registry,
    pluginsPath,
    cleanup: async () => {
      await rm(pluginsPath, { recursive: true, force: true });
    },
  };
}

/**
 * Simulates `plugin:add` of both `@flowscripter/io-gateway-http` and
 * `@flowscripter/io-plugin-filesystem` (devDependencies purely for tests)
 * into one temp plugin store, then discovers the providers and the gateways
 * through the CLI's registries. Returns both, the store path and a cleanup
 * function.
 */
export async function installGatewayPlugin(): Promise<{
  providers: ProviderRegistry;
  gateways: GatewayRegistry;
  pluginsPath: string;
  cleanup: () => Promise<void>;
}> {
  const pluginsPath = await createPluginStore(
    "io-plugin-filesystem",
    "io-gateway-http",
  );
  const providers = await createProviderRegistry(pluginsPath);
  const gateways = await createGatewayRegistry(pluginsPath);
  return {
    providers,
    gateways,
    pluginsPath,
    cleanup: async () => {
      await rm(pluginsPath, { recursive: true, force: true });
    },
  };
}

/** A `file` location argument value. */
export function fileLocation(path: string, fields: Values = {}): Values {
  return { protocol: "file", file: { path, ...fields } };
}

/**
 * The `file` group fields a command's location option offers, as
 * `name` or `name?` when optional.
 */
export function fileLocationFields(
  command: SubCommand,
  optionName: string,
): string[] {
  const option = command.options.find(
    (o) => o.name === optionName,
  ) as ComplexOption;
  const file = option.properties.find(
    (p) => p.name === "file",
  ) as ComplexOption;
  return file.properties.map((p) => (p.isOptional ? `${p.name}?` : p.name));
}

/** A registry with no provider plugin installed. */
export const emptyRegistry = {
  getProtocols: () => [],
  getFactory: () => undefined,
} as unknown as ProviderRegistry;
