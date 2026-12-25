import { describe, expect, test } from "bun:test";
import { homedir } from "node:os";
import { join } from "node:path";
import {
  getLibPath,
  getPluginsNodeModulesPath,
} from "../../src/util/pluginsDir.ts";

describe("pluginsDir", () => {
  test("plugins are installed under ~/.flowscripter-io-cli/plugins", () => {
    expect(getPluginsNodeModulesPath()).toBe(
      join(homedir(), ".flowscripter-io-cli", "plugins", "node_modules"),
    );
  });

  test("native libraries go to ~/.flowscripter-io-cli/lib", () => {
    expect(getLibPath()).toBe(join(homedir(), ".flowscripter-io-cli", "lib"));
  });
});
