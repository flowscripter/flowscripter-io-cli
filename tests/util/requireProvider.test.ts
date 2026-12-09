import { describe, expect, test } from "bun:test";
import type { ProviderRegistry } from "@flowscripter/pluggable-io-framework";
import { requireProvider } from "../../src/util/requireProvider.ts";

function createRegistry(protocols: string[]): ProviderRegistry {
  return { getProtocols: () => protocols } as unknown as ProviderRegistry;
}

describe("requireProvider", () => {
  test("passes when a provider is installed", () => {
    expect(() => requireProvider(createRegistry(["file"]))).not.toThrow();
  });

  test("names plugin:add when no provider is installed", () => {
    expect(() => requireProvider(createRegistry([]))).toThrow(
      "No IO provider plugin is installed. Install one with: flowscripter-io-cli plugin:add <package>",
    );
  });
});
