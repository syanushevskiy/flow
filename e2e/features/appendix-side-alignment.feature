Feature: Appendix side panel top-aligns with the node

  As a flow editor user
  I want the right (or left) appendix panel to start at the top of the node,
  not at the bottom
  So that the side panel reads as a vertical companion column, not a footer

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Complex Workflow" example from the dropdown
    And I click the "Send" button
    Then the editor should display 20 nodes

  Scenario: In vertical layout, the right-side appendix top-aligns with the node top
    When I click the "Vertical layout" button in the editor canvas
    And I click the "Appendix" button in the editor toolbar
    Then the appendix on node "validate" should top-align with its node

  Scenario: A right-side appendix has the same top y-coordinate as its node
    When I click the "Vertical layout" button in the editor canvas
    And I click the "Appendix" button in the editor toolbar
    Then the appendix on node "validate" should not start below the node
