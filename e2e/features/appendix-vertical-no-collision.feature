Feature: Vertical layout reserves horizontal space for the right-side appendix

  As a flow editor user
  I want the appendix in vertical layout to never overlap an adjacent node
  So that the side panel stays readable next to neighbours, not on top of them

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Complex Workflow" example from the dropdown
    And I click the "Send" button
    Then the editor should display 20 nodes

  Scenario: Right-side appendix on "validate" does not overlap any other node
    When I click the "Vertical layout" button in the editor canvas
    And I click the "Appendix" button in the editor toolbar
    Then the appendix on node "validate" should not overlap any other node

  Scenario: Appendix on the ring-bearing "inventory" node clears its outer ring
    When I click the "Vertical layout" button in the editor canvas
    And I click the "Appendix" button in the editor toolbar
    Then the appendix on node "inventory" should not overlap its outer ring
