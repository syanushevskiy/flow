Feature: Edit mode data preservation

  As a flow editor user
  I want cancel to revert my edits and save to persist them
  So that I can experiment without risk and deliberately commit changes

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Cancelling an edit restores the original node count
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    When I click the "Edit mode" button in the editor toolbar
    And I click the close button on the first node
    Then the editor should display 2 nodes
    When I click the "Cancel" button in the editor toolbar
    Then the editor should not be in edit mode
    And the editor should display 3 nodes

  Scenario: Saving an edit keeps the changes and emits FLOW_DATA_SAVED
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    When I click the "Edit mode" button in the editor toolbar
    And I click the close button on the first node
    Then the editor should display 2 nodes
    When I click the "Save" button in the editor toolbar
    Then the editor should not be in edit mode
    And the editor should display 2 nodes
    And the host should receive a "FLOW_DATA_SAVED" event

  Scenario: Adding a node in edit mode and cancelling reverts the addition
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    When I click the "Edit mode" button in the editor toolbar
    And I click the "Add node" button in the editor toolbar
    Then the editor should display 4 nodes
    When I click the "Cancel" button in the editor toolbar
    Then the editor should display 3 nodes
