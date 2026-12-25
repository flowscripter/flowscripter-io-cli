import { describe, expect, test } from "bun:test";
import {
  SupportedArch,
  SupportedOs,
} from "@flowscripter/dynamic-cli-framework-api";
import { getCLIFeatureOptions } from "../src/cli.ts";

describe("getCLIFeatureOptions", () => {
  test("enables the spawn service alongside the plugin service", () => {
    const options = getCLIFeatureOptions();
    expect(options.pluginServiceEnabled).toBeTrue();
    expect(options.spawnServiceEnabled).toBeTrue();
  });

  test("enables the upgrade service and the services it depends on", () => {
    const options = getCLIFeatureOptions();
    expect(options.configFileSupportEnabled).toBeTrue();
    expect(options.keyValueServiceEnabled).toBeTrue();
    expect(options.fetchServiceEnabled).toBeTrue();
    expect(options.upgradeServiceEnabled).toBeTrue();
    expect(options.restartAfterAutoUpgrade).toBeUndefined();
  });

  test("supports only the platforms that have release assets", () => {
    const platforms =
      getCLIFeatureOptions().upgradeLocationsConfig?.supportedPlatforms;
    expect(platforms).toEqual([
      { os: SupportedOs.LINUX, arch: SupportedArch.X64 },
      { os: SupportedOs.LINUX, arch: SupportedArch.ARM64 },
      { os: SupportedOs.MACOS, arch: SupportedArch.ARM64 },
      { os: SupportedOs.WINDOWS, arch: SupportedArch.X64 },
      { os: SupportedOs.WINDOWS, arch: SupportedArch.ARM64 },
    ]);
    expect(platforms).not.toContainEqual({
      os: SupportedOs.MACOS,
      arch: SupportedArch.X64,
    });
  });

  test("points the upgrade locations at flowscripter-io-cli's own channels", () => {
    const config = getCLIFeatureOptions().upgradeLocationsConfig;
    expect(config?.githubRelease).toEqual({
      owner: "flowscripter",
      repo: "flowscripter-io-cli",
      assetPattern: "flowscripter-io-cli_{os}_{arch}.zip",
    });
    expect(config?.linuxScript).toEqual({
      scriptUrl:
        "https://raw.githubusercontent.com/flowscripter/flowscripter-io-cli/main/script/install.sh",
    });
    expect(config?.homebrew).toEqual({
      tap: "flowscripter/tap",
      formula: "flowscripter-io-cli",
    });
    expect(config?.winget).toEqual({
      packageId: "Flowscripter.flowscripter-io-cli",
    });
  });
});
