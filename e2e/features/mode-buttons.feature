Feature: Node action buttons per flow mode

  As a flow consumer
  I want each node to display the correct action buttons for the current flow mode
  So that read, edit, and submit operations are discoverable at a glance

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Read mode shows the Display button on every node
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    And every node should show a "Display" button
    And no node should show a "Settings" button
    And no node should show a "Link stage" button
    And no node should show a "Submit" button
    And no node should show a "Monitor" button

  Scenario: Edit mode swaps Display for Settings and Link stage on every node
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar
    Then the editor should be in edit mode
    And every node should show a "Settings" button
    And every node should show a "Link stage" button
    And no node should show a "Display" button
    And no node should show a "Submit" button
    And no node should show a "Monitor" button

  Scenario: Exiting edit mode restores the read-mode Display button
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar
    And I click the "Cancel" button in the editor toolbar
    Then the editor should not be in edit mode
    And every node should show a "Display" button
    And no node should show a "Settings" button
    And no node should show a "Link stage" button

  Scenario: Submit mode shows Submit and Monitor buttons on every node
    When I select the "Submit Workflow" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    And every node should show a "Submit" button
    And every node should show a "Monitor" button
    And no node should show a "Display" button
    And no node should show a "Settings" button
    And no node should show a "Link stage" button

  Scenario: Switching from a read flow to a submit flow updates the rendered buttons
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then every node should show a "Display" button
    When I select the "Submit Workflow" example from the dropdown
    And I click the "Send" button
    Then every node should show a "Submit" button
    And every node should show a "Monitor" button
    And no node should show a "Display" button

  Scenario: Switching from a submit flow back to a read flow updates the rendered buttons
    When I select the "Submit Workflow" example from the dropdown
    And I click the "Send" button
    Then every node should show a "Submit" button
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then every node should show a "Display" button
    And no node should show a "Submit" button
    And no node should show a "Monitor" button
