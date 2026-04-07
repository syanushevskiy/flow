Feature: Complex Workflow Example

  As a host application developer
  I want to load the 20-node complex workflow
  So that I can verify all node types and edge types render correctly

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Load complex workflow with 20 nodes
    When I select the "Complex Workflow" example from the dropdown
    And I click the "Send" button
    Then the editor should display 20 nodes
