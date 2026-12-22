import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PermanentIOError } from "@flowscripter/pluggable-io-framework-api";
import {
  IO_API_PACKAGE,
  registerSharedIOApi,
} from "../../src/util/sharedModules.ts";

describe("registerSharedIOApi", () => {
  let pluginsPath: string;

  beforeAll(async () => {
    // A plugin installed in its own prefix next to a second copy of the API package.
    pluginsPath = await mkdtemp(
      join(tmpdir(), "flowscripter-io-cli-shared-test-"),
    );
    const apiPath = join(
      pluginsPath,
      "node_modules",
      ...IO_API_PACKAGE.split("/"),
    );
    await mkdir(apiPath, { recursive: true });
    await writeFile(
      join(apiPath, "package.json"),
      JSON.stringify({
        name: IO_API_PACKAGE,
        version: "3.2.0",
        type: "module",
        main: "index.js",
      }),
    );
    await writeFile(
      join(apiPath, "index.js"),
      "export class PermanentIOError extends Error {}\n",
    );
    await writeFile(
      join(pluginsPath, "plugin.js"),
      `import { PermanentIOError } from "${IO_API_PACKAGE}";\n` +
        `export const error = new PermanentIOError("missing");\n`,
    );
  });

  afterAll(async () => {
    await rm(pluginsPath, { recursive: true, force: true });
  });

  test("a plugin's error is an instance of the host's PermanentIOError", async () => {
    registerSharedIOApi();
    const { error } = await import(join(pluginsPath, "plugin.js"));
    expect(error).toBeInstanceOf(PermanentIOError);
  });

  test("registering again is a no-op", () => {
    expect(() => registerSharedIOApi()).not.toThrow();
  });
});
