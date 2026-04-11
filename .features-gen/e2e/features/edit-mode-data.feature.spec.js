// Generated from: e2e/features/edit-mode-data.feature
import { test } from "playwright-bdd";

test.describe('Edit mode data preservation', () => {

  test.beforeEach('Background', async ({ Given, And, page }, testInfo) => { if (testInfo.error) return;
    await Given('the playground is open', null, { page }); 
    await And('the editor iframe is ready', null, { page }); 
  });
  
  test('Cancelling an edit restores the original node count', async ({ When, Then, And, page }) => { 
    await When('I select the "Workflow with Edges" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor should display 3 nodes', null, { page }); 
    await When('I click the "Edit mode" button in the editor toolbar', null, { page }); 
    await And('I click the close button on the first node', null, { page }); 
    await Then('the editor should display 2 nodes', null, { page }); 
    await When('I click the "Cancel" button in the editor toolbar', null, { page }); 
    await Then('the editor should not be in edit mode', null, { page }); 
    await And('the editor should display 3 nodes', null, { page }); 
  });

  test('Saving an edit keeps the changes and emits FLOW_DATA_SAVED', async ({ When, Then, And, page }) => { 
    await When('I select the "Workflow with Edges" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor should display 3 nodes', null, { page }); 
    await When('I click the "Edit mode" button in the editor toolbar', null, { page }); 
    await And('I click the close button on the first node', null, { page }); 
    await Then('the editor should display 2 nodes', null, { page }); 
    await When('I click the "Save" button in the editor toolbar', null, { page }); 
    await Then('the editor should not be in edit mode', null, { page }); 
    await And('the editor should display 2 nodes', null, { page }); 
    await And('the host should receive a "FLOW_DATA_SAVED" event', null, { page }); 
  });

  test('Adding a node in edit mode and cancelling reverts the addition', async ({ When, Then, And, page }) => { 
    await When('I select the "Workflow with Edges" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor should display 3 nodes', null, { page }); 
    await When('I click the "Edit mode" button in the editor toolbar', null, { page }); 
    await And('I click the "Add node" button in the editor toolbar', null, { page }); 
    await Then('the editor should display 4 nodes', null, { page }); 
    await When('I click the "Cancel" button in the editor toolbar', null, { page }); 
    await Then('the editor should display 3 nodes', null, { page }); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('e2e/features/edit-mode-data.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":11,"pickleLine":11,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":12,"gherkinStepLine":12,"keywordType":"Action","textWithKeyword":"When I select the \"Workflow with Edges\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Workflow with Edges\"","children":[{"start":14,"value":"Workflow with Edges","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":13,"gherkinStepLine":13,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":14,"gherkinStepLine":14,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 3 nodes","stepMatchArguments":[{"group":{"start":26,"value":"3","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":15,"gherkinStepLine":15,"keywordType":"Action","textWithKeyword":"When I click the \"Edit mode\" button in the editor toolbar","stepMatchArguments":[{"group":{"start":12,"value":"\"Edit mode\"","children":[{"start":13,"value":"Edit mode","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":16,"gherkinStepLine":16,"keywordType":"Action","textWithKeyword":"And I click the close button on the first node","stepMatchArguments":[]},{"pwStepLine":17,"gherkinStepLine":17,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 2 nodes","stepMatchArguments":[{"group":{"start":26,"value":"2","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":18,"gherkinStepLine":18,"keywordType":"Action","textWithKeyword":"When I click the \"Cancel\" button in the editor toolbar","stepMatchArguments":[{"group":{"start":12,"value":"\"Cancel\"","children":[{"start":13,"value":"Cancel","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":19,"gherkinStepLine":19,"keywordType":"Outcome","textWithKeyword":"Then the editor should not be in edit mode","stepMatchArguments":[]},{"pwStepLine":20,"gherkinStepLine":20,"keywordType":"Outcome","textWithKeyword":"And the editor should display 3 nodes","stepMatchArguments":[{"group":{"start":26,"value":"3","children":[]},"parameterTypeName":"int"}]}]},
  {"pwTestLine":23,"pickleLine":22,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":24,"gherkinStepLine":23,"keywordType":"Action","textWithKeyword":"When I select the \"Workflow with Edges\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Workflow with Edges\"","children":[{"start":14,"value":"Workflow with Edges","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":25,"gherkinStepLine":24,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":26,"gherkinStepLine":25,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 3 nodes","stepMatchArguments":[{"group":{"start":26,"value":"3","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":27,"gherkinStepLine":26,"keywordType":"Action","textWithKeyword":"When I click the \"Edit mode\" button in the editor toolbar","stepMatchArguments":[{"group":{"start":12,"value":"\"Edit mode\"","children":[{"start":13,"value":"Edit mode","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":28,"gherkinStepLine":27,"keywordType":"Action","textWithKeyword":"And I click the close button on the first node","stepMatchArguments":[]},{"pwStepLine":29,"gherkinStepLine":28,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 2 nodes","stepMatchArguments":[{"group":{"start":26,"value":"2","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":30,"gherkinStepLine":29,"keywordType":"Action","textWithKeyword":"When I click the \"Save\" button in the editor toolbar","stepMatchArguments":[{"group":{"start":12,"value":"\"Save\"","children":[{"start":13,"value":"Save","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":31,"gherkinStepLine":30,"keywordType":"Outcome","textWithKeyword":"Then the editor should not be in edit mode","stepMatchArguments":[]},{"pwStepLine":32,"gherkinStepLine":31,"keywordType":"Outcome","textWithKeyword":"And the editor should display 2 nodes","stepMatchArguments":[{"group":{"start":26,"value":"2","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":33,"gherkinStepLine":32,"keywordType":"Outcome","textWithKeyword":"And the host should receive a \"FLOW_DATA_SAVED\" event","stepMatchArguments":[{"group":{"start":26,"value":"\"FLOW_DATA_SAVED\"","children":[{"start":27,"value":"FLOW_DATA_SAVED","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]}]},
  {"pwTestLine":36,"pickleLine":34,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":37,"gherkinStepLine":35,"keywordType":"Action","textWithKeyword":"When I select the \"Workflow with Edges\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Workflow with Edges\"","children":[{"start":14,"value":"Workflow with Edges","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":38,"gherkinStepLine":36,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":39,"gherkinStepLine":37,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 3 nodes","stepMatchArguments":[{"group":{"start":26,"value":"3","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":40,"gherkinStepLine":38,"keywordType":"Action","textWithKeyword":"When I click the \"Edit mode\" button in the editor toolbar","stepMatchArguments":[{"group":{"start":12,"value":"\"Edit mode\"","children":[{"start":13,"value":"Edit mode","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":41,"gherkinStepLine":39,"keywordType":"Action","textWithKeyword":"And I click the \"Add node\" button in the editor toolbar","stepMatchArguments":[{"group":{"start":12,"value":"\"Add node\"","children":[{"start":13,"value":"Add node","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":42,"gherkinStepLine":40,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 4 nodes","stepMatchArguments":[{"group":{"start":26,"value":"4","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":43,"gherkinStepLine":41,"keywordType":"Action","textWithKeyword":"When I click the \"Cancel\" button in the editor toolbar","stepMatchArguments":[{"group":{"start":12,"value":"\"Cancel\"","children":[{"start":13,"value":"Cancel","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":44,"gherkinStepLine":42,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 3 nodes","stepMatchArguments":[{"group":{"start":26,"value":"3","children":[]},"parameterTypeName":"int"}]}]},
]; // bdd-data-end