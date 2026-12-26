import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type {
  GatewayRegistry,
  ProviderRegistry,
} from "@flowscripter/pluggable-io-framework";
import { createGatewayRegistry } from "../../src/util/gatewayRegistry.ts";
import { installGatewayPlugin } from "../fixtures/pluginStore.ts";

describe("createGatewayRegistry", () => {
  let providers: ProviderRegistry;
  let gateways: GatewayRegistry;
  let pluginsPath: string;
  let cleanup: () => Promise<void>;
  let folder: string;

  beforeAll(async () => {
    ({ providers, gateways, pluginsPath, cleanup } =
      await installGatewayPlugin());
    folder = await mkdtemp(join(tmpdir(), "flowscripter-io-cli-gateway-"));
    await writeFile(join(folder, "a.txt"), "hello");
  });

  afterAll(async () => {
    await rm(folder, { recursive: true, force: true });
    await cleanup();
  });

  test("discovers the gateway plugins in the local plugin store", async () => {
    const registry = await createGatewayRegistry(pluginsPath);
    expect(registry.getIds()).toEqual(["http"]);
  });

  test("provider discovery skips the gateway plugin", () => {
    expect(providers.getProtocols()).toEqual(["file"]);
  });

  test("starts the gateway and serves a file location over HTTP", async () => {
    const gateway = await gateways.startGateway();
    try {
      expect(gateway.locatorKind).toBe("url");
      const grant = await gateway.grantLocation(
        providers,
        `${pathToFileURL(folder).href}/`,
        { scope: "read" },
      );
      const response = await fetch(grant.locatorFor("a.txt"));
      expect(response.status).toBe(200);
      expect(await response.text()).toBe("hello");
      await grant.revoke();
    } finally {
      await gateway.close();
    }
  });
});

describe("createGatewayRegistry with an empty plugin store", () => {
  test("discovers no gateways", async () => {
    const pluginsPath = await mkdtemp(
      join(tmpdir(), "flowscripter-io-cli-empty-plugins-"),
    );
    try {
      const registry = await createGatewayRegistry(pluginsPath);
      expect(registry.getIds()).toEqual([]);
    } finally {
      await rm(pluginsPath, { recursive: true, force: true });
    }
  });
});
