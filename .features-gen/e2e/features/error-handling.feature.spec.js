// Generated from: e2e/features/error-handling.feature
import { test } from "playwright-bdd";

test.describe('Error Handling and Edge Cases', () => {

  test.beforeEach('Background', async ({ Given, And, page }, testInfo) => { if (testInfo.error) return;
    await Given('the playground is open', null, { page }); 
    await And('the editor iframe is ready', null, { page }); 
  });
  
  test('Single node workflow renders without edges', async ({ When, Then, And, page }) => { 
    await When('I select the "Minimal Single Node" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor should display 1 node', null, { page }); 
    await And('the editor should display 0 edges', null, { page }); 
  });

  test('Node deletion in edit mode decreases count', async ({ When, Then, And, page }) => { 
    await When('I select the "Workflow with Edges" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await And('the editor should display 3 nodes', null, { page }); 
    await When('I click the "Edit mode" button in the editor toolbar', null, { page }); 
    await And('I click the close button on the first node', null, { page }); 
    await Then('the editor should display 2 nodes', null, { page }); 
  });

  test('Cancel after delete reverts to original count', async ({ When, Then, And, page }) => { 
    await When('I select the "Workflow with Edges" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await And('the editor should display 3 nodes', null, { page }); 
    await When('I click the "Edit mode" button in the editor toolbar', null, { page }); 
    await And('I click the close button on the first node', null, { page }); 
    await And('the editor should display 2 nodes', null, { page }); 
    await When('I click the "Cancel" button in the editor toolbar', null, { page }); 
    await Then('the editor should display 3 nodes', null, { page }); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('e2e/features/error-handling.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":11,"pickleLine":11,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":12,"gherkinStepLine":12,"keywordType":"Action","textWithKeyword":"When I select the \"Minimal Single Node\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Minimal Single Node\"","children":[{"start":14,"value":"Minimal Single Node","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":13,"gherkinStepLine":13,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":14,"gherkinStepLine":14,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 1 node","stepMatchArguments":[{"group":{"start":26,"value":"1","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":15,"gherkinStepLine":15,"keywordType":"Outcome","textWithKeyword":"And the editor should display 0 edges","stepMatchArguments":[{"group":{"start":26,"value":"0","children":[]},"parameterTypeName":"int"}]}]},
  {"pwTestLine":18,"pickleLine":17,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":19,"gherkinStepLine":18,"keywordType":"Action","textWithKeyword":"When I select the \"Workflow with Edges\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Workflow with Edges\"","children":[{"start":14,"value":"Workflow with Edges","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":20,"gherkinStepLine":19,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":21,"gherkinStepLine":20,"keywordType":"Action","textWithKeyword":"And the editor should display 3 nodes","stepMatchArguments":[{"group":{"start":26,"value":"3","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":22,"gherkinStepLine":21,"keywordType":"Action","textWithKeyword":"When I click the \"Edit mode\" button in the editor toolbar","stepMatchArguments":[{"group":{"start":12,"value":"\"Edit mode\"","children":[{"start":13,"value":"Edit mode","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":23,"gherkinStepLine":22,"keywordType":"Action","textWithKeyword":"And I click the close button on the first node","stepMatchArguments":[]},{"pwStepLine":24,"gherkinStepLine":23,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 2 nodes","stepMatchArguments":[{"group":{"start":26,"value":"2","children":[]},"parameterTypeName":"int"}]}]},
  {"pwTestLine":27,"pickleLine":25,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":28,"gherkinStepLine":26,"keywordType":"Action","textWithKeyword":"When I select the \"Workflow with Edges\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Workflow with Edges\"","children":[{"start":14,"value":"Workflow with Edges","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":29,"gherkinStepLine":27,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":30,"gherkinStepLine":28,"keywordType":"Action","textWithKeyword":"And the editor should display 3 nodes","stepMatchArguments":[{"group":{"start":26,"value":"3","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":31,"gherkinStepLine":29,"keywordType":"Action","textWithKeyword":"When I click the \"Edit mode\" button in the editor toolbar","stepMatchArguments":[{"group":{"start":12,"value":"\"Edit mode\"","children":[{"start":13,"value":"Edit mode","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":32,"gherkinStepLine":30,"keywordType":"Action","textWithKeyword":"And I click the close button on the first node","stepMatchArguments":[]},{"pwStepLine":33,"gherkinStepLine":31,"keywordType":"Action","textWithKeyword":"And the editor should display 2 nodes","stepMatchArguments":[{"group":{"start":26,"value":"2","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":34,"gherkinStepLine":32,"keywordType":"Action","textWithKeyword":"When I click the \"Cancel\" button in the editor toolbar","stepMatchArguments":[{"group":{"start":12,"value":"\"Cancel\"","children":[{"start":13,"value":"Cancel","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":35,"gherkinStepLine":33,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 3 nodes","stepMatchArguments":[{"group":{"start":26,"value":"3","children":[]},"parameterTypeName":"int"}]}]},
]; // bdd-data-end