// Generated from: e2e/features/ring-type-picker.feature
import { test } from "playwright-bdd";

test.describe('Ring-type picker (global override)', () => {

  test.beforeEach('Background', async ({ Given, And, page }, testInfo) => { if (testInfo.error) return;
    await Given('the playground is open', null, { page }); 
    await And('the editor iframe is ready', null, { page }); 
  });
  
  test('Picker defaults reflect the loaded config (Complex Workflow → inset baseline)', async ({ When, Then, And, page }) => { 
    await When('I select the "Complex Workflow" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the ring-type picker shows "inset"', null, { page }); 
  });

  test('Flipping the picker to outer expands the ring outside the body', async ({ When, Then, And, page }) => { 
    await When('I select the "Complex Workflow" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await And('I choose "outer" in the ring-type picker', null, { page }); 
    await Then('the status rings should stand clear of their nodes', null, { page }); 
    await When('I choose "inset" in the ring-type picker', null, { page }); 
    await Then('the status rings should lie on the edges of their nodes', null, { page }); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('e2e/features/ring-type-picker.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":11,"pickleLine":12,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":10,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":12,"gherkinStepLine":13,"keywordType":"Action","textWithKeyword":"When I select the \"Complex Workflow\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Complex Workflow\"","children":[{"start":14,"value":"Complex Workflow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":13,"gherkinStepLine":14,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":14,"gherkinStepLine":15,"keywordType":"Outcome","textWithKeyword":"Then the ring-type picker shows \"inset\"","stepMatchArguments":[{"group":{"start":28,"value":"inset","children":[]}}]}]},
  {"pwTestLine":17,"pickleLine":17,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":10,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":18,"gherkinStepLine":18,"keywordType":"Action","textWithKeyword":"When I select the \"Complex Workflow\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Complex Workflow\"","children":[{"start":14,"value":"Complex Workflow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":19,"gherkinStepLine":19,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":20,"gherkinStepLine":20,"keywordType":"Action","textWithKeyword":"And I choose \"outer\" in the ring-type picker","stepMatchArguments":[{"group":{"start":10,"value":"outer","children":[]}}]},{"pwStepLine":21,"gherkinStepLine":21,"keywordType":"Outcome","textWithKeyword":"Then the status rings should stand clear of their nodes","stepMatchArguments":[]},{"pwStepLine":22,"gherkinStepLine":22,"keywordType":"Action","textWithKeyword":"When I choose \"inset\" in the ring-type picker","stepMatchArguments":[{"group":{"start":10,"value":"inset","children":[]}}]},{"pwStepLine":23,"gherkinStepLine":23,"keywordType":"Outcome","textWithKeyword":"Then the status rings should lie on the edges of their nodes","stepMatchArguments":[]}]},
]; // bdd-data-end