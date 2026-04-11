// Generated from: e2e/features/message-validation.feature
import { test } from "playwright-bdd";

test.describe('Host message validation and stability', () => {

  test.beforeEach('Background', async ({ Given, And, page }, testInfo) => { if (testInfo.error) return;
    await Given('the playground is open', null, { page }); 
    await And('the editor iframe is ready', null, { page }); 
  });
  
  test('Editor ignores an unknown message type', async ({ When, Then, And, page }) => { 
    await When('I select the "Workflow with Edges" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor should display 3 nodes', null, { page }); 
    await When('the host posts an unknown message type to the editor', null, { page }); 
    await Then('the editor should display 3 nodes', null, { page }); 
    await And('the editor should not be in edit mode', null, { page }); 
  });

  test('Editor ignores a structurally invalid FLOW_DATA payload', async ({ When, Then, And, page }) => { 
    await When('I select the "Workflow with Edges" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor should display 3 nodes', null, { page }); 
    await When('the host posts a malformed FLOW_DATA message to the editor', null, { page }); 
    await Then('the editor should display 3 nodes', null, { page }); 
  });

  test('Switching between examples fully replaces the flow contents', async ({ When, Then, And, page }) => { 
    await When('I select the "Org Chart" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor should display 5 nodes', null, { page }); 
    await When('I select the "Minimal Single Node" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor should display 1 node', null, { page }); 
    await When('I select the "Workflow with Edges" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor should display 3 nodes', null, { page }); 
    await And('the editor should display 2 edges', null, { page }); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('e2e/features/message-validation.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":11,"pickleLine":11,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":12,"gherkinStepLine":12,"keywordType":"Action","textWithKeyword":"When I select the \"Workflow with Edges\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Workflow with Edges\"","children":[{"start":14,"value":"Workflow with Edges","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":13,"gherkinStepLine":13,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":14,"gherkinStepLine":14,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 3 nodes","stepMatchArguments":[{"group":{"start":26,"value":"3","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":15,"gherkinStepLine":15,"keywordType":"Action","textWithKeyword":"When the host posts an unknown message type to the editor","stepMatchArguments":[]},{"pwStepLine":16,"gherkinStepLine":16,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 3 nodes","stepMatchArguments":[{"group":{"start":26,"value":"3","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":17,"gherkinStepLine":17,"keywordType":"Outcome","textWithKeyword":"And the editor should not be in edit mode","stepMatchArguments":[]}]},
  {"pwTestLine":20,"pickleLine":19,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":21,"gherkinStepLine":20,"keywordType":"Action","textWithKeyword":"When I select the \"Workflow with Edges\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Workflow with Edges\"","children":[{"start":14,"value":"Workflow with Edges","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":22,"gherkinStepLine":21,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":23,"gherkinStepLine":22,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 3 nodes","stepMatchArguments":[{"group":{"start":26,"value":"3","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":24,"gherkinStepLine":23,"keywordType":"Action","textWithKeyword":"When the host posts a malformed FLOW_DATA message to the editor","stepMatchArguments":[]},{"pwStepLine":25,"gherkinStepLine":24,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 3 nodes","stepMatchArguments":[{"group":{"start":26,"value":"3","children":[]},"parameterTypeName":"int"}]}]},
  {"pwTestLine":28,"pickleLine":26,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":29,"gherkinStepLine":27,"keywordType":"Action","textWithKeyword":"When I select the \"Org Chart\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Org Chart\"","children":[{"start":14,"value":"Org Chart","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":30,"gherkinStepLine":28,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":31,"gherkinStepLine":29,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 5 nodes","stepMatchArguments":[{"group":{"start":26,"value":"5","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":32,"gherkinStepLine":30,"keywordType":"Action","textWithKeyword":"When I select the \"Minimal Single Node\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Minimal Single Node\"","children":[{"start":14,"value":"Minimal Single Node","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":33,"gherkinStepLine":31,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":34,"gherkinStepLine":32,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 1 node","stepMatchArguments":[{"group":{"start":26,"value":"1","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":35,"gherkinStepLine":33,"keywordType":"Action","textWithKeyword":"When I select the \"Workflow with Edges\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Workflow with Edges\"","children":[{"start":14,"value":"Workflow with Edges","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":36,"gherkinStepLine":34,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":37,"gherkinStepLine":35,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 3 nodes","stepMatchArguments":[{"group":{"start":26,"value":"3","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":38,"gherkinStepLine":36,"keywordType":"Outcome","textWithKeyword":"And the editor should display 2 edges","stepMatchArguments":[{"group":{"start":26,"value":"2","children":[]},"parameterTypeName":"int"}]}]},
]; // bdd-data-end