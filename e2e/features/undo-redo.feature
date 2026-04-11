Feature: Undo and redo history state

  As a flow editor user
  I want the undo and redo buttons to reflect the history stack
  So that I can see when history is available without guessing

  # NOTE: The history store currently tracks entries but does not yet
  # apply inverse operations on undo/redo — the Undo/Redo buttons are
  # driven by stack length only. These scenarios assert on that
  # observable behaviour. When real restore semantics land, additional
  # scenarios covering node-count restoration should be added here.

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Undo and redo buttons are disabled on a freshly loaded flow
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    And the "Undo" toolbar button should be disabled
    And the "Redo" toolbar button should be disabled

  Scenario: Deleting a node enables the Undo button
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar
    Then the "Undo" toolbar button should be disabled
    When I click the close button on the first node
    Then the editor should display 2 nodes
    And the "Undo" toolbar button should be enabled
    And the "Redo" toolbar button should be disabled

  Scenario: Cancelling edit mode restores the original node count
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar
    And I click the close button on the first node
    Then the editor should display 2 nodes
    When I click the "Cancel" button in the editor toolbar
    Then the editor should display 3 nodes
