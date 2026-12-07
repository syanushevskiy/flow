// Generated from: e2e/features/node-selection.feature
import { test } from "playwright-bdd";

test.describe('Node selection state', () => {

  test.beforeEach('Background', async ({ Given, And, page }, testInfo) => { if (testInfo.error) return;
    await Given('the playground is open', null, { page }); 
    await And('the editor iframe is ready', null, { page }); 
    await And('I select the "Workflow with Edges" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await And('I click the "Edit mode" button in the editor toolbar', null, { page }); 
  });
  
  test('No node is selected on a freshly loaded flow', async ({ Then, page }) => { 
    await Then('no node should be selected in the editor', null, { page }); 
  });

  test('Clicking a node marks it as selected', async ({ When, Then, page }) => { 
    await When('I click the first node', null, { page }); 
    await Then('exactly 1 node should be selected in the editor', null, { page }); 
  });

  test('Clicking the pane clears the selection', async ({ When, Then, page }) => { 
    await When('I click the first node', null, { page }); 
    await Then('exactly 1 node should be selected in the editor', null, { page }); 
    await When('I click the React Flow pane', null, { page }); 
    await Then('no node should be selected in the editor', null, { page }); 
  });

  test('Clicking a second node moves the selection', async ({ Given, When, Then, page }) => { 
    await Given('the browser window is 1280 by 1000 pixels', null, { page }); 
    await When('I click the first node', null, { page }); 
    await Then('exactly 1 node should be selected in the editor', null, { page }); 
    await When('I click the second node', null, { page }); 
    await Then('exactly 1 node should be selected in the editor', null, { page }); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('e2e/features/node-selection.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":14,"pickleLine":20,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":14,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":15,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":9,"gherkinStepLine":16,"keywordType":"Context","textWithKeyword":"And I select the \"Workflow with Edges\" example from the dropdown","isBg":true,"stepMatchArguments":[{"group":{"start":13,"value":"\"Workflow with Edges\"","children":[{"start":14,"value":"Workflow with Edges","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":10,"gherkinStepLine":17,"keywordType":"Context","textWithKeyword":"And I click the \"Send\" button","isBg":true,"stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":11,"gherkinStepLine":18,"keywordType":"Context","textWithKeyword":"And I click the \"Edit mode\" button in the editor toolbar","isBg":true,"stepMatchArguments":[{"group":{"start":12,"value":"\"Edit mode\"","children":[{"start":13,"value":"Edit mode","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":15,"gherkinStepLine":21,"keywordType":"Outcome","textWithKeyword":"Then no node should be selected in the editor","stepMatchArguments":[]}]},
  {"pwTestLine":18,"pickleLine":23,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":14,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":15,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":9,"gherkinStepLine":16,"keywordType":"Context","textWithKeyword":"And I select the \"Workflow with Edges\" example from the dropdown","isBg":true,"stepMatchArguments":[{"group":{"start":13,"value":"\"Workflow with Edges\"","children":[{"start":14,"value":"Workflow with Edges","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":10,"gherkinStepLine":17,"keywordType":"Context","textWithKeyword":"And I click the \"Send\" button","isBg":true,"stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":11,"gherkinStepLine":18,"keywordType":"Context","textWithKeyword":"And I click the \"Edit mode\" button in the editor toolbar","isBg":true,"stepMatchArguments":[{"group":{"start":12,"value":"\"Edit mode\"","children":[{"start":13,"value":"Edit mode","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":19,"gherkinStepLine":24,"keywordType":"Action","textWithKeyword":"When I click the first node","stepMatchArguments":[]},{"pwStepLine":20,"gherkinStepLine":25,"keywordType":"Outcome","textWithKeyword":"Then exactly 1 node should be selected in the editor","stepMatchArguments":[{"group":{"start":8,"value":"1","children":[]},"parameterTypeName":"int"}]}]},
  {"pwTestLine":23,"pickleLine":27,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":14,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":15,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":9,"gherkinStepLine":16,"keywordType":"Context","textWithKeyword":"And I select the \"Workflow with Edges\" example from the dropdown","isBg":true,"stepMatchArguments":[{"group":{"start":13,"value":"\"Workflow with Edges\"","children":[{"start":14,"value":"Workflow with Edges","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":10,"gherkinStepLine":17,"keywordType":"Context","textWithKeyword":"And I click the \"Send\" button","isBg":true,"stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":11,"gherkinStepLine":18,"keywordType":"Context","textWithKeyword":"And I click the \"Edit mode\" button in the editor toolbar","isBg":true,"stepMatchArguments":[{"group":{"start":12,"value":"\"Edit mode\"","children":[{"start":13,"value":"Edit mode","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":24,"gherkinStepLine":28,"keywordType":"Action","textWithKeyword":"When I click the first node","stepMatchArguments":[]},{"pwStepLine":25,"gherkinStepLine":29,"keywordType":"Outcome","textWithKeyword":"Then exactly 1 node should be selected in the editor","stepMatchArguments":[{"group":{"start":8,"value":"1","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":26,"gherkinStepLine":30,"keywordType":"Action","textWithKeyword":"When I click the React Flow pane","stepMatchArguments":[]},{"pwStepLine":27,"gherkinStepLine":31,"keywordType":"Outcome","textWithKeyword":"Then no node should be selected in the editor","stepMatchArguments":[]}]},
  {"pwTestLine":30,"pickleLine":37,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":14,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":15,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":9,"gherkinStepLine":16,"keywordType":"Context","textWithKeyword":"And I select the \"Workflow with Edges\" example from the dropdown","isBg":true,"stepMatchArguments":[{"group":{"start":13,"value":"\"Workflow with Edges\"","children":[{"start":14,"value":"Workflow with Edges","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":10,"gherkinStepLine":17,"keywordType":"Context","textWithKeyword":"And I click the \"Send\" button","isBg":true,"stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":11,"gherkinStepLine":18,"keywordType":"Context","textWithKeyword":"And I click the \"Edit mode\" button in the editor toolbar","isBg":true,"stepMatchArguments":[{"group":{"start":12,"value":"\"Edit mode\"","children":[{"start":13,"value":"Edit mode","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":31,"gherkinStepLine":38,"keywordType":"Context","textWithKeyword":"Given the browser window is 1280 by 1000 pixels","stepMatchArguments":[{"group":{"start":22,"value":"1280","children":[]},"parameterTypeName":"int"},{"group":{"start":30,"value":"1000","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":32,"gherkinStepLine":39,"keywordType":"Action","textWithKeyword":"When I click the first node","stepMatchArguments":[]},{"pwStepLine":33,"gherkinStepLine":40,"keywordType":"Outcome","textWithKeyword":"Then exactly 1 node should be selected in the editor","stepMatchArguments":[{"group":{"start":8,"value":"1","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":34,"gherkinStepLine":41,"keywordType":"Action","textWithKeyword":"When I click the second node","stepMatchArguments":[]},{"pwStepLine":35,"gherkinStepLine":42,"keywordType":"Outcome","textWithKeyword":"Then exactly 1 node should be selected in the editor","stepMatchArguments":[{"group":{"start":8,"value":"1","children":[]},"parameterTypeName":"int"}]}]},
]; // bdd-data-end