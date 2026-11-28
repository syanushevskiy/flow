Feature: Progress wave — layouts, ring styles and edge routing

  As a flow editor user
  I want the wave to follow the flow however I choose to lay it out
  So that changing the layout never breaks the wave apart

  # In a horizontal layout edges attach to the left and right of a node; in
  # a vertical one to the top and bottom. The wave always turns clockwise
  # around a ring, from where the incoming edge arrives to where the
  # outgoing edge leaves.

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: In a vertical layout the wave enters a ring at the top and leaves at the bottom
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    And I click the "Vertical layout" button in the editor canvas
    Then the wave should enter the ring of "Validate Input" on the top and leave on the bottom
    And the wave should enter the ring of "Audit Log" on the top and leave on the bottom

  Scenario: In a vertical layout each stretch still starts as the previous one ends
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    And I click the "Vertical layout" button in the editor canvas
    Then the wave should enter the ring of "Validate Input" on the top and leave on the bottom
    And each stretch of the wave should start when the previous one ends

  Scenario: In a vertical layout the wave is never drawn underneath a node
    # An edge's line can begin under the node it leaves. The wave must
    # start where the edge becomes visible, at the node's edge.
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    And I click the "Vertical layout" button in the editor canvas
    Then the wave should enter the ring of "Validate Input" on the top and leave on the bottom
    And the wave on the edge from "Validate Input" to "Check Permissions" should stay outside "Validate Input"
    And the wave on the edge from "Audit Log" to "Sending Email" should stay outside "Audit Log"

  Scenario: In a vertical layout the wave still travels at one constant speed
    # Only the visible part of an edge counts: the stretch hidden under a
    # node must not slow the wave down on the rest.
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    And I click the "Vertical layout" button in the editor canvas
    Then the wave should enter the ring of "Validate Input" on the top and leave on the bottom
    And the wave should travel every stretch at the same speed

  Scenario: Switching back to horizontal restores left to right
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    And I click the "Vertical layout" button in the editor canvas
    Then the wave should enter the ring of "Validate Input" on the top and leave on the bottom
    When I click the "Horizontal layout" button in the editor canvas
    Then the wave should enter the ring of "Validate Input" on the left and leave on the right

  Scenario: The running ring keeps circling in a vertical layout
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    And I click the "Vertical layout" button in the editor canvas
    Then "Sending Email" should show a circling wave
    And the circling wave on "Sending Email" should pass its entry point as the wave arrives

  Scenario: With outer rings each stretch still begins where the previous one ends
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    And I choose "outer" in the ring-type picker
    Then the status rings should stand clear of their nodes
    And each stretch of the wave should begin where the previous one ends

  Scenario: With outer rings the wave still travels at one constant speed
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    And I choose "outer" in the ring-type picker
    Then the status rings should stand clear of their nodes
    And the wave should travel every stretch at the same speed

  Scenario: With right-angled edges the wave follows every bend at one speed
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    And I click the "Edge routing" button in the editor canvas
    Then the edge routing should be "Orthogonal"
    And the wave should travel every stretch at the same speed
    And each stretch of the wave should begin where the previous one ends

  Scenario: A host-configured vertical flow with outer rings carries the wave top to bottom
    When I select the "Wave Config" example from the dropdown
    And I click the "Send" button
    Then the progress wave should cover 2 edges and 2 rings
    And the wave should enter the ring of "Check" on the top and leave on the bottom
    And "Run" should show a circling wave

  Scenario: With outer rings in a vertical layout the wave is not drawn inside the ring gap
    # Outer rings stand clear of the node; the edge's line runs through
    # that gap before it reaches the ring. The wave starts at the ring.
    When I select the "Wave Config" example from the dropdown
    And I click the "Send" button
    Then the wave on the edge from "Check" to "Run" should start on the ring of "Check"
