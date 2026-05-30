Feature: Nodes mount once at their final geometry (no layout thrash)

  As the editor
  I want every node to mount a single time, already at its ELK position
  So that loading a flow never flashes nodes at the origin and then
  re-renders them at the laid-out position (a wasted commit + visible jump)

  # A MutationObserver records every distinct `transform` each node element
  # commits during a load. Pre-fix, every node committed two (origin → ELK);
  # the render gate (withhold nodes until layout settles) makes it exactly
  # one. See packages/editor/src/stores/render-gate.store.ts.

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: A fresh load commits one geometry per node
    When I start recording node geometry changes
    And I select the "Complex Workflow" example from the dropdown
    And I click the "Send" button
    Then the editor should display 20 nodes
    And every node should have committed exactly one geometry

  Scenario: Switching to another flow commits one geometry per node
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    When I start recording node geometry changes
    And I select the "Org Chart" example from the dropdown
    And I click the "Send" button
    Then the editor should display 5 nodes
    And every node should have committed exactly one geometry
