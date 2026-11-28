# Plan: Upgrade Service in flowscripter-io-cli

Refs flowscripter/flowscripter-io-cli#66. Spec: [spec.md](spec.md).

Decided on the spec PR (#67): enable config file support and the key-value service so auto-upgrade can store its answer, and leave macOS x64 out of the supported platforms.

## Work packages

### WP1: flowscripter-io-cli - enable the upgrade service

- Repo: `flowscripter/flowscripter-io-cli`
- Commit type: `feat` (minor release)
- Blocked by: none. `dynamic-cli-framework` 12.2.8 and `dynamic-cli-framework-api` 5.1.11, already locked in `bun.lock`, ship the upgrade service, `UpgradeLocationsConfig`, `SupportedOs` and `SupportedArch`.
- Changes:
  - `src/cli.ts`, `getCLIFeatureOptions()`: add `configFileSupportEnabled`, `keyValueServiceEnabled`, `fetchServiceEnabled` and `upgradeServiceEnabled` (all `true`), and an `upgradeLocationsConfig` modelled on `example-cli`'s `src/cli.ts`:
    - `supportedPlatforms`: Linux x64, Linux arm64, macOS arm64, Windows x64, Windows arm64
    - `githubRelease`: owner `flowscripter`, repo `flowscripter-io-cli`, `assetPattern` `flowscripter-io-cli_{os}_{arch}.zip` (the released assets are `flowscripter-io-cli_Linux_x64.zip`, `_Linux_arm64`, `_MacOS_aarch64`, `_Windows_x64`, `_Windows_arm64`, and the framework maps macOS arm64 to `aarch64`)
    - `linuxScript.scriptUrl`: `https://raw.githubusercontent.com/flowscripter/flowscripter-io-cli/main/script/install.sh`
    - `homebrew`: tap `flowscripter/tap`, formula `flowscripter-io-cli`
    - `winget.packageId`: `Flowscripter.flowscripter-io-cli`
    - `restartAfterAutoUpgrade` stays at its default (`false`), as the spec's non-goals say.
  - Import `SupportedArch` and `SupportedOs` from `@flowscripter/dynamic-cli-framework-api`, a direct dependency already. The existing services, `argumentPrompterServiceEnabled`, `spawnServiceEnabled` and `pluginServiceEnabled`, stay as they are. The framework registers the `upgrade` command, the background version check and the auto-upgrade startup task.
  - `README.md`: a `## Upgrading` section after `## Installation` covering `--upgrade`, `--install-method`, the one-time auto-upgrade prompt and where the answer is stored, and the `--config` option that config file support adds.
  - `.claude/CLAUDE.md`: note which framework services are enabled, and that the config and key-value services are on for the upgrade service.
- Acceptance criteria covered: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10.
- Tests to add:
  - `tests/cli.test.ts`: assert that the four new flags are `true`, and that `upgradeLocationsConfig` has exactly the five platforms, with no macOS x64 (AC 5, 6), and the GitHub release, script, Homebrew and winget values.
  - `functional_tests/features/upgrade.feature`, using the existing `the executable stdout is captured for` step:
    - `--help` exits 0 and its output contains `upgrade` (AC 1).
    - `upgrade` exits 0 with output containing either `flowscripter-io-cli upgraded` or `flowscripter-io-cli is already up to date`, the same check `example-cli` makes, because CI builds the PR version, which can be ahead of or behind the latest release (AC 2, 3).
  - AC 8: the existing `commands.feature`, `plugin.feature` and `s3.feature` scenarios run without a TTY and must pass unchanged, with no prompt text in their output.
  - AC 9: the framework's own tests cover a failed check (`#checkAndUpgrade` logs at debug level and returns). The Verify stage checks it on the released build with the network off.
  - AC 3 (by method), 4 and 7 need a real install and a TTY. The Verify stage checks them on the released build: AC 4 with `--install-method=github-release` on Linux, and AC 7 with a first interactive run, then a second run that doesn't prompt.

## Cross-repo testing

None needed. The change is in `flowscripter-io-cli` only and uses framework versions that are already released. Run the checks from `.claude/CLAUDE.md` (tsc, oxlint, oxfmt, `bun test --coverage`, typedoc, `bun build index.ts --compile`), and the behave suite against the compiled executable with a temp `HOME` so the auto-upgrade answer and config file don't touch the real `~/.flowscripter-io-cli`.

## Cascade

None. No repo depends on `flowscripter-io-cli`. The `feat` merge releases it (3.1.0 expected), and the release workflow updates the Homebrew formula and winget package as it does for every release. Verify checks AC 2 on 3.1.0 itself. The first build that can install a newer version is 3.1.0, so the actual upgrade (AC 3) can only be seen once a later release exists. Until then Verify checks it with `--install-method=github-release`, which reinstalls nothing when the CLI is up to date, and reports the full upgrade check as pending.

## Distillation

- `README.md`: the `## Upgrading` section (AC 10).
- `.claude/CLAUDE.md`: the enabled framework services.
- No ADR. This enables an existing framework feature the same way `example-cli` does.

## Risks

- `configFileSupportEnabled` adds the framework's global `--config` option and `config` command. No `flowscripter-io-cli` command or option uses that name, but the `--help` output changes, so check any functional test that matches the full help text.
- The functional `upgrade` scenario talks to GitHub and, when the PR version is behind the latest release, really installs it in the CI runner, as `example-cli`'s does. A GitHub outage fails that scenario even though the CLI handles it.
