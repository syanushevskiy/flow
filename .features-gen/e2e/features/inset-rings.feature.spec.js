// Generated from: e2e/features/inset-rings.feature
import { test } from "playwright-bdd";

test.describe('Inset ring variant', () => {

  test.beforeEach('Background', async ({ Given, And, page }, testInfo) => { if (testInfo.error) return;
    await Given('the playground is open', null, { page }); 
    await And('the editor iframe is ready', null, { page }); 
  });
  
  test('Inset ring nodes render status tags', async ({ When, Then, And, page }) => { 
    await When('I select the "Inset Ring Workflow" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('I should see at least 1 node with "Completed" text in the editor', null, { page }); 
    await And('I should see at least 1 node with "Attempted" text in the editor', null, { page }); 
  });

  test('Inset ring nodes render status rings', async ({ When, Then, And, page }) => { 
    await When('I select the "Inset Ring Workflow" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('I should see at least 4 status rings in the editor', null, { page }); 
  });

  test('Inset ring nodes do not use overflow visible', async ({ When, Then, And, page }) => { 
    await When('I select the "Inset Ring Workflow" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('no inset ring node should have overflow visible', null, { page }); 
  });

  test('Inset ring SVG stays within node bounds', async ({ When, Then, And, page }) => { 
    await When('I select the "Inset Ring Workflow" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('each inset ring SVG should not extend beyond its node', null, { page }); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('e2e/features/inset-rings.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":11,"pickleLine":11,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":12,"gherkinStepLine":12,"keywordType":"Action","textWithKeyword":"When I select the \"Inset Ring Workflow\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Inset Ring Workflow\"","children":[{"start":14,"value":"Inset Ring Workflow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":13,"gherkinStepLine":13,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":14,"gherkinStepLine":14,"keywordType":"Outcome","textWithKeyword":"Then I should see at least 1 node with \"Completed\" text in the editor","stepMatchArguments":[{"group":{"start":22,"value":"1","children":[]},"parameterTypeName":"int"},{"group":{"start":34,"value":"\"Completed\"","children":[{"start":35,"value":"Completed","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":15,"gherkinStepLine":15,"keywordType":"Outcome","textWithKeyword":"And I should see at least 1 node with \"Attempted\" text in the editor","stepMatchArguments":[{"group":{"start":22,"value":"1","children":[]},"parameterTypeName":"int"},{"group":{"start":34,"value":"\"Attempted\"","children":[{"start":35,"value":"Attempted","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]}]},
  {"pwTestLine":18,"pickleLine":17,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":19,"gherkinStepLine":18,"keywordType":"Action","textWithKeyword":"When I select the \"Inset Ring Workflow\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Inset Ring Workflow\"","children":[{"start":14,"value":"Inset Ring Workflow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":20,"gherkinStepLine":19,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":21,"gherkinStepLine":20,"keywordType":"Outcome","textWithKeyword":"Then I should see at least 4 status rings in the editor","stepMatchArguments":[{"group":{"start":22,"value":"4","children":[]},"parameterTypeName":"int"}]}]},
  {"pwTestLine":24,"pickleLine":22,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":25,"gherkinStepLine":23,"keywordType":"Action","textWithKeyword":"When I select the \"Inset Ring Workflow\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Inset Ring Workflow\"","children":[{"start":14,"value":"Inset Ring Workflow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":26,"gherkinStepLine":24,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":27,"gherkinStepLine":25,"keywordType":"Outcome","textWithKeyword":"Then no inset ring node should have overflow visible","stepMatchArguments":[]}]},
  {"pwTestLine":30,"pickleLine":27,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":31,"gherkinStepLine":28,"keywordType":"Action","textWithKeyword":"When I select the \"Inset Ring Workflow\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Inset Ring Workflow\"","children":[{"start":14,"value":"Inset Ring Workflow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":32,"gherkinStepLine":29,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":33,"gherkinStepLine":30,"keywordType":"Outcome","textWithKeyword":"Then each inset ring SVG should not extend beyond its node","stepMatchArguments":[]}]},
]; // bdd-data-end