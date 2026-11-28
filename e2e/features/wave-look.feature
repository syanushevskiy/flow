Feature: Progress wave — how it looks

  As a flow editor user
  I want the wave to look like the line itself swelling and glowing
  So that it reads as one smooth wave, in the light theme and in the dark one

  # Each stretch of the wave is drawn in three layers: a soft glow, the
  # body (the line getting wider) and a core down the middle. The core is
  # a deeper shade of the line on a light canvas and near-white on a dark
  # one — a white core on white would look like a gap in the line.

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Every stretch of the wave has a glow, a body and a core
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then every stretch of the wave should have a glow, a body and a core

  Scenario: On a ring the wave is drawn in the ring's own colour
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the wave on the ring of "Validate Input" should be drawn in the colour of that ring
    And the wave on the ring of "Sending Email" should be drawn in the colour of that ring

  Scenario: On a plain dashed edge the wave is drawn in the running colour
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the wave on the edge from "Trigger" to "Validate Input" should be drawn in the colour of the ring of "Sending Email"

  Scenario: On a status edge the wave is drawn in the edge's own colour
    When I select the "Running Workflow" example from the dropdown
    And I click the "Send" button
    Then the wave on the edge from "Trigger" to "Process Data" should be drawn in the colour of that edge
    And the wave on the edge from "Process Data" to "Sending Email" should be drawn in the colour of that edge

  Scenario: The ring line swells to about three times its width
    # The ring line is 2 px wide; at its fattest the swell adds about 4 px.
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the wave on the ring of "Sending Email" should swell to about 6 pixels wide

  Scenario: The swell grows evenly to both sides of the ring line
    # It used to be clipped at the ring, which left what looked like a
    # second line inside the node.
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the wave on the ring of "Sending Email" should swell equally inside and outside the ring line
    And the ring of "Sending Email" should not clip its wave

  Scenario: A ring sits evenly on its node
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the ring of "Validate Input" should sit evenly on its node
    And the ring of "Sending Email" should sit evenly on its node

  Scenario: An outer ring stands evenly clear of its node
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    And I choose "outer" in the ring-type picker
    Then the status rings should stand clear of their nodes
    And the ring of "Validate Input" should sit evenly on its node
    And the ring of "Sending Email" should sit evenly on its node

  Scenario: On a light canvas the core is a deeper shade of the line
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the editor iframe should have the "light" class on its html element
    And the wave core on the ring of "Sending Email" should be darker than its body

  Scenario: On a dark canvas the core is brighter than the line
    When I select the "Dark Mode Wave" example from the dropdown
    And I click the "Send" button
    Then the editor iframe should have the "dark" class on its html element
    And the wave core on the ring of "Sending Email" should be brighter than its body

  Scenario: The glow is stronger on a dark canvas
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the wave glow on the ring of "Sending Email" should be softened
    When I select the "Dark Mode Wave" example from the dropdown
    And I click the "Send" button
    Then the wave glow on the ring of "Sending Email" should be at full strength

  Scenario: Switching the theme with the toolbar recolours the core at once
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the wave core on the ring of "Sending Email" should be darker than its body
    When I click the "Switch to dark mode" button in the editor canvas
    Then the wave core on the ring of "Sending Email" should be brighter than its body
