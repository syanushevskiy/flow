Feature: Moving, resizing and saving the anchored properties form

  As a flow editor user
  I want to drag the properties form out of the way, make it bigger, and have
  Save tell the host exactly what I changed
  So that the form never hides what I am editing and the host can act on the edit

  # The form is dragged by its header and resized by its bottom-right grip or
  # the expand toggle. A moved form still travels with its node when the canvas
  # pans. Save emits NODE_UPDATED / EDGE_UPDATED whose `changes` list every
  # changed field with its previous and new value.

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar

  # ── Moving ────────────────────────────────────────────────────────────

  Scenario: Dragging the header moves the form, not the node
    When I click the node "start"
    And I remember where the properties popover and node "start" are
    And I drag the properties popover by its header by 160 by 40 pixels
    Then the properties popover should have moved by 160 by 40 pixels
    And node "start" should not have moved on screen

  Scenario: A moved form still travels with its node when the canvas pans
    When I click the node "start"
    And I drag the properties popover by its header by 160 by 40 pixels
    And I remember where the properties popover and node "start" are
    And I drag the empty canvas by 120 by 60 pixels
    Then node "start" should have moved on screen
    And the properties popover should have kept its place relative to node "start"

  Scenario: Double-clicking the header puts the form back next to its node
    When I click the node "start"
    And I drag the properties popover by its header by 160 by 40 pixels
    And I double-click the properties popover header
    Then the properties popover should sit next to node "start"

  # ── Resizing ──────────────────────────────────────────────────────────

  Scenario: Dragging the corner grip makes the form bigger
    When I click the node "start"
    And I drag the properties popover resize grip by 120 by 80 pixels
    Then the properties popover should have grown by 120 by 80 pixels

  Scenario: Expanding a form opened above its node keeps its header on screen
    When I drag the empty canvas until node "start" is near the bottom edge
    And I click the node "start"
    Then the properties popover should open above node "start"
    When I click the "Expand panel" button in the properties popover
    Then the properties popover should be expanded
    And the properties popover should be fully inside the canvas

  Scenario: Dragging the form past the top of the canvas stops at the edge
    When I click the node "start"
    And I drag the properties popover by its header past the top of the canvas
    Then the properties popover should be fully inside the canvas

  Scenario: The expand button enlarges the form and collapse restores it
    When I click the node "start"
    And I remember where the properties popover and node "start" are
    And I click the "Expand panel" button in the properties popover
    Then the properties popover should be expanded
    And the properties popover should be wider than it was
    When I click the "Collapse panel" button in the properties popover
    Then the properties popover should not be expanded
    And the properties popover should keep its on-screen width

  # ── What Save reports ─────────────────────────────────────────────────

  Scenario: Saving a node reports exactly what changed
    When I click the node "start"
    And I type "Identity Intake" into the properties "Title" field
    And I save the properties form
    Then the last host event should be "NODE_UPDATED" for "start"
    And it should report "Title" changed from "On Form Submit" to "Identity Intake"
    And it should report 1 change

  Scenario: Saving an edge reports its new label
    When I select the first edge
    And I type "Identity Check" into the properties "Label" field
    And I save the properties form
    Then the last host event should be "EDGE_UPDATED" for "e1"
    And it should report "Label" set to "Identity Check"
    And it should report 1 change

  Scenario: Saving without editing reports no changes
    When I click the node "start"
    And I save the properties form
    Then the last host event should be "NODE_UPDATED" for "start"
    And it should report 0 changes
