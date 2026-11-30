Feature: Edge properties form at a labelled edge with a branching condition

  As a flow editor user
  I want the edge form to open at the label I clicked and show the edge's condition
  So that I can rename a branch while seeing the rule it encodes

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Complex Workflow" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar

  Scenario: The form opens at the clicked edge label and shows the condition
    When I click the edge label "Authorized"
    Then the properties popover should be open
    And the properties popover should sit next to the edge label "Authorized"
    And the properties "Label" field should show "Authorized"
    And the condition should read as CEL 'status == "approved" && role == "admin"'
