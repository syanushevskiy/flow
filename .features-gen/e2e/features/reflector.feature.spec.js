// Generated from: e2e/features/reflector.feature
import { test } from "playwright-bdd";

test.describe('Reflector Example', () => {

  test.beforeEach('Background', async ({ Given, And, page }, testInfo) => { if (testInfo.error) return;
    await Given('the playground is open', null, { page }); 
    await And('the editor iframe is ready', null, { page }); 
    await And('I am recording console messages', null, { page }); 
  });
  
  test('Unknown node types render as regular nodes', async ({ When, Then, And, page }) => { 
    await When('I select the "Reflector" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor should display 2 nodes', null, { page }); 
    await And('the node titled "Extract Audit Logs" should be visible', null, { page }); 
    await And('the node titled "Extract Transfer Files" should be visible', null, { page }); 
    await And('every node should render with the regular node chrome', null, { page }); 
  });

  test('A dangling edge is ignored and a console warning is logged', async ({ When, Then, And, page }) => { 
    await When('I select the "Reflector" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor should display 2 nodes', null, { page }); 
    await And('the editor should display 1 edge', null, { page }); 
    await And('a console warning containing "Ignoring edge" should be logged', null, { page }); 
    await And('a console warning containing "Stop" should be logged', null, { page }); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('e2e/features/reflector.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":12,"pickleLine":12,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":9,"gherkinStepLine":10,"keywordType":"Context","textWithKeyword":"And I am recording console messages","isBg":true,"stepMatchArguments":[]},{"pwStepLine":13,"gherkinStepLine":13,"keywordType":"Action","textWithKeyword":"When I select the \"Reflector\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Reflector\"","children":[{"start":14,"value":"Reflector","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":14,"gherkinStepLine":14,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":15,"gherkinStepLine":15,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 2 nodes","stepMatchArguments":[{"group":{"start":26,"value":"2","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":16,"gherkinStepLine":16,"keywordType":"Outcome","textWithKeyword":"And the node titled \"Extract Audit Logs\" should be visible","stepMatchArguments":[{"group":{"start":16,"value":"\"Extract Audit Logs\"","children":[{"start":17,"value":"Extract Audit Logs","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":17,"gherkinStepLine":17,"keywordType":"Outcome","textWithKeyword":"And the node titled \"Extract Transfer Files\" should be visible","stepMatchArguments":[{"group":{"start":16,"value":"\"Extract Transfer Files\"","children":[{"start":17,"value":"Extract Transfer Files","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":18,"gherkinStepLine":18,"keywordType":"Outcome","textWithKeyword":"And every node should render with the regular node chrome","stepMatchArguments":[]}]},
  {"pwTestLine":21,"pickleLine":20,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":9,"gherkinStepLine":10,"keywordType":"Context","textWithKeyword":"And I am recording console messages","isBg":true,"stepMatchArguments":[]},{"pwStepLine":22,"gherkinStepLine":21,"keywordType":"Action","textWithKeyword":"When I select the \"Reflector\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Reflector\"","children":[{"start":14,"value":"Reflector","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":23,"gherkinStepLine":22,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":24,"gherkinStepLine":23,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 2 nodes","stepMatchArguments":[{"group":{"start":26,"value":"2","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":25,"gherkinStepLine":24,"keywordType":"Outcome","textWithKeyword":"And the editor should display 1 edge","stepMatchArguments":[{"group":{"start":26,"value":"1","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":26,"gherkinStepLine":25,"keywordType":"Outcome","textWithKeyword":"And a console warning containing \"Ignoring edge\" should be logged","stepMatchArguments":[{"group":{"start":29,"value":"\"Ignoring edge\"","children":[{"start":30,"value":"Ignoring edge","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":27,"gherkinStepLine":26,"keywordType":"Outcome","textWithKeyword":"And a console warning containing \"Stop\" should be logged","stepMatchArguments":[{"group":{"start":29,"value":"\"Stop\"","children":[{"start":30,"value":"Stop","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]}]},
]; // bdd-data-end