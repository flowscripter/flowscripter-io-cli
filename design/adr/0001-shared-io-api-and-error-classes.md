# 0001: Shared IO API Module and Error Classes in Command Output

- **Status:** Proposed
- **Date:** 2026-12-13

## Context

IO plugins are now npm packages built with `tsc`, with `@flowscripter/pluggable-io-framework-api` as a peer dependency, and they declare it in `sharedModules`. `plugin:add` installs a second copy of the API package into the plugin store, so without help a `PermanentIOError` thrown by a plugin is not an instance of the CLI's `PermanentIOError`, and a plugin that declares the module is rejected when the host has not registered it.

The compiled executable gives no way to evaluate code inside it, so a functional test needs the class check to show in the command output.

## Decision

- `cli()` calls `registerSharedIOApi()` before it builds the provider registry. It registers the CLI's own copy of the API package, with its version, through `registerSharedModules`.
- Every command is wrapped by `classifyIOErrors`. A `PermanentIOError` is reported as `Permanent IO error: <message>`, a `TransientIOError` as `Transient IO error, retrying may succeed: <message>`, and any other error is unchanged. The exit code stays 3.
- The executable is compiled with `--compile-autoload-package-json`. Without it a Bun standalone executable cannot resolve bare imports from the plugin store's `node_modules` (only packages embedded in the executable resolve), so a plugin with its own dependencies, such as `io-plugin-s3` and the AWS SDK, fails to load.

## Consequences

- One class identity for the API package across the plugin boundary, checked by a functional test against the compiled executable.
- Error messages for IO errors gain a prefix.
- The shared `release-bun-executable` and `validate-bun-executable-pr` workflows must pass the extra compile flag for this repo.
