Feature: FlowData kinds

  As a host application
  I want to send either a hierarchy or a layout FlowData payload
  So that I can either let the editor derive positions from explicit edges
  or restore an exact previously-saved layout

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Hierarchy kind lays out nodes from explicit parent-child edges
    When I select the "Org Chart" example from the dropdown
    And I click the "Send" button
    Then the editor should display 5 nodes
    And the editor should display 4 edges

  Scenario: Hierarchy kind with a single node and no edges renders no edges
    When I select the "Minimal Single Node" example from the dropdown
    And I click the "Send" button
    Then the editor should display 1 node
    And the editor should display 0 edges

  Scenario: Hierarchy kind with explicit edges uses the provided edges
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    And the editor should display 2 edges

  Scenario: Layout kind renders positioned nodes with explicit edges
    When I select the "Full Restore" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    And the editor should display 2 edges

  Scenario: Layout kind applies a custom saved viewport transform
    When I select the "Full Restore" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    And the editor viewport transform should not be the identity transform

  Scenario: Switching from hierarchy to layout replaces the flow contents
    When I select the "Org Chart" example from the dropdown
    And I click the "Send" button
    Then the editor should display 5 nodes
    When I select the "Full Restore" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    And the editor should display 2 edges

  Scenario: Switching from layout to hierarchy replaces the flow contents
    When I select the "Full Restore" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    When I select the "Org Chart" example from the dropdown
    And I click the "Send" button
    Then the editor should display 5 nodes
    And the editor should display 4 edges
