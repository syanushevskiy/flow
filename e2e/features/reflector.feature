Feature: Reflector Example

  As a host application developer
  I want the editor to tolerate host-specific node types and malformed edges
  So that an unknown node type still renders and a dangling edge can't break the layout

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I am recording console messages

  # The Reflector example: two nodes with host-specific types
  # ("jdbc-data-pump", "sftp-file-download"), two with an empty type, three
  # edges chaining them, and one edge to a node "Stop" that does not exist.

  Scenario: Unknown and empty node types render as regular nodes
    When I select the "Reflector" example from the dropdown
    And I click the "Send" button
    Then the editor should display 4 nodes
    And the node titled "Extract Audit Logs" should be visible
    And the node titled "Extract Transfer Files" should be visible
    And the node titled "Empty Type A" should be visible
    And the node titled "Empty Type B" should be visible
    And every node should render with the regular node chrome
    And a console warning containing "reset to" should be logged

  Scenario: A dangling edge is ignored and a console warning is logged
    When I select the "Reflector" example from the dropdown
    And I click the "Send" button
    Then the editor should display 4 nodes
    And the editor should display 3 edges
    And a console warning containing "Ignoring edge" should be logged
    And a console warning containing "Stop" should be logged
