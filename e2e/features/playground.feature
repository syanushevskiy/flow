Feature: Flow Data Playground

  As a host application developer
  I want to send different FlowData examples to the editor
  So that I can verify the editor renders them correctly

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Send Org Chart example
    When I select the "Org Chart" example from the dropdown
    And I click the "Send" button
    Then the editor should display 5 nodes

  Scenario: Send Workflow with Edges example
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes

  Scenario: Send Full Restore example
    When I select the "Full Restore" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes

  Scenario: Send Minimal Single Node example
    When I select the "Minimal Single Node" example from the dropdown
    And I click the "Send" button
    Then the editor should display 1 node

  Scenario: Send Running Workflow example
    When I select the "Running Workflow" example from the dropdown
    And I click the "Send" button
    Then the editor should display 4 nodes

  Scenario: Send Progress Wave example
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the editor should display 9 nodes

  Scenario: Send Custom Actions example
    When I select the "Custom Actions" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
