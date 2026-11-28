Feature: Progress wave — different shapes of flow

  As a flow editor user
  I want the wave to make sense on any flow, not only on a single chain
  So that forks, running steps in a row and busy flows all read correctly

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Two running nodes share one wave along their common stretch
    # Intake → Parse is travelled once, not once per running node.
    When I select the "Wave Fork" example from the dropdown
    And I click the "Send" button
    Then the progress wave should cover 5 edges and 4 rings
    And "Price" should show a circling wave
    And "Publish" should show a circling wave

  Scenario: The wave forks at the moment it leaves the shared node
    When I select the "Wave Fork" example from the dropdown
    And I click the "Send" button
    Then the wave should take the edges from "Parse" to "Price" and from "Parse" to "Verify" at the same moment

  Scenario: The nearer running node is reached first
    When I select the "Wave Fork" example from the dropdown
    And I click the "Send" button
    Then the wave should reach "Price" before "Publish"

  Scenario: On a fork the wave still passes under a node without a ring
    When I select the "Wave Fork" example from the dropdown
    And I click the "Send" button
    Then "Archive" should show no wave
    And the wave should take the edge from "Archive" to "Publish" only after it has left the edge from "Verify" to "Archive"

  Scenario: Running nodes in a row all circle, and the wave carries on through them
    When I select the "Wave Running Chain" example from the dropdown
    And I click the "Send" button
    Then "Load" should show a circling wave
    And "Transform" should show a circling wave
    And the progress wave should run on the edge from "Load" to "Transform"
    And the wave should take the edge from "Load" to "Transform" only after it has reached "Load"

  Scenario: The wave crosses a failed edge and a failed ring to a node that is recovering
    When I select the "Wave Running Chain" example from the dropdown
    And I click the "Send" button
    Then the progress wave should run on the edge from "Load" to "Reject"
    And the progress wave should cross the ring of "Reject"
    And the progress wave should run on the edge from "Reject" to "Recover"
    And "Recover" should show a circling wave

  Scenario: On a failed edge the wave is drawn in the failed colour
    When I select the "Wave Running Chain" example from the dropdown
    And I click the "Send" button
    Then the wave on the edge from "Load" to "Reject" should be drawn in the colour of that edge
    And the wave on the ring of "Reject" should be drawn in the colour of that ring

  Scenario: A running node on no path circles on its own
    When I select the "Wave Running Chain" example from the dropdown
    And I click the "Send" button
    Then "Watchdog" should show a circling wave

  Scenario: The wave does not run past the running nodes
    When I select the "Wave Running Chain" example from the dropdown
    And I click the "Send" button
    Then the progress wave should NOT run on the edge from "Transform" to "Store"
    And the progress wave should NOT run on the edge from "Store" to "Done"

  Scenario: Too many running nodes at once fall back to a still canvas
    # Past twelve running nodes the canvas pauses everything that moves
    # all the time: no wave, no marching dashes — and the toolbar shows
    # it and says why.
    When I select the "Wave Crowd" example from the dropdown
    And I click the "Send" button
    Then the editor should display 14 nodes
    And the editor should have 13 status rings
    And the editor should show no progress wave
    And the dashes on the edge from "Dispatch" to "Worker 1" should be still
    And the animation toggle should explain that the animation is paused because too many nodes are running
    And the wave size slider should be disabled

  Scenario: A flow that animates normally does not claim to be paused
    When I select the "Wave Fork" example from the dropdown
    And I click the "Send" button
    Then the animation toggle should not say the animation is paused

  Scenario: On a long run the wave hurries along the path but the running ring stays calm
    # Twenty completed steps: the wavefront speeds up to cover them in a
    # few seconds. The ring of the running step keeps its usual lap.
    When I select the "Wave Long Chain" example from the dropdown
    And I click the "Send" button
    Then the editor should display 22 nodes
    And "Deliver" should show a circling wave
    And the circling wave on "Deliver" should take at least 1.5 seconds per lap
    And the wave should travel the edges faster than it circles "Deliver"
    And the circling wave on "Deliver" should complete a whole number of laps per cycle

  Scenario: A flow with nothing running shows no wave
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then the editor should display 3 nodes
    And the editor should show no progress wave

  Scenario: Every running node in a large flow circles
    When I select the "Complex Workflow" example from the dropdown
    And I click the "Send" button
    Then the editor should show at least 2 circling waves
    And every circling wave should complete a whole number of laps per cycle
