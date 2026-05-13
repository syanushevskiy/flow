Feature: Layout direction toggle re-flows nodes and re-anchors handles

  As a flow editor user
  I want toggling Horizontal/Vertical to actually re-route the edges
  So that the diagram remains readable after a direction change

  # These scenarios verify behavior that jsdom unit tests cannot catch:
  # React Flow's handle measurement, viewport transform, and DOM-level
  # handle classes only resolve in a real browser.

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes

  Scenario: Horizontal layout renders left and right node handles
    Then the editor should render left and right node handles
    And the editor should not render top and bottom node handles

  Scenario: Toggling Vertical re-anchors handles to Top/Bottom
    When I click the "Vertical layout" button in the editor canvas
    Then the editor should render top and bottom node handles
    And the editor should not render left and right node handles

  Scenario: Toggling back to Horizontal restores Left/Right handles
    When I click the "Vertical layout" button in the editor canvas
    Then the editor should render top and bottom node handles
    When I click the "Horizontal layout" button in the editor canvas
    Then the editor should render left and right node handles
    And the editor should not render top and bottom node handles

  Scenario: Direction toggle re-centers the viewport
    When I capture the current viewport transform as "before"
    And I click the "Vertical layout" button in the editor canvas
    Then the viewport transform should differ from "before"

  Scenario: Increasing node spacing repositions at least one node
    When I capture the position of the first node as "before"
    And I set the layout node spacing slider to its maximum
    Then the position of the first node should differ from "before"
