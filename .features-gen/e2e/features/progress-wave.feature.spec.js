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

  test('Progress wave takes the ring-bearing branch on a diamond', async ({ When, Then, And, page }) => { 
    await When('I select the "Progress Wave" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the progress wave should run on edge "e1"', null, { page }); 
    await And('the progress wave should run on edge "e2b"', null, { page }); 
    await And('the progress wave should run on edge "e3b"', null, { page }); 
    await And('the progress wave should run on edge "e4b"', null, { page }); 
    await And('the progress wave should NOT run on edge "e2a"', null, { page }); 
    await And('the progress wave should NOT run on edge "e3a"', null, { page }); 
    await And('the progress wave should NOT run on edge "e4a"', null, { page }); 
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
  {"pwTestLine":17,"pickleLine":16,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":18,"gherkinStepLine":20,"keywordType":"Action","textWithKeyword":"When I select the \"Progress Wave\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Progress Wave\"","children":[{"start":14,"value":"Progress Wave","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":19,"gherkinStepLine":21,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":20,"gherkinStepLine":22,"keywordType":"Outcome","textWithKeyword":"Then I should see 3 nodes with \"Completed\" text in the editor","stepMatchArguments":[{"group":{"start":13,"value":"3","children":[]},"parameterTypeName":"int"},{"group":{"start":26,"value":"\"Completed\"","children":[{"start":27,"value":"Completed","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":21,"gherkinStepLine":23,"keywordType":"Outcome","textWithKeyword":"And I should see 1 node with \"Attempted\" text in the editor","stepMatchArguments":[{"group":{"start":13,"value":"1","children":[]},"parameterTypeName":"int"},{"group":{"start":25,"value":"\"Attempted\"","children":[{"start":26,"value":"Attempted","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]}]},
  {"pwTestLine":24,"pickleLine":25,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":25,"gherkinStepLine":26,"keywordType":"Action","textWithKeyword":"When I select the \"Progress Wave\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Progress Wave\"","children":[{"start":14,"value":"Progress Wave","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":26,"gherkinStepLine":27,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":27,"gherkinStepLine":28,"keywordType":"Outcome","textWithKeyword":"Then I should see at least 4 status rings in the editor","stepMatchArguments":[{"group":{"start":22,"value":"4","children":[]},"parameterTypeName":"int"}]}]},
  {"pwTestLine":30,"pickleLine":30,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":31,"gherkinStepLine":31,"keywordType":"Action","textWithKeyword":"When I select the \"Progress Wave\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Progress Wave\"","children":[{"start":14,"value":"Progress Wave","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":32,"gherkinStepLine":32,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":33,"gherkinStepLine":33,"keywordType":"Outcome","textWithKeyword":"Then I should see a progress wave with 4 animated segments in the editor","stepMatchArguments":[{"group":{"start":34,"value":"4","children":[]},"parameterTypeName":"int"}]}]},
  {"pwTestLine":36,"pickleLine":35,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":37,"gherkinStepLine":41,"keywordType":"Action","textWithKeyword":"When I select the \"Progress Wave\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Progress Wave\"","children":[{"start":14,"value":"Progress Wave","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":38,"gherkinStepLine":42,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":39,"gherkinStepLine":43,"keywordType":"Outcome","textWithKeyword":"Then the progress wave should run on edge \"e1\"","stepMatchArguments":[{"group":{"start":37,"value":"\"e1\"","children":[{"start":38,"value":"e1","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":40,"gherkinStepLine":44,"keywordType":"Outcome","textWithKeyword":"And the progress wave should run on edge \"e2b\"","stepMatchArguments":[{"group":{"start":37,"value":"\"e2b\"","children":[{"start":38,"value":"e2b","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":41,"gherkinStepLine":45,"keywordType":"Outcome","textWithKeyword":"And the progress wave should run on edge \"e3b\"","stepMatchArguments":[{"group":{"start":37,"value":"\"e3b\"","children":[{"start":38,"value":"e3b","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":42,"gherkinStepLine":46,"keywordType":"Outcome","textWithKeyword":"And the progress wave should run on edge \"e4b\"","stepMatchArguments":[{"group":{"start":37,"value":"\"e4b\"","children":[{"start":38,"value":"e4b","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":43,"gherkinStepLine":47,"keywordType":"Outcome","textWithKeyword":"And the progress wave should NOT run on edge \"e2a\"","stepMatchArguments":[{"group":{"start":41,"value":"\"e2a\"","children":[{"start":42,"value":"e2a","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":44,"gherkinStepLine":48,"keywordType":"Outcome","textWithKeyword":"And the progress wave should NOT run on edge \"e3a\"","stepMatchArguments":[{"group":{"start":41,"value":"\"e3a\"","children":[{"start":42,"value":"e3a","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":45,"gherkinStepLine":49,"keywordType":"Outcome","textWithKeyword":"And the progress wave should NOT run on edge \"e4a\"","stepMatchArguments":[{"group":{"start":41,"value":"\"e4a\"","children":[{"start":42,"value":"e4a","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]}]},
]; // bdd-data-end