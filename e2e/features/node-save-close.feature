Feature: Saving a node closes the Properties drawer

  Regression guard for the bottom Properties drawer: clicking Save inside
  the drawer must close it. The node path runs through React Flow's real
  selection + onSelectionChange, which the jsdom unit test cannot exercise.

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar

  Scenario: Saving a node closes the drawer
    When I click the first node
    Then the properties drawer should be open
    When I set the node Title field to "Renamed Node"
    And I save the node properties
    Then the properties drawer should be closed
