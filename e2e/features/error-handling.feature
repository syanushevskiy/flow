Feature: Error Handling and Edge Cases

  As a flow editor user
  I want the editor to handle edge cases gracefully
  So that I can work with unusual flow configurations

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Single node workflow renders without edges
    When I select the "Minimal Single Node" example from the dropdown
    And I click the "Send" button
    Then the editor should display 1 node
    And the editor should display 0 edges

  Scenario: Node deletion in edit mode decreases count
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And the editor should display 3 nodes
    When I click the "Edit mode" button in the editor toolbar
    And I click the close button on the first node
    Then the editor should display 2 nodes

  Scenario: Cancel after delete reverts to original count
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And the editor should display 3 nodes
    When I click the "Edit mode" button in the editor toolbar
    And I click the close button on the first node
    And the editor should display 2 nodes
    When I click the "Cancel" button in the editor toolbar
    Then the editor should display 3 nodes
