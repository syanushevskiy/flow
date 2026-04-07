Feature: Node Interactions

  As a flow editor user
  I want to interact with individual nodes
  So that I can edit their properties

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And the editor should display 3 nodes

  Scenario: Double-click title to edit shows input
    When I click the "Edit mode" button in the editor toolbar
    And I double-click the title of the first node
    Then I should see an editable title input

  Scenario: Add node then cancel reverts to original count
    When I click the "Edit mode" button in the editor toolbar
    And I click the "Add node" button in the editor toolbar
    And the editor should display 4 nodes
    When I click the "Cancel" button in the editor toolbar
    Then the editor should display 3 nodes
