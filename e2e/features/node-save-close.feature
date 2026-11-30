Feature: Saving a node closes its properties form

  Regression guard for the edit-mode properties form (the popover anchored
  next to the node): clicking Save inside it must close it. The node path
  runs through React Flow's real selection + onSelectionChange, which the
  jsdom unit test cannot exercise.

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar

  Scenario: Saving a node closes the properties form
    When I click the first node
    Then the properties popover should be open
    When I set the node Title field to "Renamed Node"
    And I save the node properties
    Then the properties popover should be closed
