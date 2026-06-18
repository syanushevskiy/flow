Feature: Per-node appendix toggle and structured-data rows

  As a flow editor user
  I want to show appendix metadata for individual nodes and to see structured
  data rendered as labelled rows (with preserved newlines for SQL/code)
  So that I can inspect a single node's details without revealing all of them

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Per-node toggle shows only one appendix at a time
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    Then no node appendix should be visible
    When I click the per-node appendix toggle for node "start"
    Then exactly 1 node appendix should be visible

  Scenario: The appendix toggle shows the appendix without opening the Properties drawer
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the per-node appendix toggle for node "start"
    Then exactly 1 node appendix should be visible
    And the properties drawer should be closed

  Scenario: Per-node override beats the global toggle (override hide)
    When I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Appendix" button in the editor toolbar
    Then there should be at least 3 node appendices
    When I click the per-node appendix toggle for node "start"
    Then there should be at most 2 node appendices

  Scenario: Complex Workflow renders structured appendix rows with labels
    When I select the "Complex Workflow" example from the dropdown
    And I click the "Send" button
    And I click the "Appendix" button in the editor toolbar
    Then the editor should render an appendix row labelled "SQL Query"
    And the editor should render an appendix row labelled "Action ID"

  Scenario: 'pre' value preserves newlines (whitespace-pre-wrap)
    When I select the "Complex Workflow" example from the dropdown
    And I click the "Send" button
    And I click the "Appendix" button in the editor toolbar
    Then the editor should render a pre-formatted appendix value
