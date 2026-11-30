# Browser scenarios

- Use the owned preview fixture for scenarios. Page objects own locators and
  navigation. Scenario steps own assertions.
- Browser scenarios use a dedicated built loopback preview. Test inputs and
  documentation captures are synthetic. Keep guide capture opt-in and attach
  screenshots only after verifying the preceding step.
- Run the browser, browser-quality and guide generation commands in
  [verification](../../README.md#verify-the-workspace) after changing this scope.
