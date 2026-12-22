import {
  type BaseCLIFeatureOptions,
  PrettyPrinterServiceProvider,
  SyntaxHighlighterServiceProvider,
  launchMultiCommandCLI,
} from "@flowscripter/dynamic-cli-framework";
import {
  SupportedArch,
  SupportedOs,
} from "@flowscripter/dynamic-cli-framework-api";
import { createCopyCommand } from "./commands/copy.ts";
import { createDeleteCommand } from "./commands/delete.ts";
import { createGetPropertiesCommand } from "./commands/get-properties.ts";
import { createHashCommand } from "./commands/hash.ts";
import { createListCommand } from "./commands/list.ts";
import { createMoveCommand } from "./commands/move.ts";
import { createSetPropertiesCommand } from "./commands/set-properties.ts";
import {
  PLUGGABLE_IO_FRAMEWORK_PACKAGE_JSON_NAMESPACE,
  getPluginsNodeModulesPath,
} from "./util/pluginsDir.ts";
import { classifyIOErrors } from "./util/classifyIOErrors.ts";
import { createProviderRegistry } from "./util/providerRegistry.ts";
import { registerSharedIOApi } from "./util/sharedModules.ts";
import packageJson from "../package.json";

export function getCLIFeatureOptions(): BaseCLIFeatureOptions {
  return {
    // The key-value service, backed by the config file, stores the auto-upgrade answer.
    configFileSupportEnabled: true,
    keyValueServiceEnabled: true,
    argumentPrompterServiceEnabled: true,
    // The spawn service lets plugin:add/plugin:remove quote the package manager output and
    // clear it on success.
    spawnServiceEnabled: true,
    fetchServiceEnabled: true,
    upgradeServiceEnabled: true,
    pluginServiceEnabled: true,
    pluginServiceRemoteConfig: {
      name: "npmjs",
      registryUrl: "https://registry.npmjs.org",
      packageJsonNamespace: PLUGGABLE_IO_FRAMEWORK_PACKAGE_JSON_NAMESPACE,
    },
    pluginServiceLocalConfig: {
      nodeModulesPath: getPluginsNodeModulesPath(),
      packageJsonNamespace: PLUGGABLE_IO_FRAMEWORK_PACKAGE_JSON_NAMESPACE,
    },
    upgradeLocationsConfig: {
      supportedPlatforms: [
        { os: SupportedOs.LINUX, arch: SupportedArch.X64 },
        { os: SupportedOs.LINUX, arch: SupportedArch.ARM64 },
        { os: SupportedOs.MACOS, arch: SupportedArch.ARM64 },
        { os: SupportedOs.WINDOWS, arch: SupportedArch.X64 },
        { os: SupportedOs.WINDOWS, arch: SupportedArch.ARM64 },
      ],
      githubRelease: {
        owner: "flowscripter",
        repo: "flowscripter-io-cli",
        assetPattern: "flowscripter-io-cli_{os}_{arch}.zip",
      },
      linuxScript: {
        scriptUrl:
          "https://raw.githubusercontent.com/flowscripter/flowscripter-io-cli/main/script/install.sh",
      },
      homebrew: {
        tap: "flowscripter/tap",
        formula: "flowscripter-io-cli",
      },
      winget: {
        packageId: "Flowscripter.flowscripter-io-cli",
      },
    },
  };
}

export async function cli(): Promise<void> {
  registerSharedIOApi();
  const registry = await createProviderRegistry();
  await launchMultiCommandCLI(
    [
      createListCommand(registry),
      createGetPropertiesCommand(registry),
      createSetPropertiesCommand(registry),
      createDeleteCommand(registry),
      createCopyCommand(registry),
      createMoveCommand(registry),
      createHashCommand(registry),
    ].map(classifyIOErrors),
    "Example CLI for pluggable-io-framework.",
    "flowscripter-io-cli",
    packageJson.version,
    [
      new PrettyPrinterServiceProvider(40),
      new SyntaxHighlighterServiceProvider(35),
    ],
    getCLIFeatureOptions(),
  );
}
