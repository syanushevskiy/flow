Feature: Reflector Example

  As a host application developer
  I want the editor to tolerate host-specific node types and malformed edges
  So that an unknown node type still renders and a dangling edge can't break the layout

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I am recording console messages

  Scenario: Unknown node types render as regular nodes
    When I select the "Reflector" example from the dropdown
    And I click the "Send" button
    Then the editor should display 2 nodes
    And the node titled "Extract Audit Logs" should be visible
    And the node titled "Extract Transfer Files" should be visible
    And every node should render with the regular node chrome

  Scenario: A dangling edge is ignored and a console warning is logged
    When I select the "Reflector" example from the dropdown
    And I click the "Send" button
    Then the editor should display 2 nodes
    And the editor should display 1 edge
    And a console warning containing "Ignoring edge" should be logged
    And a console warning containing "Stop" should be logged
