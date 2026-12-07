Feature: Node selection state

  As a flow editor user
  I want clicking a node to select it visually
  So that I can tell at a glance which node is the focus of my next action

  # NOTE: React Flow drives its selected state through `onNodesChange`
  # with a "select" change type. The editor only wires `onNodesChange`
  # in edit mode, so visual selection is observable there. The sidebar
  # currently does not mirror React Flow's selection either, so we
  # assert on the `.react-flow__node.selected` class in the canvas.

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Workflow with Edges" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar

  Scenario: No node is selected on a freshly loaded flow
    Then no node should be selected in the editor

  Scenario: Clicking a node marks it as selected
    When I click the first node
    Then exactly 1 node should be selected in the editor

  Scenario: Clicking the pane clears the selection
    When I click the first node
    Then exactly 1 node should be selected in the editor
    When I click the React Flow pane
    Then no node should be selected in the editor

  # Clicking a node opens its 800px-wide Properties form. On the default
  # window the canvas is only ~330px tall, so the form slides up over the
  # row of nodes to keep its Save row on screen — and covers the second
  # node. A taller window leaves the form room below the row.
  Scenario: Clicking a second node moves the selection
    Given the browser window is 1280 by 1000 pixels
    When I click the first node
    Then exactly 1 node should be selected in the editor
    When I click the second node
    Then exactly 1 node should be selected in the editor
