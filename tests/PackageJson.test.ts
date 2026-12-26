import { describe, expect, test } from "bun:test";
import packageJson from "../package.json" with { type: "json" };

const GATEWAY = "@flowscripter/io-gateway-http";

describe("package.json", () => {
  test("only depends on io-gateway-http for tests", () => {
    const manifest = packageJson as unknown as Record<
      string,
      Record<string, string> | undefined
    >;
    for (const field of [
      "dependencies",
      "peerDependencies",
      "optionalDependencies",
    ]) {
      expect(Object.keys(manifest[field] ?? {})).not.toContain(GATEWAY);
    }
    expect(Object.keys(manifest.devDependencies ?? {})).toContain(GATEWAY);
  });
});
