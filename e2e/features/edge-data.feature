Feature: Edge labels are always visible, selectable, and show their condition

  As a flow editor user
  I want edge labels shown and clickable, with the edge's condition shown as CEL
  So that I can read a connection's branching rule directly in the panel

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Complex Workflow" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar

  Scenario: Edge labels render on the canvas
    Then the canvas should show an edge label "Authorized"

  Scenario: Clicking an edge label selects the edge and shows its condition as CEL
    When I click the edge label "Authorized"
    Then I should see an editable edge "Label" field
    And the condition should read as CEL 'status == "approved" && role == "admin"'

  Scenario: Saving an edge preserves its condition and notifies the host
    When I click the edge label "Authorized"
    And I save the edge properties
    Then the host should receive a "EDGE_UPDATED" event
    And the canvas should show an edge label "Authorized"

  Scenario: Re-selecting the same node reopens its properties form after closing it
    When I click the first node
    Then the properties popover should be open
    When I close the properties panel
    And I click the first node
    Then the properties popover should be open
