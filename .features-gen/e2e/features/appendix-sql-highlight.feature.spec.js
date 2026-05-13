// Generated from: e2e/features/appendix-sql-highlight.feature
import { test } from "playwright-bdd";

test.describe('SQL appendix rows render syntax-highlighted tokens', () => {

  test.beforeEach('Background', async ({ Given, And, page }, testInfo) => { if (testInfo.error) return;
    await Given('the playground is open', null, { page }); 
    await And('the editor iframe is ready', null, { page }); 
    await And('I select the "Complex Workflow" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
  });
  
  test('Toggling Appendix on renders SQL with keyword spans', async ({ When, Then, And, page }) => { 
    await When('I click the "Appendix" button in the editor toolbar', null, { page }); 
    await Then('the editor should render at least one SQL appendix block', null, { page }); 
    await And('the editor should render at least one SQL keyword token', null, { page }); 
  });

  test('SQL appendix preserves newlines (multi-line query)', async ({ When, Then, page }) => { 
    await When('I click the "Appendix" button in the editor toolbar', null, { page }); 
    await Then('a SQL appendix block should contain multiple lines', null, { page }); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('e2e/features/appendix-sql-highlight.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":13,"pickleLine":14,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":10,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":9,"gherkinStepLine":11,"keywordType":"Context","textWithKeyword":"And I select the \"Complex Workflow\" example from the dropdown","isBg":true,"stepMatchArguments":[{"group":{"start":13,"value":"\"Complex Workflow\"","children":[{"start":14,"value":"Complex Workflow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":10,"gherkinStepLine":12,"keywordType":"Context","textWithKeyword":"And I click the \"Send\" button","isBg":true,"stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":14,"gherkinStepLine":15,"keywordType":"Action","textWithKeyword":"When I click the \"Appendix\" button in the editor toolbar","stepMatchArguments":[{"group":{"start":12,"value":"\"Appendix\"","children":[{"start":13,"value":"Appendix","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":15,"gherkinStepLine":16,"keywordType":"Outcome","textWithKeyword":"Then the editor should render at least one SQL appendix block","stepMatchArguments":[]},{"pwStepLine":16,"gherkinStepLine":17,"keywordType":"Outcome","textWithKeyword":"And the editor should render at least one SQL keyword token","stepMatchArguments":[]}]},
  {"pwTestLine":19,"pickleLine":19,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":10,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":9,"gherkinStepLine":11,"keywordType":"Context","textWithKeyword":"And I select the \"Complex Workflow\" example from the dropdown","isBg":true,"stepMatchArguments":[{"group":{"start":13,"value":"\"Complex Workflow\"","children":[{"start":14,"value":"Complex Workflow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":10,"gherkinStepLine":12,"keywordType":"Context","textWithKeyword":"And I click the \"Send\" button","isBg":true,"stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":20,"gherkinStepLine":20,"keywordType":"Action","textWithKeyword":"When I click the \"Appendix\" button in the editor toolbar","stepMatchArguments":[{"group":{"start":12,"value":"\"Appendix\"","children":[{"start":13,"value":"Appendix","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":21,"gherkinStepLine":21,"keywordType":"Outcome","textWithKeyword":"Then a SQL appendix block should contain multiple lines","stepMatchArguments":[]}]},
]; // bdd-data-end