Feature: Progress wave — path and timing

  As a flow editor user
  I want one wave to travel from the start of a flow, through the completed steps, to the step that is running
  So that I can follow at a glance how far the run has got

  # The wave is the line itself swelling as a wavefront passes. Each ring
  # and edge on the way to a running node carries its own stretch of it.
  # A completed ring is *crossed*; the running ring is *circled*.
  #
  # Nodes are named by the title printed on them, edges by the two nodes
  # they join.

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: The wave covers the whole path to the running node
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the editor should display 9 nodes
    And the progress wave should cover 4 edges and 4 rings

  Scenario: The wave takes the branch with status rings on a diamond
    # Two ways lead to "Sending Email": through the plain nodes Transform
    # Data → Enrich Payload, or through the completed nodes Check
    # Permissions → Audit Log. The wave stays on the chain of status rings.
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the progress wave should run on the edge from "Trigger" to "Validate Input"
    And the progress wave should run on the edge from "Validate Input" to "Check Permissions"
    And the progress wave should run on the edge from "Check Permissions" to "Audit Log"
    And the progress wave should run on the edge from "Audit Log" to "Sending Email"
    And the progress wave should NOT run on the edge from "Validate Input" to "Transform Data"
    And the progress wave should NOT run on the edge from "Transform Data" to "Enrich Payload"
    And the progress wave should NOT run on the edge from "Enrich Payload" to "Sending Email"

  Scenario: The wave stops at the running node
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then "Sending Email" should show a circling wave
    And the progress wave should NOT run on the edge from "Sending Email" to "Send Notification"
    And the progress wave should NOT run on the edge from "Send Notification" to "Complete"
    And "Send Notification" should show no wave

  Scenario: Completed rings are crossed and the running ring is circled
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the progress wave should cross the ring of "Validate Input"
    And the progress wave should cross the ring of "Check Permissions"
    And the progress wave should cross the ring of "Audit Log"
    And "Sending Email" should show a circling wave

  Scenario: The wave runs on every kind of edge on the path
    # Before, only the coloured status edges carried the wave, so on a flow
    # drawn with plain dashed edges it jumped from ring to ring.
    When I select the "Running Workflow" example from the dropdown
    And I click the "Send" button
    Then the progress wave should run on the edge from "Trigger" to "Process Data"
    And the progress wave should run on the edge from "Process Data" to "Sending Email"
    And the progress wave should NOT run on the edge from "Sending Email" to "Complete"
    And the progress wave should NOT run on the edge from "Process Data" to "Complete"

  Scenario: The wave passes under a node that has no ring
    # "Process Data" is a plain node: no ring, so nothing lights up on it.
    # The wave dips under it and takes a moment to come out the other side.
    When I select the "Running Workflow" example from the dropdown
    And I click the "Send" button
    Then "Process Data" should show no wave
    And the wave should take the edge from "Process Data" to "Sending Email" only after it has left the edge from "Trigger" to "Process Data"

  Scenario: Each stretch starts the moment the previous one ends
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then each stretch of the wave should start when the previous one ends

  Scenario: The wave travels at one constant speed
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the wave should travel every stretch at the same speed

  Scenario: Each stretch begins where the previous one ends
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then each stretch of the wave should begin where the previous one ends

  Scenario: The wave enters a ring on the left and leaves on the right
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the wave should enter the ring of "Validate Input" on the left and leave on the right
    And the wave should enter the ring of "Audit Log" on the left and leave on the right

  Scenario: The running ring completes whole laps in every cycle
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the circling wave on "Sending Email" should complete a whole number of laps per cycle

  Scenario: The circling wave meets the arriving wave
    # The lap is timed so the circling swell is at the ring's entry point
    # at the very moment the wavefront lands there.
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the circling wave on "Sending Email" should pass its entry point as the wave arrives

  Scenario: Every stretch lights up at its scheduled moment
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then every stretch of the wave should light up at its scheduled moment

  Scenario: The wave is in one place at a time
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the lit stretches of the wave should always be neighbours on the path

  Scenario: Selecting a node neither re-times nor rebuilds the wave
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    And I remember the wave
    And I click the first node
    Then the wave timing should be unchanged
    And the wave should have carried on without being rebuilt
