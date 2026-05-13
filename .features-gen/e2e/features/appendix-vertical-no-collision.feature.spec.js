// Generated from: e2e/features/appendix-vertical-no-collision.feature
import { test } from "playwright-bdd";

test.describe('Vertical layout reserves horizontal space for the right-side appendix', () => {

  test.beforeEach('Background', async ({ Given, Then, And, page }, testInfo) => { if (testInfo.error) return;
    await Given('the playground is open', null, { page }); 
    await And('the editor iframe is ready', null, { page }); 
    await And('I select the "Complex Workflow" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor should display 20 nodes', null, { page }); 
  });
  
  test('Right-side appendix on "validate" does not overlap any other node', async ({ When, Then, And, page }) => { 
    await When('I click the "Vertical layout" button in the editor canvas', null, { page }); 
    await And('I click the "Appendix" button in the editor toolbar', null, { page }); 
    await Then('the appendix on node "validate" should not overlap any other node', null, { page }); 
  });

  test('Appendix on the ring-bearing "inventory" node clears its outer ring', async ({ When, Then, And, page }) => { 
    await When('I click the "Vertical layout" button in the editor canvas', null, { page }); 
    await And('I click the "Appendix" button in the editor toolbar', null, { page }); 
    await Then('the appendix on node "inventory" should not overlap its outer ring', null, { page }); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('e2e/features/appendix-vertical-no-collision.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":14,"pickleLine":14,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":9,"gherkinStepLine":10,"keywordType":"Context","textWithKeyword":"And I select the \"Complex Workflow\" example from the dropdown","isBg":true,"stepMatchArguments":[{"group":{"start":13,"value":"\"Complex Workflow\"","children":[{"start":14,"value":"Complex Workflow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":10,"gherkinStepLine":11,"keywordType":"Context","textWithKeyword":"And I click the \"Send\" button","isBg":true,"stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":11,"gherkinStepLine":12,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 20 nodes","isBg":true,"stepMatchArguments":[{"group":{"start":26,"value":"20","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":15,"gherkinStepLine":15,"keywordType":"Action","textWithKeyword":"When I click the \"Vertical layout\" button in the editor canvas","stepMatchArguments":[{"group":{"start":12,"value":"\"Vertical layout\"","children":[{"start":13,"value":"Vertical layout","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":16,"gherkinStepLine":16,"keywordType":"Action","textWithKeyword":"And I click the \"Appendix\" button in the editor toolbar","stepMatchArguments":[{"group":{"start":12,"value":"\"Appendix\"","children":[{"start":13,"value":"Appendix","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":17,"gherkinStepLine":17,"keywordType":"Outcome","textWithKeyword":"Then the appendix on node \"validate\" should not overlap any other node","stepMatchArguments":[{"group":{"start":21,"value":"\"validate\"","children":[{"start":22,"value":"validate","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]}]},
  {"pwTestLine":20,"pickleLine":19,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":9,"gherkinStepLine":10,"keywordType":"Context","textWithKeyword":"And I select the \"Complex Workflow\" example from the dropdown","isBg":true,"stepMatchArguments":[{"group":{"start":13,"value":"\"Complex Workflow\"","children":[{"start":14,"value":"Complex Workflow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":10,"gherkinStepLine":11,"keywordType":"Context","textWithKeyword":"And I click the \"Send\" button","isBg":true,"stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":11,"gherkinStepLine":12,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 20 nodes","isBg":true,"stepMatchArguments":[{"group":{"start":26,"value":"20","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":21,"gherkinStepLine":20,"keywordType":"Action","textWithKeyword":"When I click the \"Vertical layout\" button in the editor canvas","stepMatchArguments":[{"group":{"start":12,"value":"\"Vertical layout\"","children":[{"start":13,"value":"Vertical layout","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":22,"gherkinStepLine":21,"keywordType":"Action","textWithKeyword":"And I click the \"Appendix\" button in the editor toolbar","stepMatchArguments":[{"group":{"start":12,"value":"\"Appendix\"","children":[{"start":13,"value":"Appendix","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":23,"gherkinStepLine":22,"keywordType":"Outcome","textWithKeyword":"Then the appendix on node \"inventory\" should not overlap its outer ring","stepMatchArguments":[{"group":{"start":21,"value":"\"inventory\"","children":[{"start":22,"value":"inventory","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]}]},
]; // bdd-data-end