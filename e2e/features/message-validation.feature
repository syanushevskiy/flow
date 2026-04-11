Feature: Host message validation and stability

  As the editor iframe
  I want to reject malformed or foreign messages without crashing
  So that the host cannot corrupt editor state with invalid payloads

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Editor ignores an unknown message type
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    When the host posts an unknown message type to the editor
    Then the editor should display 3 nodes
    And the editor should not be in edit mode

  Scenario: Editor ignores a structurally invalid FLOW_DATA payload
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    When the host posts a malformed FLOW_DATA message to the editor
    Then the editor should display 3 nodes

  Scenario: Switching between examples fully replaces the flow contents
    When I select the "Org Chart" example from the dropdown
    And I click the "Send" button
    Then the editor should display 5 nodes
    When I select the "Minimal Single Node" example from the dropdown
    And I click the "Send" button
    Then the editor should display 1 node
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    And the editor should display 2 edges
