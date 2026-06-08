Feature: Edge label viewing and editing

  As a flow editor user
  I want to read and rename the label on a connection between nodes
  So that I can describe what each transition means without leaving the canvas

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar

  Scenario: Selecting an edge shows its Label field in the properties panel
    When I select the first edge
    Then I should see an editable edge "Label" field

  Scenario: Editing the label and saving shows it on the canvas
    When I select the first edge
    And I set the edge Label field to "Needs Review"
    And I save the edge properties
    Then the canvas should show an edge label "Needs Review"

  Scenario: A saved edge label is sent back to the host
    When I select the first edge
    And I set the edge Label field to "Approved By Risk"
    And I save the edge properties
    Then the host should receive a "EDGE_UPDATED" event
    And the canvas should show an edge label "Approved By Risk"

  Scenario: An edge label survives a layout-direction toggle
    When I select the first edge
    And I set the edge Label field to "Cross-Region"
    And I save the edge properties
    And I click the "Vertical layout" button in the editor canvas
    Then the canvas should show an edge label "Cross-Region"

  Scenario: Selecting a node after an edge swaps the panel
    When I select the first edge
    Then I should see an editable edge "Label" field
    When I close the properties panel
    And I click the first node
    Then the edge "Label" field should not be visible
