Feature: Node status rings and badges

  As a flow editor user
  I want each status node type to render its own ring and status badge
  So that completed, running and failed stages are distinguishable at a glance

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Complex workflow renders running and failed status tags
    When I select the "Complex Workflow" example from the dropdown
    And I click the "Send" button
    Then I should see at least 1 node with "Attempted" text in the editor
    And I should see at least 1 node with "Failed" text in the editor

  Scenario: Progress wave renders completed status tags
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then I should see at least 1 node with "Completed" text in the editor

  Scenario: A flow without status nodes renders no status tags
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then I should see 0 nodes with "Completed" text in the editor
    And I should see 0 nodes with "Attempted" text in the editor
    And I should see 0 nodes with "Failed" text in the editor

  Scenario: A flow without status nodes has no status rings
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    And the editor should have 0 status rings

  Scenario: Progress wave renders one ring per status node
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then I should see at least 4 status rings in the editor
