Feature: Upgrade

  Scenario: Help lists the upgrade command
    When the executable stdout is captured for "--help"
    Then the captured process should complete with exit code 0
    And the stdout should contain "upgrade"

  Scenario: Running upgrade either upgrades or reports already up to date
    When the executable stdout is captured for "upgrade"
    Then the captured process should complete with exit code 0
    And the stdout should contain either "flowscripter-io-cli upgraded" or "flowscripter-io-cli is already up to date"
