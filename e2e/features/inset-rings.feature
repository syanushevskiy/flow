Feature: Inset ring variant

  As a flow editor user
  I want inset ring nodes to render status rings that hug the node border
  So that the compact ring style is visually distinct from the outer variant

  # Inset is the default ring style, so any flow with status nodes shows it.

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Inset ring nodes render status tags
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then I should see at least 1 node with "Completed" text in the editor
    And I should see at least 1 node with "Attempted" text in the editor

  Scenario: Inset ring nodes render status rings
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then I should see at least 4 status rings in the editor

  Scenario: Inset ring nodes do not use overflow visible
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then no inset ring node should have overflow visible

  Scenario: An inset ring stays within its node
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then each inset ring should not extend beyond its node

  Scenario: An inset ring sits symmetrically on the node's border
    # It used to hang two pixels past the right-hand border.
    When I select the "Progress Wave (Hierarchy)" example from the dropdown
    And I click the "Send" button
    Then each inset ring should cover its node's border on every side
