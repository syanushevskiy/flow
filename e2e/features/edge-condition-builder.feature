Feature: Building an edge's branching condition

  As a flow editor user
  I want to build the condition an edge is taken under from plain rules
  So that I can change branching without writing CEL or JSON by hand

  # The edge form builds `data.condition` as ONE line that wraps where it
  # must — `when [status is approved] AND [role is admin] AND ( … OR … )`:
  # each rule a chip (field · operator · value), an AND / OR pill between two
  # parts (press it to switch the group), nested groups between parentheses.
  # Under the line the builder reads the condition back as a sentence and as
  # the CEL the server runs. Save stores the condition AST and reports it in
  # EDGE_UPDATED `changes`; it refuses while a rule is unfinished.
  #
  # "The condition line should read" spells the line in reading order:
  # `[2.1]` is rule 2.1's chip, `and` / `or` a joiner pill, `(` `)` a group.
  #
  # Complex Workflow edges: "Authorized" (e4) status == "approved" && role
  # == "admin"; "Order" (e5) type == "order"; "Paid" (e10) amount >= 100;
  # "Needs agent" (e13) confidence < 0.8.

  Background:
    Given the playground is open
    And the editor iframe is ready
    And I select the "Complex Workflow" example from the dropdown
    And I click the "Send" button
    And I click the "Edit mode" button in the editor toolbar

  Scenario: A stored condition opens as one line of rules read back in plain words
    When I click the edge label "Authorized"
    Then the condition should have 2 rules
    And condition rule "1" should read "status" "is" "approved"
    And condition rule "2" should read "role" "is" "admin"
    And the condition line should read "when [1] and [2]"
    And the condition should read 'status is "approved" and role is "admin"'
    And the condition should read as CEL 'status == "approved" && role == "admin"'

  Scenario: Editing a value updates the preview and Save reports the new condition
    When I click the edge label "Order"
    And I set the value of condition rule "1" to "refund"
    Then the condition should read as CEL 'type == "refund"'
    When I save the properties form
    Then the last host event should be "EDGE_UPDATED" for "e5"
    And it should report the "Condition" as '{"expression":{"equals":["refund","type"]}}'
    And it should report 1 change
    When I click the edge label "Order"
    Then condition rule "1" should read "type" "is" "refund"

  Scenario: Pressing the joiner switches every rule of the group from and to or
    When I click the edge label "Authorized"
    And I press the "and" joiner in the condition
    Then the condition line should read "when [1] or [2]"
    And the condition should read as CEL 'status == "approved" || role == "admin"'

  Scenario: A new rule is joined to the others and saved with them
    When I click the edge label "Paid"
    And I add a rule to the condition
    And I set the field of condition rule "2" to "currency"
    And I set the value of condition rule "2" to "EUR"
    Then the condition should read as CEL 'amount >= 100 && currency == "EUR"'
    When I save the properties form
    And I click the edge label "Paid"
    Then the condition should have 2 rules

  Scenario: A nested group adds an "or" inside the "and", in parentheses on the same line
    When I click the edge label "Paid"
    And I add a group to the condition
    And I set the field of condition rule "2.1" to "tier"
    And I set the value of condition rule "2.1" to "gold"
    And I add a rule to condition group "2"
    And I set the field of condition rule "2.2" to "vip"
    And I switch the value type of condition rule "2.2" to "true / false"
    Then the condition line should read "when [1] and ( [2.1] or [2.2] )"
    And the condition should read 'amount is at least 100 and (tier is "gold" or vip is true)'
    And the condition should read as CEL 'amount >= 100 && (tier == "gold" || vip == true)'

  Scenario: Choosing an ordering operator makes the rule compare a number
    When I click the edge label "Authorized"
    And I clear the condition
    And I add a rule to the condition
    And I set the field of condition rule "1" to "amount"
    And I choose "at least" as the operator of condition rule "1"
    Then the value type of condition rule "1" should be "123"
    When I set the value of condition rule "1" to "250"
    Then the condition should read as CEL "amount >= 250"

  Scenario: A value that is not a number is flagged as soon as it is typed
    When I click the edge label "Needs agent"
    And I set the value of condition rule "1" to "high"
    Then condition rule "1" should say "Not a number"
    And the condition preview should say "Complete every rule to preview the condition."

  Scenario: Save refuses an unfinished rule, points at it, and saves once it is fixed
    When I click the edge label "Authorized"
    And I add a rule to the condition
    And I save the properties form
    Then the properties popover should be open
    And condition rule "3" should say "Pick a field"
    And the field of condition rule "3" should have focus
    And the host should not have received an "EDGE_UPDATED" event
    When I set the field of condition rule "3" to "region"
    And I set the value of condition rule "3" to "EU"
    And I save the properties form
    Then the last host event should be "EDGE_UPDATED" for "e4"
    And the properties popover should be closed

  Scenario: Clearing the condition makes the edge always taken
    When I click the edge label "Order"
    And I clear the condition
    Then the condition should say the edge is always taken
    When I save the properties form
    Then the last host event should be "EDGE_UPDATED" for "e5"
    And it should report the "Condition" removed
    When I click the edge label "Order"
    Then the condition should say the edge is always taken

  Scenario: Outside edit mode the condition is shown read-only
    When I click the "Cancel" button in the editor toolbar
    And I click the edge label "Authorized"
    Then the condition builder should be read-only
    And the condition should read as CEL 'status == "approved" && role == "admin"'
    And the properties popover should not offer a "Add rule" button
    And the properties popover should not offer a "Clear condition" button
