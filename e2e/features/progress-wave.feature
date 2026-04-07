Feature: Progress Wave Animation

  As a flow editor user
  I want to see a progress wave traveling from start through completed nodes to the running node
  So that I can visually track which nodes have completed and which is currently executing

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Load progress wave workflow with correct node count
    When I select the "Progress Wave" example from the dropdown
    And I click the "Send" button
    Then the editor should display 7 nodes

  Scenario: Completed nodes display a status tag
    When I select the "Progress Wave" example from the dropdown
    And I click the "Send" button
    Then I should see 3 nodes with "Completed" text in the editor
    And I should see 1 node with "Attempted" text in the editor

  Scenario: Status rings are rendered around completed and running nodes
    When I select the "Progress Wave" example from the dropdown
    And I click the "Send" button
    Then I should see at least 4 status rings in the editor

  Scenario: Progress wave dot travels from start to running node
    When I select the "Progress Wave" example from the dropdown
    And I click the "Send" button
    Then I should see a progress wave with 4 animated segments in the editor
