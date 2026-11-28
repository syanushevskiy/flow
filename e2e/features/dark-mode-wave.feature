Feature: Dark mode wave workflow

  As a flow editor user
  I want to send a workflow with darkMode config enabled
  So that the editor renders in dark mode with the same wave animation

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Dark mode wave loads with correct node count
    When I select the "Dark Mode Wave" example from the dropdown
    And I click the "Send" button
    Then the editor should display 9 nodes

  Scenario: Dark mode applies the dark class to the editor
    When I select the "Dark Mode Wave" example from the dropdown
    And I click the "Send" button
    Then the editor iframe should have the "dark" class on its html element

  Scenario: Dark mode wave renders status rings
    When I select the "Dark Mode Wave" example from the dropdown
    And I click the "Send" button
    Then I should see at least 4 status rings in the editor

  Scenario: Dark mode wave covers the same path as the light one
    When I select the "Dark Mode Wave" example from the dropdown
    And I click the "Send" button
    Then the progress wave should cover 4 edges and 4 rings
    And each stretch of the wave should start when the previous one ends

  Scenario: Switching from dark mode to a light example restores light theme
    When I select the "Dark Mode Wave" example from the dropdown
    And I click the "Send" button
    Then the editor iframe should have the "dark" class on its html element
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then the editor iframe should have the "light" class on its html element
    And the wave core on the ring of "Sending Email" should be darker than its body
