Feature: FlowData kinds

  As a host application
  I want to send a FlowData payload of nodes and the edges between them
  So that the editor lays the flow out for me and shows exactly those nodes and edges

  # FlowData has a single shape: a flat list of `nodes` plus the `edges`
  # between them. Hosts never send positions or a viewport — the editor lays
  # every flow out (ELK) when it loads and fits it into view. The former
  # "layout" kind, which restored saved positions, no longer exists.

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Nodes are laid out from the edges between them
    When I select the "Org Chart" example from the dropdown
    And I click the "Send" button
    Then the editor should display 5 nodes
    And the editor should display 4 edges

  Scenario: A single node with no edges renders no edges
    When I select the "Minimal Single Node" example from the dropdown
    And I click the "Send" button
    Then the editor should display 1 node
    And the editor should display 0 edges

  Scenario: The edges shown are exactly the edges sent
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    And the editor should display 2 edges

  Scenario: The laid-out flow is fitted into view
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    And the editor viewport transform should not be the identity transform

  Scenario: Sending another flow replaces the flow contents
    When I select the "Org Chart" example from the dropdown
    And I click the "Send" button
    Then the editor should display 5 nodes
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    And the editor should display 2 edges

  Scenario: Sending a larger flow after a smaller one replaces the flow contents
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    When I select the "Org Chart" example from the dropdown
    And I click the "Send" button
    Then the editor should display 5 nodes
    And the editor should display 4 edges
