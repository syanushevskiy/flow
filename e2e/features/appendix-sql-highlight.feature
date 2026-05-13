Feature: SQL appendix rows render syntax-highlighted tokens

  As a flow editor user
  I want SQL appendix entries to be coloured by syntax (keywords, strings,
  comments, numbers) instead of one flat monospaced block
  So that I can scan ten-line queries quickly

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Complex Workflow" example from the dropdown
    And I click the "Send" button

  Scenario: Toggling Appendix on renders SQL with keyword spans
    When I click the "Appendix" button in the editor toolbar
    Then the editor should render at least one SQL appendix block
    And the editor should render at least one SQL keyword token

  Scenario: SQL appendix preserves newlines (multi-line query)
    When I click the "Appendix" button in the editor toolbar
    Then a SQL appendix block should contain multiple lines
