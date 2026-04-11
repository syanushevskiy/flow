Feature: Inline node title and subtitle editing

  As a flow editor user
  I want to rename a node's title and subtitle inline
  So that I can relabel stages without leaving the canvas

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar

  Scenario: Pressing Enter commits a new title
    When I double-click the title of the first node
    Then I should see an editable title input
    When I type "Renamed Stage" into the title input and press Enter
    Then the editable title input should disappear
    And the first node should display the title "Renamed Stage"

  Scenario: Pressing Escape cancels a title edit
    When I remember the title of the first node
    And I double-click the title of the first node
    And I type "Should Not Stick" into the title input and press Escape
    Then the editable title input should disappear
    And the first node should display the remembered title

  Scenario: Blurring the title input commits the typed value
    When I double-click the title of the first node
    And I type "Committed On Blur" into the title input and blur it
    Then the editable title input should disappear
    And the first node should display the title "Committed On Blur"

  Scenario: Title editing is unavailable outside edit mode
    When I click the "Cancel" button in the editor toolbar
    And I double-click the title of the first node
    Then the editable title input should not be visible
