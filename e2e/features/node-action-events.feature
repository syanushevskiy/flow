Feature: Node action button events

  As a host application
  I want every node action button to emit a corresponding event to the host
  So that I can react to user intent from the parent frame

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Clicking Display in read mode emits NODE_DISPLAY_CLICK
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    When I click the "Display" button on the first node
    Then the host should receive a "NODE_DISPLAY_CLICK" event

  Scenario: Clicking Settings in edit mode emits NODE_SETTINGS_CLICK
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar
    And I click the "Settings" button on the first node
    Then the host should receive a "NODE_SETTINGS_CLICK" event

  Scenario: Clicking Link stage in edit mode emits NODE_LINK_STAGE_CLICK
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar
    And I click the "Link stage" button on the first node
    Then the host should receive a "NODE_LINK_STAGE_CLICK" event

  Scenario: Clicking Submit in submit mode emits NODE_SUBMIT_CLICK
    When I select the "Submit Workflow" example from the dropdown
    And I click the "Send" button
    And I click the "Submit" button on the first node
    Then the host should receive a "NODE_SUBMIT_CLICK" event

  Scenario: Clicking Monitor in submit mode emits NODE_MONITOR_CLICK
    When I select the "Submit Workflow" example from the dropdown
    And I click the "Send" button
    And I click the "Monitor" button on the first node
    Then the host should receive a "NODE_MONITOR_CLICK" event
