Feature: Canvas controls — the View menu top-right, navigation bottom-left

  As a flow editor user
  I want the canvas's settings behind one View button and its navigation
  in one compact bar in a corner
  So that the controls stay out of the flow and out of the properties form

  # Top-right: "Search nodes" and a "View" button whose menu holds every
  # display setting. Bottom-left: zoom out · zoom level menu · zoom in ·
  # fit · minimap toggle; the minimap is off until asked for and opens
  # right above the bar. Shortcuts: + − ⇧0 ⇧1 ⇧2, M for the minimap.

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button

  Scenario: The View button sits top-right and opens the display settings
    Then the View button should sit in the top-right corner, after "Search nodes"
    When I open the View menu
    Then the View menu should show the sections "Layout, Appearance, Animation"
    When I press Escape
    Then the View menu should be closed

  Scenario: The navigation bar sits bottom-left with the minimap hidden
    Then the canvas navigation bar should sit in the bottom-left corner
    And the minimap should be hidden

  Scenario: The map button opens the minimap above the bar and closes it again
    When I click the "Minimap" button in the editor canvas
    Then the minimap should open above the navigation bar
    When I click the "Minimap" button in the editor canvas
    Then the minimap should be hidden

  Scenario: M toggles the minimap
    When I press "m" on the canvas
    Then the minimap should open above the navigation bar

  Scenario: The zoom menu zooms to 100%
    When I press "-" on the canvas
    And I choose "Zoom to 100%" in the zoom menu
    Then the zoom level should read "100%"

  Scenario: The + and − keys zoom the canvas
    When I remember the zoom level
    And I press "+" on the canvas
    Then the zoom level should be higher than it was
    When I remember the zoom level
    And I press "-" on the canvas
    Then the zoom level should be lower than it was

  Scenario: Shift+2 zooms to the selected node
    When I click the node "start"
    And I remember where node "start" is on screen
    And I press "Shift+2" on the canvas
    Then node "start" should have grown on screen

  Scenario: On a short canvas the properties form keeps its header and Save row on screen
    Given the browser window is 1280 by 640 pixels
    When I click the "Edit mode" button in the editor toolbar
    And I click the node "start"
    Then the properties popover should be fully inside the canvas
