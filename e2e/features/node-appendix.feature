Feature: Node appendix toggle

  As a flow editor user
  I want a toolbar toggle that shows extra information attached to every node
  So that I can briefly glance at metadata without opening the sidebar

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes

  Scenario: Appendix starts hidden
    Then no node appendix should be visible

  Scenario: Toggling Appendix on shows an appendix per node
    When I click the "Appendix" button in the editor toolbar
    Then there should be at least 3 node appendices

  Scenario: Toggling Appendix off hides them again
    When I click the "Appendix" button in the editor toolbar
    Then there should be at least 3 node appendices
    When I click the "Appendix" button in the editor toolbar
    Then no node appendix should be visible

  Scenario: Horizontal layout puts appendices at the bottom of each node
    When I click the "Appendix" button in the editor toolbar
    Then node appendices should be positioned at the bottom

  Scenario: Switching to Vertical layout moves appendices to the right
    When I click the "Appendix" button in the editor toolbar
    And I click the "Vertical layout" button in the editor canvas
    Then node appendices should be positioned at the right
