import { registerSharedModules } from "@flowscripter/dynamic-plugin-framework";
import * as ioApi from "@flowscripter/pluggable-io-framework-api";
// The package's `exports` do not list package.json, so it is imported by path.
import ioApiPackageJson from "../../node_modules/@flowscripter/pluggable-io-framework-api/package.json" with { type: "json" };

export const IO_API_PACKAGE = "@flowscripter/pluggable-io-framework-api";

/**
 * Supplies this CLI's copy of the IO API package to every plugin which
 * imports it, so that classes such as `PermanentIOError` keep one identity
 * across the plugin boundary. Plugins installed with `plugin:add` resolve
 * their own copy otherwise, and plugins which declare the package in
 * `sharedModules` are rejected when the host has not registered it.
 * Must run before the first plugin is loaded. Calling it again is a no-op.
 */
export function registerSharedIOApi(): void {
  registerSharedModules({
    [IO_API_PACKAGE]: { version: ioApiPackageJson.version, exports: ioApi },
  });
}
