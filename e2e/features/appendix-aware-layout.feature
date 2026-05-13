Feature: Appendix-aware layout (pre-reserved space, Option D)

  As a flow editor user
  I want the canvas to keep the same node positions when I show or hide
  the appendix
  So that toggling metadata never restructures the diagram

  # Policy: the layout is pre-computed with enough space for *any* node
  # whose `data` contains appendix entries — regardless of whether the
  # appendix is currently visible. Toggling visibility is purely
  # presentational. The trade-off (nodes-with-entries always have a gap
  # below them, even when the appendix is hidden) is the deliberate UX
  # choice — stable canvas over compact default.

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Complex Workflow" example from the dropdown
    And I click the "Send" button

  Scenario: Toggling global Appendix on keeps node positions unchanged
    When I capture the position of the appendix demo node as "before"
    And I click the "Appendix" button in the editor toolbar
    Then the position of the appendix demo node should equal "before"

  Scenario: Toggling Appendix off keeps node positions unchanged
    When I click the "Appendix" button in the editor toolbar
    And I capture the position of the appendix demo node as "appendix-on"
    When I click the "Appendix" button in the editor toolbar
    Then the position of the appendix demo node should equal "appendix-on"

  Scenario: Appendix actually renders when toggled on
    Then no node appendix should be visible
    When I click the "Appendix" button in the editor toolbar
    Then there should be at least 3 node appendices
