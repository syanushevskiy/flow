// Generated from: e2e/features/progress-wave.feature
import { test } from "playwright-bdd";

test.describe('Progress Wave Animation', () => {

  test.beforeEach('Background', async ({ Given, And, page }, testInfo) => { if (testInfo.error) return;
    await Given('the playground is open', null, { page }); 
    await And('the editor iframe is ready', null, { page }); 
  });
  
  test('Load progress wave workflow with correct node count', async ({ When, Then, And, page }) => { 
    await When('I select the "Progress Wave" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor should display 9 nodes', null, { page }); 
  });

  test('Completed nodes display a status tag', async ({ When, Then, And, page }) => { 
    await When('I select the "Progress Wave" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('I should see 3 nodes with "Completed" text in the editor', null, { page }); 
    await And('I should see 1 node with "Attempted" text in the editor', null, { page }); 
  });

  test('Status rings are rendered around completed and running nodes', async ({ When, Then, And, page }) => { 
    await When('I select the "Progress Wave" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('I should see at least 4 status rings in the editor', null, { page }); 
  });

  test('Progress wave dot travels from start to running node', async ({ When, Then, And, page }) => { 
    await When('I select the "Progress Wave" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('I should see a progress wave with 4 animated segments in the editor', null, { page }); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('e2e/features/progress-wave.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":11,"pickleLine":11,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":12,"gherkinStepLine":12,"keywordType":"Action","textWithKeyword":"When I select the \"Progress Wave\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Progress Wave\"","children":[{"start":14,"value":"Progress Wave","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":13,"gherkinStepLine":13,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":14,"gherkinStepLine":14,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 9 nodes","stepMatchArguments":[{"group":{"start":26,"value":"9","children":[]},"parameterTypeName":"int"}]}]},
  {"pwTestLine":17,"pickleLine":16,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":18,"gherkinStepLine":17,"keywordType":"Action","textWithKeyword":"When I select the \"Progress Wave\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Progress Wave\"","children":[{"start":14,"value":"Progress Wave","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":19,"gherkinStepLine":18,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":20,"gherkinStepLine":19,"keywordType":"Outcome","textWithKeyword":"Then I should see 3 nodes with \"Completed\" text in the editor","stepMatchArguments":[{"group":{"start":13,"value":"3","children":[]},"parameterTypeName":"int"},{"group":{"start":26,"value":"\"Completed\"","children":[{"start":27,"value":"Completed","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":21,"gherkinStepLine":20,"keywordType":"Outcome","textWithKeyword":"And I should see 1 node with \"Attempted\" text in the editor","stepMatchArguments":[{"group":{"start":13,"value":"1","children":[]},"parameterTypeName":"int"},{"group":{"start":25,"value":"\"Attempted\"","children":[{"start":26,"value":"Attempted","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]}]},
  {"pwTestLine":24,"pickleLine":22,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":25,"gherkinStepLine":23,"keywordType":"Action","textWithKeyword":"When I select the \"Progress Wave\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Progress Wave\"","children":[{"start":14,"value":"Progress Wave","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":26,"gherkinStepLine":24,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":27,"gherkinStepLine":25,"keywordType":"Outcome","textWithKeyword":"Then I should see at least 4 status rings in the editor","stepMatchArguments":[{"group":{"start":22,"value":"4","children":[]},"parameterTypeName":"int"}]}]},
  {"pwTestLine":30,"pickleLine":27,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":31,"gherkinStepLine":28,"keywordType":"Action","textWithKeyword":"When I select the \"Progress Wave\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Progress Wave\"","children":[{"start":14,"value":"Progress Wave","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":32,"gherkinStepLine":29,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":33,"gherkinStepLine":30,"keywordType":"Outcome","textWithKeyword":"Then I should see a progress wave with 4 animated segments in the editor","stepMatchArguments":[{"group":{"start":34,"value":"4","children":[]},"parameterTypeName":"int"}]}]},
]; // bdd-data-end