// Generated from: e2e/features/inset-rings.feature
import { test } from "playwright-bdd";

test.describe('Inset ring variant', () => {

  test.beforeEach('Background', async ({ Given, And, page }, testInfo) => { if (testInfo.error) return;
    await Given('the playground is open', null, { page }); 
    await And('the editor iframe is ready', null, { page }); 
  });
  
  test('Inset ring nodes render status tags', async ({ When, Then, And, page }) => { 
    await When('I select the "Progress Wave (Hierarchy)" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('I should see at least 1 node with "Completed" text in the editor', null, { page }); 
    await And('I should see at least 1 node with "Attempted" text in the editor', null, { page }); 
  });

  test('Inset ring nodes render status rings', async ({ When, Then, And, page }) => { 
    await When('I select the "Progress Wave (Hierarchy)" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('I should see at least 4 status rings in the editor', null, { page }); 
  });

  test('Inset ring nodes do not use overflow visible', async ({ When, Then, And, page }) => { 
    await When('I select the "Progress Wave (Hierarchy)" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('no inset ring node should have overflow visible', null, { page }); 
  });

  test('An inset ring stays within its node', async ({ When, Then, And, page }) => { 
    await When('I select the "Progress Wave (Hierarchy)" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('each inset ring should not extend beyond its node', null, { page }); 
  });

  test('An inset ring sits symmetrically on the node\'s border', async ({ When, Then, And, page }) => { 
    await When('I select the "Progress Wave (Hierarchy)" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('each inset ring should cover its node\'s border on every side', null, { page }); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('e2e/features/inset-rings.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":11,"pickleLine":13,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":10,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":11,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":12,"gherkinStepLine":14,"keywordType":"Action","textWithKeyword":"When I select the \"Progress Wave (Hierarchy)\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Progress Wave (Hierarchy)\"","children":[{"start":14,"value":"Progress Wave (Hierarchy)","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":13,"gherkinStepLine":15,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":14,"gherkinStepLine":16,"keywordType":"Outcome","textWithKeyword":"Then I should see at least 1 node with \"Completed\" text in the editor","stepMatchArguments":[{"group":{"start":22,"value":"1","children":[]},"parameterTypeName":"int"},{"group":{"start":34,"value":"\"Completed\"","children":[{"start":35,"value":"Completed","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":15,"gherkinStepLine":17,"keywordType":"Outcome","textWithKeyword":"And I should see at least 1 node with \"Attempted\" text in the editor","stepMatchArguments":[{"group":{"start":22,"value":"1","children":[]},"parameterTypeName":"int"},{"group":{"start":34,"value":"\"Attempted\"","children":[{"start":35,"value":"Attempted","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]}]},
  {"pwTestLine":18,"pickleLine":19,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":10,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":11,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":19,"gherkinStepLine":20,"keywordType":"Action","textWithKeyword":"When I select the \"Progress Wave (Hierarchy)\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Progress Wave (Hierarchy)\"","children":[{"start":14,"value":"Progress Wave (Hierarchy)","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":20,"gherkinStepLine":21,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":21,"gherkinStepLine":22,"keywordType":"Outcome","textWithKeyword":"Then I should see at least 4 status rings in the editor","stepMatchArguments":[{"group":{"start":22,"value":"4","children":[]},"parameterTypeName":"int"}]}]},
  {"pwTestLine":24,"pickleLine":24,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":10,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":11,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":25,"gherkinStepLine":25,"keywordType":"Action","textWithKeyword":"When I select the \"Progress Wave (Hierarchy)\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Progress Wave (Hierarchy)\"","children":[{"start":14,"value":"Progress Wave (Hierarchy)","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":26,"gherkinStepLine":26,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":27,"gherkinStepLine":27,"keywordType":"Outcome","textWithKeyword":"Then no inset ring node should have overflow visible","stepMatchArguments":[]}]},
  {"pwTestLine":30,"pickleLine":29,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":10,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":11,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":31,"gherkinStepLine":30,"keywordType":"Action","textWithKeyword":"When I select the \"Progress Wave (Hierarchy)\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Progress Wave (Hierarchy)\"","children":[{"start":14,"value":"Progress Wave (Hierarchy)","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":32,"gherkinStepLine":31,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":33,"gherkinStepLine":32,"keywordType":"Outcome","textWithKeyword":"Then each inset ring should not extend beyond its node","stepMatchArguments":[]}]},
  {"pwTestLine":36,"pickleLine":34,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":10,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":11,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":37,"gherkinStepLine":36,"keywordType":"Action","textWithKeyword":"When I select the \"Progress Wave (Hierarchy)\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Progress Wave (Hierarchy)\"","children":[{"start":14,"value":"Progress Wave (Hierarchy)","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":38,"gherkinStepLine":37,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":39,"gherkinStepLine":38,"keywordType":"Outcome","textWithKeyword":"Then each inset ring should cover its node's border on every side","stepMatchArguments":[]}]},
]; // bdd-data-end