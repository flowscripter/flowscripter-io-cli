Feature: Plugin management

  Note: before_all installs @flowscripter/io-plugin-filesystem via
  plugin:add before any scenario runs (requires network access to the
  real npm registry). These scenarios just verify that succeeded.

  Scenario: Installed plugin is listed
    When the executable stdout is captured for "plugin:list"
    Then the captured process should complete with exit code 0
    And the stdout should contain "io-plugin-filesystem"

  Scenario: Installed plugins have their own copy of the IO API package
    Then the plugin store should contain "@flowscripter/pluggable-io-framework-api"

  Scenario: An installed gateway plugin does not affect provider discovery
    Given a temporary working directory
    And a file "a.txt" containing "hello" in the working directory
    When the executable stdout is captured for "plugin:add @flowscripter/io-gateway-http"
    Then the captured process should complete with exit code 0
    And the plugin store should contain "@flowscripter/io-gateway-http"
    When the executable stdout is captured for "list --location.protocol=file --location.file.path={workdir}"
    Then the captured process should complete with exit code 0
    And the stdout should contain "a.txt"
