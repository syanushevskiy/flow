// Generated from: e2e/features/server-fetch.feature
import { test } from "playwright-bdd";

test.describe('Load flow from a server URL', () => {

  test.beforeEach('Background', async ({ Given, And, page }, testInfo) => { if (testInfo.error) return;
    await Given('the playground is open', null, { page }); 
    await And('the editor iframe is ready', null, { page }); 
  });
  
  test('Successfully load a flow from a mocked server', async ({ Given, When, Then, And, page }) => { 
    await Given('the server returns the "Three Node Flow" example for "/api/flow"', null, { page }); 
    await When('I enter "https://mock.test/api/flow" in the server URL field', null, { page }); 
    await And('I add a header "Authorization" with value "Bearer test-token"', null, { page }); 
    await And('I click the "Load Flow" button', null, { page }); 
    await Then('the editor should display 3 nodes', null, { page }); 
    await And('the server status should report "Loaded 3 nodes"', null, { page }); 
  });

  test('Display a typed error message when the server returns 401', async ({ Given, When, Then, And, page }) => { 
    await Given('the server returns HTTP 401 for "/api/flow"', null, { page }); 
    await When('I enter "https://mock.test/api/flow" in the server URL field', null, { page }); 
    await And('I click the "Load Flow" button', null, { page }); 
    await Then('the server status should report "Server responded with HTTP 401."', null, { page }); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('e2e/features/server-fetch.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":11,"pickleLine":11,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":12,"gherkinStepLine":12,"keywordType":"Context","textWithKeyword":"Given the server returns the \"Three Node Flow\" example for \"/api/flow\"","stepMatchArguments":[{"group":{"start":23,"value":"\"Three Node Flow\"","children":[{"start":24,"value":"Three Node Flow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"},{"group":{"start":53,"value":"\"/api/flow\"","children":[{"start":54,"value":"/api/flow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":13,"gherkinStepLine":13,"keywordType":"Action","textWithKeyword":"When I enter \"https://mock.test/api/flow\" in the server URL field","stepMatchArguments":[{"group":{"start":8,"value":"\"https://mock.test/api/flow\"","children":[{"start":9,"value":"https://mock.test/api/flow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":14,"gherkinStepLine":14,"keywordType":"Action","textWithKeyword":"And I add a header \"Authorization\" with value \"Bearer test-token\"","stepMatchArguments":[{"group":{"start":15,"value":"\"Authorization\"","children":[{"start":16,"value":"Authorization","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"},{"group":{"start":42,"value":"\"Bearer test-token\"","children":[{"start":43,"value":"Bearer test-token","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":15,"gherkinStepLine":15,"keywordType":"Action","textWithKeyword":"And I click the \"Load Flow\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Load Flow\"","children":[{"start":13,"value":"Load Flow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":16,"gherkinStepLine":16,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 3 nodes","stepMatchArguments":[{"group":{"start":26,"value":"3","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":17,"gherkinStepLine":17,"keywordType":"Outcome","textWithKeyword":"And the server status should report \"Loaded 3 nodes\"","stepMatchArguments":[{"group":{"start":32,"value":"\"Loaded 3 nodes\"","children":[{"start":33,"value":"Loaded 3 nodes","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]}]},
  {"pwTestLine":20,"pickleLine":19,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":21,"gherkinStepLine":20,"keywordType":"Context","textWithKeyword":"Given the server returns HTTP 401 for \"/api/flow\"","stepMatchArguments":[{"group":{"start":24,"value":"401","children":[]},"parameterTypeName":"int"},{"group":{"start":32,"value":"\"/api/flow\"","children":[{"start":33,"value":"/api/flow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":22,"gherkinStepLine":21,"keywordType":"Action","textWithKeyword":"When I enter \"https://mock.test/api/flow\" in the server URL field","stepMatchArguments":[{"group":{"start":8,"value":"\"https://mock.test/api/flow\"","children":[{"start":9,"value":"https://mock.test/api/flow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":23,"gherkinStepLine":22,"keywordType":"Action","textWithKeyword":"And I click the \"Load Flow\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Load Flow\"","children":[{"start":13,"value":"Load Flow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":24,"gherkinStepLine":23,"keywordType":"Outcome","textWithKeyword":"Then the server status should report \"Server responded with HTTP 401.\"","stepMatchArguments":[{"group":{"start":32,"value":"\"Server responded with HTTP 401.\"","children":[{"start":33,"value":"Server responded with HTTP 401.","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]}]},
]; // bdd-data-end