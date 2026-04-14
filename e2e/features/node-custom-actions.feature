Feature: Custom node actions

  As a host application
  I want to attach custom actions to flow nodes
  So that users see domain-specific buttons instead of the default mode buttons

  Background:
    Given the playground is open
    And the editor iframe is ready
    When I select the "Custom Actions" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes

  # ── Rendering ──────────────────────────────────────────────────────────────

  Scenario: Custom actions replace default mode buttons
    Then no node should show a "Display" button
    And no node should show a "Settings" button
    And no node should show a "Link stage" button
    And no node should show a "Submit" button
    And no node should show a "Monitor" button

  Scenario: Single action renders one left-aligned button
    Then node 1 should show an "Export" button
    And node 1 should not show an "Actions" button

  Scenario: Two actions render left and right buttons
    Then node 2 should show a "Run" button
    And node 2 should show a "Configure" button
    And node 2 should not show an "Actions" button

  Scenario: Three or more actions render left button and Actions dropdown
    Then node 3 should show an "Approve" button
    And node 3 should show an "Actions" button
    And node 3 should not show a "Reject" button
    And node 3 should not show an "Escalate" button
    And node 3 should not show a "Download" button

  Scenario: Actions dropdown reveals overflow items on click
    When I click the "Actions" button on node 3
    Then the actions dropdown should be visible
    And the actions dropdown should contain "Reject"
    And the actions dropdown should contain "Escalate"
    And the actions dropdown should contain "Download"

  Scenario: Actions dropdown closes after clicking an item
    When I click the "Actions" button on node 3
    And I click "Reject" in the actions dropdown
    Then the actions dropdown should not be visible

  # ── Events ─────────────────────────────────────────────────────────────────

  Scenario: Clicking a custom action emits NODE_ACTION_CLICK
    When I click the "Export" button on node 1
    Then the host should receive a "NODE_ACTION_CLICK" event
    And the last event payload should include actionId "export"

  Scenario: Clicking a second action emits the correct actionId
    When I click the "Configure" button on node 2
    Then the host should receive a "NODE_ACTION_CLICK" event
    And the last event payload should include actionId "configure"

  Scenario: Clicking the Approve button on the overflow node emits NODE_ACTION_CLICK
    When I click the "Approve" button on node 3
    Then the host should receive a "NODE_ACTION_CLICK" event
    And the last event payload should include actionId "approve"

  Scenario: Clicking Reject in the overflow dropdown emits NODE_ACTION_CLICK
    When I click the "Actions" button on node 3
    And I click "Reject" in the actions dropdown
    Then the host should receive a "NODE_ACTION_CLICK" event
    And the last event payload should include actionId "reject"

  Scenario: Clicking Escalate in the overflow dropdown emits NODE_ACTION_CLICK
    When I click the "Actions" button on node 3
    And I click "Escalate" in the actions dropdown
    Then the host should receive a "NODE_ACTION_CLICK" event
    And the last event payload should include actionId "escalate"

  Scenario: Clicking Download in the overflow dropdown emits NODE_ACTION_CLICK
    When I click the "Actions" button on node 3
    And I click "Download" in the actions dropdown
    Then the host should receive a "NODE_ACTION_CLICK" event
    And the last event payload should include actionId "download"
