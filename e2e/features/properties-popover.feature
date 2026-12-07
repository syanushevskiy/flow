Feature: Edit-mode properties form anchored next to the edited element

  As a flow editor user
  I want the properties form to open right next to the node or edge I am editing
  So that I can supply values without a drawer covering the canvas I am working on

  # In edit mode, selecting a node or an edge opens the properties form as a
  # popover anchored to that element (the same overlay layer as the on-node
  # context preview): below a node — or above it near the bottom of the
  # canvas — and at an edge's label point. Save writes the values and closes;
  # Cancel, × and Escape close without saving. View mode shows the same form,
  # read-only.

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar

  # ── Opening next to a node ────────────────────────────────────────────

  Scenario: Selecting a node opens the properties form right next to it
    When I click the node "start"
    Then the properties popover should be open
    And the properties popover should be anchored to node "start"
    And the properties popover should sit next to node "start"

  Scenario: In edit mode the form's fields are editable and it can be saved
    When I click the node "start"
    Then the properties popover should be open
    And the properties "Title" field should be editable
    And the properties popover should offer a "Save" button

  Scenario: The form shows the node's current values under a labelled heading
    When I click the node "start"
    Then the properties popover should be titled "Edit node"
    And the properties popover should name "On Form Submit"
    And the properties "Title" field should show "On Form Submit"

  # ── Saving ────────────────────────────────────────────────────────────

  Scenario: Saving writes the new title to the node and closes the form
    When I click the node "start"
    And I type "Identity Intake" into the properties "Title" field
    And I save the properties form
    Then the properties popover should be closed
    And the node "start" should display the title "Identity Intake"

  Scenario: Saving notifies the host with the updated node
    When I click the node "start"
    And I type "Notify Host" into the properties "Title" field
    And I save the properties form
    Then the host should receive a "NODE_UPDATED" event

  Scenario: Pressing Enter in a field saves the form
    When I click the node "start"
    And I type "Saved With Enter" into the properties "Title" field
    And I press "Enter" in the properties "Title" field
    Then the properties popover should be closed
    And the node "start" should display the title "Saved With Enter"

  # ── Closing without saving ────────────────────────────────────────────

  Scenario: Cancel discards the typed changes
    When I click the node "start"
    And I type "Never Saved" into the properties "Title" field
    And I cancel the properties form
    Then the properties popover should be closed
    And the node "start" should display the title "On Form Submit"

  Scenario: The close button discards the typed changes
    When I click the node "start"
    And I type "Never Saved" into the properties "Title" field
    And I close the properties form with its close button
    Then the properties popover should be closed
    And the node "start" should display the title "On Form Submit"

  Scenario: Escape discards the typed changes
    When I click the node "start"
    And I type "Never Saved" into the properties "Title" field
    And I press "Escape" in the properties "Title" field
    Then the properties popover should be closed
    And the node "start" should display the title "On Form Submit"

  Scenario: Clicking the empty canvas closes the form
    When I click the node "start"
    Then the properties popover should be open
    When I click the React Flow pane
    Then the properties popover should be closed

  Scenario: Pressing a toolbar button outside the canvas closes the form
    When I click the node "start"
    Then the properties popover should be open
    When I click the "Appendix" button in the editor toolbar
    Then the properties popover should be closed

  # ── Moving with the canvas ────────────────────────────────────────────

  # On the default window the canvas is only ~330px tall: the first form
  # slides up over the row of nodes to keep its Save row on screen, and
  # covers "validate". A taller window leaves it room below the row.
  Scenario: Clicking another node moves the form to that node
    Given the browser window is 1280 by 1000 pixels
    When I click the node "start"
    And I click the node "validate"
    Then the properties popover should be anchored to node "validate"
    And the properties popover should sit next to node "validate"
    And the properties "Title" field should show "Validate Identity"

  Scenario: The form follows its node when the canvas is panned
    When I click the node "start"
    And I remember where node "start" is on screen
    And I drag the empty canvas by 120 by 60 pixels
    Then node "start" should have moved on screen
    And the properties popover should sit next to node "start"

  Scenario: The form stays at screen scale when the canvas zooms
    When I click the node "start"
    And I remember where node "start" is on screen
    And I click the "Zoom in" button in the editor canvas
    Then node "start" should have grown on screen
    And the properties popover should keep its on-screen width
    And the properties popover should sit next to node "start"

  Scenario: A node near the bottom of the canvas gets the form above it
    When I drag the empty canvas until node "start" is near the bottom edge
    And I click the node "start"
    Then the properties popover should open above node "start"

  # ── Keyboard safety ───────────────────────────────────────────────────

  Scenario: Backspace inside the form edits the text and never deletes the node
    When I click the node "start"
    And I click at the end of the properties "Title" field
    And I press "Backspace" in the properties "Title" field
    Then the properties "Title" field should show "On Form Submi"
    And the editor should display 3 nodes
    And the properties popover should be open

  # ── Edges ─────────────────────────────────────────────────────────────

  Scenario: Selecting an edge opens the properties form at that edge
    When I select the first edge
    Then the properties popover should be open
    And the properties popover should be anchored to edge "e1"
    And the properties popover should be titled "Edit edge"
    And the properties popover should name "On Form Submit → Validate Identity"
    And the properties popover should sit next to edge "e1"

  Scenario: Renaming an edge in the form updates its label and notifies the host
    When I select the first edge
    And I type "Identity Check" into the properties "Label" field
    And I save the properties form
    Then the properties popover should be closed
    And the canvas should show an edge label "Identity Check"
    And the host should receive a "EDGE_UPDATED" event

  # ── View mode ─────────────────────────────────────────────────────────

  Scenario: View mode shows the same form next to the node, read-only
    When I click the "Cancel" button in the editor toolbar
    And I click the node "start"
    Then the properties popover should be open
    And the properties popover should sit next to node "start"
    And the properties popover should be titled "Node properties"
    And the properties "Title" field should be read-only
    And the properties popover should not offer a "Save" button
