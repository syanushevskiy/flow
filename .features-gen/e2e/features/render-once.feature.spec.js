// Generated from: e2e/features/render-once.feature
import { test } from "playwright-bdd";

test.describe('Nodes mount once at their final geometry (no layout thrash)', () => {

  test.beforeEach('Background', async ({ Given, And, page }, testInfo) => { if (testInfo.error) return;
    await Given('the playground is open', null, { page }); 
    await And('the editor iframe is ready', null, { page }); 
  });
  
  test('A fresh load commits one geometry per node', async ({ When, Then, And, page }) => { 
    await When('I start recording node geometry changes', null, { page }); 
    await And('I select the "Complex Workflow" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor should display 20 nodes', null, { page }); 
    await And('every node should have committed exactly one geometry', null, { page }); 
  });

  test('Switching to another flow commits one geometry per node', async ({ When, Then, And, page }) => { 
    await When('I select the "Workflow with Edges" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor should display 3 nodes', null, { page }); 
    await When('I start recording node geometry changes', null, { page }); 
    await And('I select the "Org Chart" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor should display 5 nodes', null, { page }); 
    await And('every node should have committed exactly one geometry', null, { page }); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('e2e/features/render-once.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":11,"pickleLine":17,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":14,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":15,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":12,"gherkinStepLine":18,"keywordType":"Action","textWithKeyword":"When I start recording node geometry changes","stepMatchArguments":[]},{"pwStepLine":13,"gherkinStepLine":19,"keywordType":"Action","textWithKeyword":"And I select the \"Complex Workflow\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Complex Workflow\"","children":[{"start":14,"value":"Complex Workflow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":14,"gherkinStepLine":20,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":15,"gherkinStepLine":21,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 20 nodes","stepMatchArguments":[{"group":{"start":26,"value":"20","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":16,"gherkinStepLine":22,"keywordType":"Outcome","textWithKeyword":"And every node should have committed exactly one geometry","stepMatchArguments":[]}]},
  {"pwTestLine":19,"pickleLine":24,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":14,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":15,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":20,"gherkinStepLine":25,"keywordType":"Action","textWithKeyword":"When I select the \"Workflow with Edges\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Workflow with Edges\"","children":[{"start":14,"value":"Workflow with Edges","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":21,"gherkinStepLine":26,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":22,"gherkinStepLine":27,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 3 nodes","stepMatchArguments":[{"group":{"start":26,"value":"3","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":23,"gherkinStepLine":28,"keywordType":"Action","textWithKeyword":"When I start recording node geometry changes","stepMatchArguments":[]},{"pwStepLine":24,"gherkinStepLine":29,"keywordType":"Action","textWithKeyword":"And I select the \"Org Chart\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Org Chart\"","children":[{"start":14,"value":"Org Chart","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":25,"gherkinStepLine":30,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":26,"gherkinStepLine":31,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 5 nodes","stepMatchArguments":[{"group":{"start":26,"value":"5","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":27,"gherkinStepLine":32,"keywordType":"Outcome","textWithKeyword":"And every node should have committed exactly one geometry","stepMatchArguments":[]}]},
]; // bdd-data-end