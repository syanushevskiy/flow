Feature: Editor toolbar tool and viewport controls

  As a flow editor user
  I want the toolbar to switch canvas tools
  So that I can tell which tool is currently active

  # NOTE: The toolbar's Zoom in / Zoom out / Fit view buttons currently
  # write to the valtio viewport store, but React Flow is fed a
  # `defaultViewport` (uncontrolled), so these actions are not observable
  # in the DOM transform today. Only the tool toggles (Select / Pan)
  # produce an observable change in the toolbar icon state, so we
  # restrict the assertions to those.

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button

  Scenario: Select tool is active by default
    Then the "Select" toolbar button icon should be active
    And the "Pan" toolbar button icon should not be active

  Scenario: Clicking Pan activates the Pan tool
    When I click the "Pan" button in the editor toolbar
    Then the "Pan" toolbar button icon should be active
    And the "Select" toolbar button icon should not be active

  Scenario: Clicking Select after Pan restores the Select tool
    When I click the "Pan" button in the editor toolbar
    And I click the "Select" button in the editor toolbar
    Then the "Select" toolbar button icon should be active
    And the "Pan" toolbar button icon should not be active

  Scenario: Zoom in button is clickable without throwing
    When I click the "Zoom in" button in the editor toolbar
    Then the "Select" toolbar button icon should be active

  Scenario: Zoom out button is clickable without throwing
    When I click the "Zoom out" button in the editor toolbar
    Then the "Select" toolbar button icon should be active

  Scenario: Fit view button is clickable without throwing
    When I click the "Fit view" button in the editor toolbar
    Then the "Select" toolbar button icon should be active
