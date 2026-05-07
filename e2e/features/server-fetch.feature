Feature: Load flow from a server URL

  As a host integrator
  I want to fetch a flow document from an HTTP endpoint
  So that I can render server-side flows in the editor without bundling them

  Background:
    Given the playground is open
    And the editor iframe is ready

  Scenario: Successfully load a flow from a mocked server
    Given the server returns the "Three Node Flow" example for "/api/flow"
    When I enter "https://mock.test/api/flow" in the server URL field
    And I add a header "Authorization" with value "Bearer test-token"
    And I click the "Load Flow" button
    Then the editor should display 3 nodes
    And the server status should report "Loaded 3 nodes"

  Scenario: Display a typed error message when the server returns 401
    Given the server returns HTTP 401 for "/api/flow"
    When I enter "https://mock.test/api/flow" in the server URL field
    And I click the "Load Flow" button
    Then the server status should report "Server responded with HTTP 401."
