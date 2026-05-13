Feature: Discard changes and return to the originally loaded flow

  As a flow editor user
  I want to discard all of my changes and return to the originally loaded state
  So that I can recover from a series of edits without using Undo step by step

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Discard button is visible in display mode
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    And the "Discard changes" toolbar button should be visible

  Scenario: Discard button is disabled when state matches the originally loaded flow
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the "Discard changes" toolbar button should be disabled

  Scenario: Deleting a node in edit mode enables the Discard button
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar
    And I click the close button on the first node
    Then the editor should display 2 nodes
    And the "Discard changes" toolbar button should be enabled

  Scenario: Discard confirmation dialog explains the destructive action
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar
    And I click the close button on the first node
    And I click the "Discard changes" button in the editor toolbar
    Then the editor should display the discard confirmation dialog

  Scenario: Keep editing keeps current changes intact
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar
    And I click the close button on the first node
    Then the editor should display 2 nodes
    When I click the "Discard changes" button in the editor toolbar
    And I confirm the discard with "Keep editing"
    Then the editor should display 2 nodes

  Scenario: Escape closes the discard dialog without changing state
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar
    And I click the close button on the first node
    Then the editor should display 2 nodes
    When I click the "Discard changes" button in the editor toolbar
    Then the editor should display the discard confirmation dialog
    When I press Escape
    Then the editor should display 2 nodes
    And the "Discard changes" toolbar button should be enabled

  Scenario: Edit-mode warning appears in the discard dialog when isEditMode
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar
    And I click the close button on the first node
    And I click the "Discard changes" button in the editor toolbar
    Then the editor should warn about unsaved edit-mode work

  Scenario: Discard restores the initial layout direction after a toggle
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the "Horizontal" layout button should be active
    When I click the "Vertical layout" button in the editor canvas
    Then the "Vertical" layout button should be active
    When I click the "Edit mode" button in the editor toolbar
    And I click the close button on the first node
    Then the editor should display 2 nodes
    When I click the "Discard changes" button in the editor toolbar
    And I confirm the discard with "Discard changes"
    Then the editor should display 3 nodes
    And the "Horizontal" layout button should be active

  Scenario: Discard restores the originally loaded flow in edit mode
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar
    And I click the close button on the first node
    Then the editor should display 2 nodes
    When I click the "Discard changes" button in the editor toolbar
    And I confirm the discard with "Discard changes"
    Then the editor should display 3 nodes
    And the "Discard changes" toolbar button should be disabled
