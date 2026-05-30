Feature: Tall appendix in vertical layout (edge + connector positioning)

  As a flow editor user
  I want edges and the thought-bubble connector to stay anchored to the node
  When a node's appendix is taller than the node body
  So that a tall appendix never drags the edge start or the connector down
  into the overhang

  # Repro: "Build Report" has 7 appendix rows incl. multi-line SQL, so its
  # right-side appendix overhangs well below the node body. The appendix
  # overhang is reserved as an ELK bottom *margin* (not a height inflation),
  # keeping the node's outgoing port on the body's bottom edge; the
  # connector is anchored to the body centre, not the appendix centre.

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Tall Appendix (Vertical)" example from the dropdown
    And I click the "Send" button
    Then the editor should display 4 nodes
    And I click the "Appendix" button in the editor toolbar

  Scenario: The thought-bubble connector stays beside the node body, not the overhang
    Then the appendix connector on node "build-report" should sit within the node body's height

  Scenario: The outgoing edge starts at the node body, not below the appendix
    Then the edge "e2" should start at the bottom of node "build-report"
    And the edge "e2" should stay left of the appendix on node "build-report"

  Scenario: The outgoing edge is visible whether the appendix is shown or hidden
    Then the edge "e2" should be visible
    When I click the "Appendix" button in the editor toolbar
    Then no node appendix should be visible
    And the edge "e2" should be visible
