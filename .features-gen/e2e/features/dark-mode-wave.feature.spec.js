// Generated from: e2e/features/dark-mode-wave.feature
import { test } from "playwright-bdd";

test.describe('Dark mode wave workflow', () => {

  test.beforeEach('Background', async ({ Given, And, page }, testInfo) => { if (testInfo.error) return;
    await Given('the playground is open', null, { page }); 
    await And('the editor iframe is ready', null, { page }); 
  });
  
  test('Dark mode wave loads with correct node count', async ({ When, Then, And, page }) => { 
    await When('I select the "Dark Mode Wave" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor should display 9 nodes', null, { page }); 
  });

  test('Dark mode applies the dark class to the editor', async ({ When, Then, And, page }) => { 
    await When('I select the "Dark Mode Wave" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor iframe should have the "dark" class on its html element', null, { page }); 
  });

  test('Dark mode wave renders status rings', async ({ When, Then, And, page }) => { 
    await When('I select the "Dark Mode Wave" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('I should see at least 4 status rings in the editor', null, { page }); 
  });

  test('Dark mode wave covers the same path as the light one', async ({ When, Then, And, page }) => { 
    await When('I select the "Dark Mode Wave" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the progress wave should cover 4 edges and 4 rings', null, { page }); 
    await And('each stretch of the wave should start when the previous one ends', null, { page }); 
  });

  test('Switching from dark mode to a light example restores light theme', async ({ When, Then, And, page }) => { 
    await When('I select the "Dark Mode Wave" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor iframe should have the "dark" class on its html element', null, { page }); 
    await When('I select the "Progress Wave (Hierarchy)" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor iframe should have the "light" class on its html element', null, { page }); 
    await And('the wave core on the ring of "Sending Email" should be darker than its body', null, { page }); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('e2e/features/dark-mode-wave.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":11,"pickleLine":11,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":12,"gherkinStepLine":12,"keywordType":"Action","textWithKeyword":"When I select the \"Dark Mode Wave\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Dark Mode Wave\"","children":[{"start":14,"value":"Dark Mode Wave","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":13,"gherkinStepLine":13,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":14,"gherkinStepLine":14,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 9 nodes","stepMatchArguments":[{"group":{"start":26,"value":"9","children":[]},"parameterTypeName":"int"}]}]},
  {"pwTestLine":17,"pickleLine":16,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":18,"gherkinStepLine":17,"keywordType":"Action","textWithKeyword":"When I select the \"Dark Mode Wave\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Dark Mode Wave\"","children":[{"start":14,"value":"Dark Mode Wave","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":19,"gherkinStepLine":18,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":20,"gherkinStepLine":19,"keywordType":"Outcome","textWithKeyword":"Then the editor iframe should have the \"dark\" class on its html element","stepMatchArguments":[{"group":{"start":34,"value":"\"dark\"","children":[{"start":35,"value":"dark","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]}]},
  {"pwTestLine":23,"pickleLine":21,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":24,"gherkinStepLine":22,"keywordType":"Action","textWithKeyword":"When I select the \"Dark Mode Wave\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Dark Mode Wave\"","children":[{"start":14,"value":"Dark Mode Wave","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":25,"gherkinStepLine":23,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":26,"gherkinStepLine":24,"keywordType":"Outcome","textWithKeyword":"Then I should see at least 4 status rings in the editor","stepMatchArguments":[{"group":{"start":22,"value":"4","children":[]},"parameterTypeName":"int"}]}]},
  {"pwTestLine":29,"pickleLine":26,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":30,"gherkinStepLine":27,"keywordType":"Action","textWithKeyword":"When I select the \"Dark Mode Wave\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Dark Mode Wave\"","children":[{"start":14,"value":"Dark Mode Wave","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":31,"gherkinStepLine":28,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":32,"gherkinStepLine":29,"keywordType":"Outcome","textWithKeyword":"Then the progress wave should cover 4 edges and 4 rings","stepMatchArguments":[{"group":{"start":31,"value":"4","children":[]},"parameterTypeName":"int"},{"group":{"start":43,"value":"4","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":33,"gherkinStepLine":30,"keywordType":"Outcome","textWithKeyword":"And each stretch of the wave should start when the previous one ends","stepMatchArguments":[]}]},
  {"pwTestLine":36,"pickleLine":32,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":37,"gherkinStepLine":33,"keywordType":"Action","textWithKeyword":"When I select the \"Dark Mode Wave\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Dark Mode Wave\"","children":[{"start":14,"value":"Dark Mode Wave","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":38,"gherkinStepLine":34,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":39,"gherkinStepLine":35,"keywordType":"Outcome","textWithKeyword":"Then the editor iframe should have the \"dark\" class on its html element","stepMatchArguments":[{"group":{"start":34,"value":"\"dark\"","children":[{"start":35,"value":"dark","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":40,"gherkinStepLine":36,"keywordType":"Action","textWithKeyword":"When I select the \"Progress Wave (Hierarchy)\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Progress Wave (Hierarchy)\"","children":[{"start":14,"value":"Progress Wave (Hierarchy)","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":41,"gherkinStepLine":37,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":42,"gherkinStepLine":38,"keywordType":"Outcome","textWithKeyword":"Then the editor iframe should have the \"light\" class on its html element","stepMatchArguments":[{"group":{"start":34,"value":"\"light\"","children":[{"start":35,"value":"light","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":43,"gherkinStepLine":39,"keywordType":"Outcome","textWithKeyword":"And the wave core on the ring of \"Sending Email\" should be darker than its body","stepMatchArguments":[{"group":{"start":30,"value":"Sending Email","children":[]}},{"group":{"start":55,"value":"darker","children":[]}}]}]},
]; // bdd-data-end