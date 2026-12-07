Feature: Ring-type picker (global override)

  As a flow editor user
  I want a global ring-type picker in the View options menu
  So that I can switch every ring-bearing node between outer and inset
  style live without reloading the flow

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Picker defaults reflect the loaded config (Complex Workflow → inset baseline)
    When I select the "Complex Workflow" example from the dropdown
    And I click the "Send" button
    Then the ring-type picker shows "inset"

  Scenario: Flipping the picker to outer expands the ring outside the body
    When I select the "Complex Workflow" example from the dropdown
    And I click the "Send" button
    And I choose "outer" in the ring-type picker
    Then the status rings should stand clear of their nodes
    When I choose "inset" in the ring-type picker
    Then the status rings should lie on the edges of their nodes
