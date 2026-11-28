Feature: Progress wave — controls and preferences

  As a flow editor user
  I want to switch the wave off, size it, and have it respect my motion preference
  So that the canvas suits my screen, my flow and my eyes

  # The toolbar on the canvas carries the wave-animation toggle and, next
  # to it, the wave-size slider. A host can also set the size in the flow
  # config. Switching the animation off stills everything that moves on
  # its own: the wave and the marching dashes on edges.

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Turning the animation off removes the wave but keeps the rings
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the progress wave should cover 4 edges and 4 rings
    When I click the "Disable wave animation" button in the editor canvas
    Then the editor should show no progress wave
    And I should see at least 4 status rings in the editor

  Scenario: Turning the animation back on brings the same wave back
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    And I remember the wave
    And I click the "Disable wave animation" button in the editor canvas
    Then the editor should show no progress wave
    When I click the "Enable wave animation" button in the editor canvas
    Then the wave timing should be unchanged

  Scenario: Turning the animation off also stills the marching dashes
    When I select the "Running Workflow" example from the dropdown
    And I click the "Send" button
    Then the dashes on the edge from "Process Data" to "Sending Email" should be marching
    And the dashes on the edge from "Sending Email" to "Complete" should be marching
    When I click the "Disable wave animation" button in the editor canvas
    Then the dashes on the edge from "Process Data" to "Sending Email" should be still
    And the dashes on the edge from "Sending Email" to "Complete" should be still

  Scenario: The wave size starts at 100%, in the middle of the slider
    # The default leaves as much room to shrink the wave as to grow it.
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the wave size should read "100%"
    And the wave size slider should rest in the middle of its track

  Scenario: Raising the wave size to the maximum makes the swell half as big again
    # At 100% the 2 px ring line swells by about 4 px; at 150% by about 6.
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    And I set the wave size slider to its maximum
    Then the wave size should read "150%"
    And the wave on the ring of "Sending Email" should swell to about 8 pixels wide

  Scenario: Lowering the wave size to the minimum halves the swell
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    And I set the wave size slider to its minimum
    Then the wave size should read "50%"
    And the wave on the ring of "Sending Email" should swell to about 4 pixels wide

  Scenario: The wave size moves in steps of ten percent
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    And I nudge the wave size slider up one step
    Then the wave size should read "110%"

  Scenario: Changing the wave size does not move the nodes
    # The size is purely visual — it must never re-run the layout.
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    And I remember where "Sending Email" is
    And I set the wave size slider to its maximum
    Then the wave size should read "150%"
    And "Sending Email" should not have moved

  Scenario: Changing the wave size neither re-times nor rebuilds the wave
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    And I remember the wave
    And I set the wave size slider to its maximum
    Then the wave size should read "150%"
    And the wave timing should be unchanged
    And the wave should have carried on without being rebuilt

  Scenario: The wave-size slider is disabled while the animation is off
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the wave size slider should be enabled
    When I click the "Disable wave animation" button in the editor canvas
    Then the wave size slider should be disabled

  Scenario: A host can set the wave size in the flow config
    When I select the "Wave Config" example from the dropdown
    And I click the "Send" button
    Then the wave size should read "150%"

  Scenario: Loading another flow puts the wave size back to its default
    When I select the "Wave Config" example from the dropdown
    And I click the "Send" button
    Then the wave size should read "150%"
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the wave size should read "100%"

  Scenario: With reduced motion requested there is no wave, only still rings
    Given the user prefers reduced motion
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the editor should display 9 nodes
    And I should see at least 4 status rings in the editor
    And the editor should show no progress wave

  Scenario: With reduced motion requested the toolbar shows the animation is held still
    # The switch is still on — the user did not turn it off — so the
    # toolbar has to say why nothing moves.
    Given the user prefers reduced motion
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the editor should display 9 nodes
    And the animation toggle should explain that the animation is paused for reduced motion
    And the wave size slider should be disabled

  Scenario: With reduced motion requested the dashes on edges hold still too
    Given the user prefers reduced motion
    When I select the "Running Workflow" example from the dropdown
    And I click the "Send" button
    Then the editor should display 4 nodes
    And the dashes on the edge from "Process Data" to "Sending Email" should be still
    And the dashes on the edge from "Sending Email" to "Complete" should be still

  Scenario: Asking for reduced motion stops a wave that is already running
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the progress wave should cover 4 edges and 4 rings
    When the user starts preferring reduced motion
    Then the editor should show no progress wave
    When the user stops preferring reduced motion
    Then the progress wave should cover 4 edges and 4 rings
