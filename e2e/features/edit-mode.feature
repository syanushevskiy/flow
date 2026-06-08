Feature: Edit Mode

  As a flow editor user
  I want to enter edit mode to modify the flow
  So that I can update nodes, edges, and layout

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And the editor should display 3 nodes

  Scenario: Enter and exit edit mode
    When I click the "Edit mode" button in the editor toolbar
    Then the editor should be in edit mode
    When I click the "Cancel" button in the editor toolbar
    Then the editor should not be in edit mode

  Scenario: Add a new node in edit mode
    When I click the "Edit mode" button in the editor toolbar
    And I click the "Add node" button in the editor toolbar
    Then the editor should display 4 nodes
    When I click the "Cancel" button in the editor toolbar
    Then the editor should display 3 nodes

  Scenario: Save edited flow
    When I click the "Edit mode" button in the editor toolbar
    And I click the "Add node" button in the editor toolbar
    # Assert the node landed BEFORE saving: the post-add ELK relayout can move
    # the new node off-screen, and `onlyRenderVisibleElements` then unmounts it
    # — so a DOM node-count *after* save is viewport-dependent and flaky. The
    # node is still saved (saveEditMode snapshots flow state synchronously); we
    # verify that via the emitted FLOW_DATA_SAVED event below.
    Then the editor should display 4 nodes
    When I click the "Save" button in the editor toolbar
    Then the host should receive a "FLOW_DATA_SAVED" event
    And the editor should not be in edit mode
