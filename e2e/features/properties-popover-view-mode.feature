Feature: Read-only properties form in view mode

  As a flow viewer
  I want to see a node's or edge's properties right next to it, without a drawer
  So that I can read them in context — and cannot change anything by accident

  # Outside edit mode, selecting a node or edge opens the same anchored
  # properties form as in edit mode, read-only: every field disabled, no Save
  # or Cancel. It can still be moved, resized, expanded and closed.

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button

  Scenario: Clicking a node opens its read-only form next to it
    When I click the node "start"
    Then the properties popover should be open
    And the properties popover should be anchored to node "start"
    And the properties popover should sit next to node "start"
    And the properties popover should be titled "Node properties"
    And the properties "Title" field should show "On Form Submit"
    And the properties "Title" field should be read-only
    And the properties popover should not offer a "Save" button
    And the properties popover should not offer a "Cancel" button

  Scenario: Clicking an edge opens its read-only form at the edge
    When I select the first edge
    Then the properties popover should be anchored to edge "e1"
    And the properties popover should sit next to edge "e1"
    And the properties popover should be titled "Edge properties"
    And the properties "Label" field should be read-only

  Scenario: Escape closes the read-only form
    When I click the node "start"
    And I press Escape
    Then the properties popover should be closed

  Scenario: The read-only form can be expanded and stays on screen
    When I click the node "start"
    And I click the "Expand panel" button in the properties popover
    Then the properties popover should be expanded
    And the properties popover should be fully inside the canvas

  Scenario: Entering edit mode lets the next opened form edit
    When I click the node "start"
    And I click the "Edit mode" button in the editor toolbar
    And I click the node "start"
    Then the properties popover should be titled "Edit node"
    And the properties "Title" field should be editable
