// Generated from: e2e/features/properties-popover-condition.feature
import { test } from "playwright-bdd";

test.describe('Edge properties form at a labelled edge with a branching condition', () => {

  test.beforeEach('Background', async ({ Given, And, page }, testInfo) => { if (testInfo.error) return;
    await Given('the playground is open', null, { page }); 
    await And('the editor iframe is ready', null, { page }); 
    await And('I select the "Complex Workflow" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await And('I click the "Edit mode" button in the editor toolbar', null, { page }); 
  });
  
  test('The form opens at the clicked edge label and shows the condition', async ({ When, Then, And, page }) => { 
    await When('I click the edge label "Authorized"', null, { page }); 
    await Then('the properties popover should be open', null, { page }); 
    await And('the properties popover should sit next to the edge label "Authorized"', null, { page }); 
    await And('the properties "Label" field should show "Authorized"', null, { page }); 
    await And('the condition should read as CEL \'status == "approved" && role == "admin"\'', null, { page }); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('e2e/features/properties-popover-condition.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":14,"pickleLine":14,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":9,"gherkinStepLine":10,"keywordType":"Context","textWithKeyword":"And I select the \"Complex Workflow\" example from the dropdown","isBg":true,"stepMatchArguments":[{"group":{"start":13,"value":"\"Complex Workflow\"","children":[{"start":14,"value":"Complex Workflow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":10,"gherkinStepLine":11,"keywordType":"Context","textWithKeyword":"And I click the \"Send\" button","isBg":true,"stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":11,"gherkinStepLine":12,"keywordType":"Context","textWithKeyword":"And I click the \"Edit mode\" button in the editor toolbar","isBg":true,"stepMatchArguments":[{"group":{"start":12,"value":"\"Edit mode\"","children":[{"start":13,"value":"Edit mode","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":15,"gherkinStepLine":15,"keywordType":"Action","textWithKeyword":"When I click the edge label \"Authorized\"","stepMatchArguments":[{"group":{"start":23,"value":"\"Authorized\"","children":[{"start":24,"value":"Authorized","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":16,"gherkinStepLine":16,"keywordType":"Outcome","textWithKeyword":"Then the properties popover should be open","stepMatchArguments":[]},{"pwStepLine":17,"gherkinStepLine":17,"keywordType":"Outcome","textWithKeyword":"And the properties popover should sit next to the edge label \"Authorized\"","stepMatchArguments":[{"group":{"start":57,"value":"\"Authorized\"","children":[{"start":58,"value":"Authorized","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":18,"gherkinStepLine":18,"keywordType":"Outcome","textWithKeyword":"And the properties \"Label\" field should show \"Authorized\"","stepMatchArguments":[{"group":{"start":15,"value":"\"Label\"","children":[{"start":16,"value":"Label","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"},{"group":{"start":41,"value":"\"Authorized\"","children":[{"start":42,"value":"Authorized","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":19,"gherkinStepLine":19,"keywordType":"Outcome","textWithKeyword":"And the condition should read as CEL 'status == \"approved\" && role == \"admin\"'","stepMatchArguments":[{"group":{"start":33,"value":"'status == \"approved\" && role == \"admin\"'","children":[{"children":[{"children":[]}]},{"start":34,"value":"status == \"approved\" && role == \"admin\"","children":[{"children":[]}]}]},"parameterTypeName":"string"}]}]},
]; // bdd-data-end