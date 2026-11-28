Feature: Progress wave — following a live run

  As an operator watching a flow execute
  I want the wave to follow the run as it advances
  So that I can see where the work is right now

  # In a live run the statuses are not part of the flow document: the host
  # sends them as execution updates. The wave must follow those just as it
  # follows authored statuses. The playground's "Step" button sends the
  # next update of a scripted run.

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Multi Context Fan-Out" example from the dropdown
    And I click the "Send" button

  Scenario: Before the run starts there is no wave
    Then the editor should display 6 nodes
    And the editor should show no progress wave

  Scenario: The wave appears when the first step starts running
    When I click the "Step" button
    Then "Split Payments" should show a circling wave
    And the progress wave should run on the edge from "Receive Batch" to "Split Payments"
    And the progress wave should cross the ring of "Receive Batch"

  Scenario: A ring that appears during a run sits evenly on its node
    # "Receive Batch" is a start node, with a thick accent down its left
    # side. Its ring must still be centred on it, not pushed to one side.
    When I click the "Step" button
    Then the progress wave should cross the ring of "Receive Batch"
    And the ring of "Receive Batch" should sit evenly on its node
    And the ring of "Split Payments" should sit evenly on its node

  Scenario: The wave moves on as the run advances
    When I click the "Step" button
    Then "Split Payments" should show a circling wave
    When I click the "Step" button
    Then "TRANSACTION_TYPE == DVP" should show a circling wave
    And the progress wave should cross the ring of "Split Payments"
    And the progress wave should run on the edge from "Split Payments" to "TRANSACTION_TYPE == DVP"

  Scenario: The wave ends at the step that is still running, not at a failed one
    When I click the "Step" button
    And I click the "Step" button
    And I click the "Step" button
    Then "TRANSACTION_TYPE == DVP" should show a circling wave
    And "Settle" should show no wave
    And the progress wave should NOT run on the edge from "TRANSACTION_TYPE == DVP" to "Settle"

  Scenario: Each stretch of a live wave starts as the previous one ends
    When I click the "Step" button
    And I click the "Step" button
    Then "TRANSACTION_TYPE == DVP" should show a circling wave
    And each stretch of the wave should start when the previous one ends

  Scenario: Resetting the run removes the wave
    When I click the "Step" button
    Then "Split Payments" should show a circling wave
    When I click the "Reset" button
    Then the editor should show no progress wave
