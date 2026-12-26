# flowscripter-io-cli

[![version](https://raw.githubusercontent.com/flowscripter/flowscripter-io-cli/badges/version.svg)](https://github.com/flowscripter/flowscripter-io-cli/releases)
[![build](https://github.com/flowscripter/flowscripter-io-cli/actions/workflows/release-bun-executable.yml/badge.svg?branch=main)](https://github.com/flowscripter/flowscripter-io-cli/actions/workflows/release-bun-executable.yml?query=branch%3Amain+is%3Asuccess)
[![coverage](https://raw.githubusercontent.com/flowscripter/flowscripter-io-cli/badges/coverage.svg)](https://github.com/flowscripter/flowscripter-io-cli/blob/badges/coverage.md)
[![license](https://raw.githubusercontent.com/flowscripter/flowscripter-io-cli/badges/license.svg)](https://github.com/flowscripter/flowscripter-io-cli/blob/main/LICENSE)

> CLI for [pluggable-io-framework](https://github.com/flowscripter/pluggable-io-framework)

## Installation

**NOTE**: The binaries are 10's of megabytes in size as the entire Bun runtime
is included.

#### MacOS

Via [Homebrew](https://brew.sh/):

`brew install flowscripter/tap/flowscripter-io-cli`

#### Linux

In a terminal:

`curl -fsSL https://raw.githubusercontent.com/flowscripter/flowscripter-io-cli/main/script/install.sh | sh`

#### Windows

Via [Winget](https://github.com/microsoft/winget-cli):

`winget install Flowscripter.flowscripter-io-cli`

#### Manual Install

You can download and extract the binary zip files from the
[releases](https://github.com/flowscripter/flowscripter-io-cli/releases) page.

## Upgrading

`flowscripter-io-cli --upgrade` checks the latest GitHub release and, when it
is newer, installs it with the method the CLI was installed with: Homebrew on
macOS, the install script on Linux, winget on Windows, or the release zip
otherwise. When the installed version is already the latest it says so.

`--install-method=<method>` overrides the detected method. The allowed methods
are `homebrew` and `github-release` on macOS, `linux-script` and
`github-release` on Linux, and `winget` and `github-release` on Windows.

The first interactive run asks once whether to enable automatic upgrades. With
"Yes", each later run checks for and installs a newer version before running
the command. With "No", it never asks again. The answer is stored in the
configuration file, `~/.flowscripteriocli.json` by default; remove the
`upgrade-status` entry under `key-values` to be asked again. Non-interactive
runs (no TTY) never prompt, and a failed version check never stops the
command.

The global `--config <path>` option sets a different configuration file, and
the `config:*` commands manage stored default option values.

## Locations

Every command addresses data through a location argument: `--source` and
`--dest` for `copy`/`move`, and `--location` for the other commands. A
location has a `protocol` and one group of fields per installed protocol:

- `--location.protocol=file` selects the protocol. The allowed values are
  the protocols of the installed provider plugins.
- `--location.file.path=/data` and the other fields of the selected protocol
  are taken from that protocol's provider plugin, and are validated against
  it. The selected protocol's group is required, a field for any other
  protocol is an error, and the arguments can be given in any order.
- For `file` (and other protocols with folders), a location with a
  `filename` addresses one file, one with a `pattern` (a glob such as
  `*.txt`) addresses the matching files in `path`, and one with neither
  addresses the whole `path` folder.
- Each command offers only the fields for what it can address:

  | Location                                     | Addresses                 | `filename` | `pattern`   |
  | -------------------------------------------- | ------------------------- | ---------- | ----------- |
  | `hash`                                       | a file                    | required   | not offered |
  | `delete`, `get-properties`, `set-properties` | a file or folder          | optional   | not offered |
  | `copy`/`move` `--dest`                       | a file or folder          | optional   | not offered |
  | `list`, `copy`/`move` `--source`             | a file, folder or pattern | optional   | optional    |

  Protocols whose location is a single `url` (`http`, `https`) are the same
  for every command.

`flowscripter-io-cli <command> --help` lists the fields of every installed
protocol.

## Commands

- `list --location [--recursive] [--regex]` - list a folder, or the files
  matching a pattern location, one JSON line per item
- `get-properties --location` - print a file or folder's properties as JSON
- `set-properties --location [--last-modified] [--content-type] [--properties.<protocol>.<name>]` - set properties: last modified time and
  content type apply to every protocol, and `--properties` holds one group
  per protocol for its own settable properties (e.g.
  `--properties.file.mode=384`)
- `delete --location` - delete a file or folder
- `copy --source --dest [--payload-kind]` - copy a file, a folder, or the
  files matching a pattern, using a direct provider copy when possible, with
  a progress bar for a single file. Prints the negotiated transfer path,
  e.g. `path: file/js -> file/js, direct`
- `move --source --dest [--payload-kind]` - move, with the same behaviour as
  `copy`
- `hash --location [--algorithm] [--payload-kind]` - hash a file by reading
  its stream directly, outside the framework's transfer path. `--algorithm`
  is one of `sha1`, `sha256` (the default, using a native hasher), `sha384`,
  `sha512` or `md5`

Common behaviour:

- `--payload-kind` is `auto` (the default, letting the registry choose),
  `js` or `native`. An unavailable kind fails with the kinds that are
  installed.
- During `list`, `copy`, `move` or `hash`, the first Ctrl-C stops gracefully and
  reports the result as stopped, and a second Ctrl-C cancels.
- An IO error from a provider plugin is reported with its class:
  `Permanent IO error: ...` will fail again, `Transient IO error, retrying
may succeed: ...` may not.
- Operations a protocol does not support (e.g. `list` over `https`) fail with
  a "not supported by protocol" error.
- Any required argument omitted on the command line is prompted for
  interactively, via
  [dynamic-cli-framework](https://github.com/flowscripter/dynamic-cli-framework)'s
  `ArgumentPrompterService`. For a location, the protocol is asked first (as
  a choice, even when only one protocol is installed), then only that
  protocol's fields from the table above: for example `hash` with `file`
  asks for `path` (Enter accepts the default `/`) and `filename`, and with
  `https` asks for `url` only. Optional fields such as `pattern` can be
  skipped with Enter. Prompted values are validated like command-line ones.
- With no provider plugin installed, every command that takes a location
  exits with `No IO provider plugin is installed. Install one with:
flowscripter-io-cli plugin:add <package>` and prompts for nothing.
  `--help` and `plugin:add` still work.

## Provider Plugins

This package has no dependency on any provider plugin. Install one or more
through the CLI's own plugin management (provided by
[dynamic-cli-framework](https://github.com/flowscripter/dynamic-cli-framework)'s
`plugin` commands). They are discovered at startup through
[dynamic-plugin-framework](https://github.com/flowscripter/dynamic-plugin-framework)'s
`NpmPluginRepository`, and several protocols, or several implementations of
one protocol, can be installed side by side:

```
flowscripter-io-cli plugin:add @flowscripter/io-plugin-filesystem
```

Plugins declare `@flowscripter/pluggable-io-framework-api` as a peer
dependency. At startup the CLI supplies its own copy of that package to every
plugin (with `registerSharedModules`), so error classes such as
`PermanentIOError` are the same class on both sides of the plugin boundary.

Gateway plugins such as
[io-gateway-http](https://github.com/flowscripter/io-gateway-http) are
installed the same way (`plugin:add @flowscripter/io-gateway-http`). They are
discovered for the commands that serve native tools, which hand a tool a
location it can open; no command uses one yet, so an installed gateway is
not loaded and doesn't change the commands above.

### Installed Files

Everything the CLI installs is kept under `~/.flowscripter-io-cli`:

- `plugins`: plugins added with `plugin:add`.
- `lib`: native libraries, downloaded on first use and checked against their
  published SHA-256. This holds the library behind `hash --algorithm sha256`
  and those of native plugins such as
  `@flowscripter/io-plugin-filesystem-native`.

## Usage

Once installed (see [Installation](#installation)):

```
flowscripter-io-cli plugin:add @flowscripter/io-plugin-filesystem
flowscripter-io-cli list --location.protocol=file --location.file.path=.
flowscripter-io-cli copy \
  --source.protocol=file --source.file.path=. --source.file.filename=a.txt \
  --dest.protocol=file --dest.file.path=. --dest.file.filename=b.txt
flowscripter-io-cli copy \
  --source.protocol=file --source.file.path=. --source.file.pattern='*.txt' \
  --dest.protocol=file --dest.file.path=backup
flowscripter-io-cli hash --location.protocol=file --location.file.path=. \
  --location.file.filename=a.txt --algorithm sha256
```

## Development

Install dependencies:

`bun install`

Test:

`bun test`

Format:

`bun fmt`

Format check:

`bun fmt --check`

Lint (warnings fail the check):

`bun lint --max-warnings=0 index.ts src/ tests/`

Formatting and linting use Bun's built-in `bun fmt` and `bun lint` with their default style and rules. Lint warnings fail the check, as they do in CI.

## Functional Tests

Refer to [functional_tests/README.md](functional_tests/README.md)

## Documentation

Refer to
[pluggable-io-framework](https://github.com/flowscripter/pluggable-io-framework),
[pluggable-io-framework-api](https://github.com/flowscripter/pluggable-io-framework-api)
and
[io-plugin-filesystem](https://github.com/flowscripter/io-plugin-filesystem)
for the contracts and orchestration this CLI is built on.

## Design Records

- [Architecture decision records](design/adr/) for decisions specific to this repo
- [Change specs and plans](design/changes/) from the agentic development workflow

## License

MIT © Flowscripter
