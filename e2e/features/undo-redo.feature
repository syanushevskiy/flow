Feature: Cancel edit mode restores the original flow

  As a flow editor user
  I want Cancel to undo all edits made within the current edit session
  So that I can leave edit mode without losing the original state

  # NOTE: The dedicated Undo / Redo toolbar buttons were removed in favour
  # of the Discard Changes button (full-flow revert) and the edit-mode
  # Cancel button (session-scoped revert). This file now covers the latter;
  # discard-changes.feature covers the former.

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Cancelling edit mode restores the original node count
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar
    And I click the close button on the first node
    Then the editor should display 2 nodes
    When I click the "Cancel" button in the editor toolbar
    Then the editor should display 3 nodes
