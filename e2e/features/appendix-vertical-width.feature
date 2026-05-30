Feature: Appendix width in vertical layout (content-sized, 1×–3×)

  As a flow editor user
  I want a right-side appendix to widen for content that needs it
  So that long SQL or metadata stays readable instead of cramping into
  the node width

  # The "Wide Appendix (Vertical)" example loads in vertical layout, so the
  # appendices sit to the right of each node. Their width is content-driven:
  # a node-width floor (1×) and a hard cap at 3× the node width.

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Wide Appendix (Vertical)" example from the dropdown
    And I click the "Send" button
    Then the editor should display 4 nodes
    And I click the "Appendix" button in the editor toolbar

  Scenario: A wide SQL appendix grows toward triple the node width
    Then the appendix on node "wide-query" should be between 2 and 3 times its node width

  Scenario: A narrow appendix stays at the node width
    Then the appendix on node "narrow-meta" should be between 0.9 and 1.2 times its node width

  Scenario: The wide appendix never exceeds triple the node width
    Then the appendix on node "wide-query" should be between 1 and 3 times its node width
