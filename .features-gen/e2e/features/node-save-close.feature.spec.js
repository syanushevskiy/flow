// Generated from: e2e/features/node-save-close.feature
import { test } from "playwright-bdd";

test.describe('Saving a node closes its properties form', () => {

  test.beforeEach('Background', async ({ Given, And, page }, testInfo) => { if (testInfo.error) return;
    await Given('the playground is open', null, { page }); 
    await And('the editor iframe is ready', null, { page }); 
    await And('I select the "Workflow with Edges" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await And('I click the "Edit mode" button in the editor toolbar', null, { page }); 
  });
  
  test('Saving a node closes the properties form', async ({ When, Then, And, page }) => { 
    await When('I click the first node', null, { page }); 
    await Then('the properties popover should be open', null, { page }); 
    await When('I set the node Title field to "Renamed Node"', null, { page }); 
    await And('I save the node properties', null, { page }); 
    await Then('the properties popover should be closed', null, { page }); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('e2e/features/node-save-close.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":14,"pickleLine":15,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":10,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":9,"gherkinStepLine":11,"keywordType":"Context","textWithKeyword":"And I select the \"Workflow with Edges\" example from the dropdown","isBg":true,"stepMatchArguments":[{"group":{"start":13,"value":"\"Workflow with Edges\"","children":[{"start":14,"value":"Workflow with Edges","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":10,"gherkinStepLine":12,"keywordType":"Context","textWithKeyword":"And I click the \"Send\" button","isBg":true,"stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":11,"gherkinStepLine":13,"keywordType":"Context","textWithKeyword":"And I click the \"Edit mode\" button in the editor toolbar","isBg":true,"stepMatchArguments":[{"group":{"start":12,"value":"\"Edit mode\"","children":[{"start":13,"value":"Edit mode","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":15,"gherkinStepLine":16,"keywordType":"Action","textWithKeyword":"When I click the first node","stepMatchArguments":[]},{"pwStepLine":16,"gherkinStepLine":17,"keywordType":"Outcome","textWithKeyword":"Then the properties popover should be open","stepMatchArguments":[]},{"pwStepLine":17,"gherkinStepLine":18,"keywordType":"Action","textWithKeyword":"When I set the node Title field to \"Renamed Node\"","stepMatchArguments":[{"group":{"start":30,"value":"\"Renamed Node\"","children":[{"start":31,"value":"Renamed Node","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":18,"gherkinStepLine":19,"keywordType":"Action","textWithKeyword":"And I save the node properties","stepMatchArguments":[]},{"pwStepLine":19,"gherkinStepLine":20,"keywordType":"Outcome","textWithKeyword":"Then the properties popover should be closed","stepMatchArguments":[]}]},
]; // bdd-data-end