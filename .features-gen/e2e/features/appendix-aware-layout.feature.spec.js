// Generated from: e2e/features/appendix-aware-layout.feature
import { test } from "playwright-bdd";

test.describe('Appendix-aware layout (pre-reserved space, Option D)', () => {

  test.beforeEach('Background', async ({ Given, And, page }, testInfo) => { if (testInfo.error) return;
    await Given('the playground is open', null, { page }); 
    await And('the editor iframe is ready', null, { page }); 
    await And('I select the "Complex Workflow" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
  });
  
  test('Toggling global Appendix on keeps node positions unchanged', async ({ When, Then, And, page }) => { 
    await When('I capture the position of the appendix demo node as "before"', null, { page }); 
    await And('I click the "Appendix" button in the editor toolbar', null, { page }); 
    await Then('the position of the appendix demo node should equal "before"', null, { page }); 
  });

  test('Toggling Appendix off keeps node positions unchanged', async ({ When, Then, And, page }) => { 
    await When('I click the "Appendix" button in the editor toolbar', null, { page }); 
    await And('I capture the position of the appendix demo node as "appendix-on"', null, { page }); 
    await When('I click the "Appendix" button in the editor toolbar', null, { page }); 
    await Then('the position of the appendix demo node should equal "appendix-on"', null, { page }); 
  });

  test('Appendix actually renders when toggled on', async ({ When, Then, page }) => { 
    await Then('no node appendix should be visible', null, { page }); 
    await When('I click the "Appendix" button in the editor toolbar', null, { page }); 
    await Then('there should be at least 3 node appendices', null, { page }); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('e2e/features/appendix-aware-layout.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":13,"pickleLine":21,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":16,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":17,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":9,"gherkinStepLine":18,"keywordType":"Context","textWithKeyword":"And I select the \"Complex Workflow\" example from the dropdown","isBg":true,"stepMatchArguments":[{"group":{"start":13,"value":"\"Complex Workflow\"","children":[{"start":14,"value":"Complex Workflow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":10,"gherkinStepLine":19,"keywordType":"Context","textWithKeyword":"And I click the \"Send\" button","isBg":true,"stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":14,"gherkinStepLine":22,"keywordType":"Action","textWithKeyword":"When I capture the position of the appendix demo node as \"before\"","stepMatchArguments":[{"group":{"start":52,"value":"\"before\"","children":[{"start":53,"value":"before","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":15,"gherkinStepLine":23,"keywordType":"Action","textWithKeyword":"And I click the \"Appendix\" button in the editor toolbar","stepMatchArguments":[{"group":{"start":12,"value":"\"Appendix\"","children":[{"start":13,"value":"Appendix","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":16,"gherkinStepLine":24,"keywordType":"Outcome","textWithKeyword":"Then the position of the appendix demo node should equal \"before\"","stepMatchArguments":[{"group":{"start":52,"value":"\"before\"","children":[{"start":53,"value":"before","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]}]},
  {"pwTestLine":19,"pickleLine":26,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":16,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":17,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":9,"gherkinStepLine":18,"keywordType":"Context","textWithKeyword":"And I select the \"Complex Workflow\" example from the dropdown","isBg":true,"stepMatchArguments":[{"group":{"start":13,"value":"\"Complex Workflow\"","children":[{"start":14,"value":"Complex Workflow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":10,"gherkinStepLine":19,"keywordType":"Context","textWithKeyword":"And I click the \"Send\" button","isBg":true,"stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":20,"gherkinStepLine":27,"keywordType":"Action","textWithKeyword":"When I click the \"Appendix\" button in the editor toolbar","stepMatchArguments":[{"group":{"start":12,"value":"\"Appendix\"","children":[{"start":13,"value":"Appendix","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":21,"gherkinStepLine":28,"keywordType":"Action","textWithKeyword":"And I capture the position of the appendix demo node as \"appendix-on\"","stepMatchArguments":[{"group":{"start":52,"value":"\"appendix-on\"","children":[{"start":53,"value":"appendix-on","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":22,"gherkinStepLine":29,"keywordType":"Action","textWithKeyword":"When I click the \"Appendix\" button in the editor toolbar","stepMatchArguments":[{"group":{"start":12,"value":"\"Appendix\"","children":[{"start":13,"value":"Appendix","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":23,"gherkinStepLine":30,"keywordType":"Outcome","textWithKeyword":"Then the position of the appendix demo node should equal \"appendix-on\"","stepMatchArguments":[{"group":{"start":52,"value":"\"appendix-on\"","children":[{"start":53,"value":"appendix-on","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]}]},
  {"pwTestLine":26,"pickleLine":32,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":16,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":17,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":9,"gherkinStepLine":18,"keywordType":"Context","textWithKeyword":"And I select the \"Complex Workflow\" example from the dropdown","isBg":true,"stepMatchArguments":[{"group":{"start":13,"value":"\"Complex Workflow\"","children":[{"start":14,"value":"Complex Workflow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":10,"gherkinStepLine":19,"keywordType":"Context","textWithKeyword":"And I click the \"Send\" button","isBg":true,"stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":27,"gherkinStepLine":33,"keywordType":"Outcome","textWithKeyword":"Then no node appendix should be visible","stepMatchArguments":[]},{"pwStepLine":28,"gherkinStepLine":34,"keywordType":"Action","textWithKeyword":"When I click the \"Appendix\" button in the editor toolbar","stepMatchArguments":[{"group":{"start":12,"value":"\"Appendix\"","children":[{"start":13,"value":"Appendix","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":29,"gherkinStepLine":35,"keywordType":"Outcome","textWithKeyword":"Then there should be at least 3 node appendices","stepMatchArguments":[{"group":{"start":25,"value":"3","children":[]},"parameterTypeName":"int"}]}]},
]; // bdd-data-end