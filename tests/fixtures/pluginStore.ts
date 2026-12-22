import { mkdir, mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type {
  ComplexOption,
  SubCommand,
  Values,
} from "@flowscripter/dynamic-cli-framework";
import type { ProviderRegistry } from "@flowscripter/pluggable-io-framework";
import { createProviderRegistry } from "../../src/util/providerRegistry.ts";
import { registerSharedIOApi } from "../../src/util/sharedModules.ts";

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
  const pluginsPath = await mkdtemp(
    join(tmpdir(), "flowscripter-io-cli-plugins-test-"),
  );
  await mkdir(join(pluginsPath, "@flowscripter"), { recursive: true });
  await symlink(
    resolve(
      import.meta.dir,
      "..",
      "..",
      "node_modules",
      "@flowscripter",
      "io-plugin-filesystem",
    ),
    join(pluginsPath, "@flowscripter", "io-plugin-filesystem"),
    "junction",
  );
  registerSharedIOApi();
  const registry = await createProviderRegistry(pluginsPath);
  return {
    registry,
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
