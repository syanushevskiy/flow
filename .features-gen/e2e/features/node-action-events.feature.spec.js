// Generated from: e2e/features/node-action-events.feature
import { test } from "playwright-bdd";

test.describe('Node action button events', () => {

  test.beforeEach('Background', async ({ Given, And, page }, testInfo) => { if (testInfo.error) return;
    await Given('the playground is open', null, { page }); 
    await And('the editor iframe is ready', null, { page }); 
  });
  
  test('Clicking Display in read mode emits NODE_DISPLAY_CLICK', async ({ When, Then, And, page }) => { 
    await When('I select the "Workflow with Edges" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await Then('the editor should display 3 nodes', null, { page }); 
    await When('I click the "Display" button on the first node', null, { page }); 
    await Then('the host should receive a "NODE_DISPLAY_CLICK" event', null, { page }); 
  });

  test('Clicking Settings in edit mode emits NODE_SETTINGS_CLICK', async ({ When, Then, And, page }) => { 
    await When('I select the "Workflow with Edges" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await And('I click the "Edit mode" button in the editor toolbar', null, { page }); 
    await And('I click the "Settings" button on the first node', null, { page }); 
    await Then('the host should receive a "NODE_SETTINGS_CLICK" event', null, { page }); 
  });

  test('Clicking Link stage in edit mode emits NODE_LINK_STAGE_CLICK', async ({ When, Then, And, page }) => { 
    await When('I select the "Workflow with Edges" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await And('I click the "Edit mode" button in the editor toolbar', null, { page }); 
    await And('I click the "Link stage" button on the first node', null, { page }); 
    await Then('the host should receive a "NODE_LINK_STAGE_CLICK" event', null, { page }); 
  });

  test('Clicking Submit in submit mode emits NODE_SUBMIT_CLICK', async ({ When, Then, And, page }) => { 
    await When('I select the "Submit Workflow" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await And('I click the "Submit" button on the first node', null, { page }); 
    await Then('the host should receive a "NODE_SUBMIT_CLICK" event', null, { page }); 
  });

  test('Clicking Monitor in submit mode emits NODE_MONITOR_CLICK', async ({ When, Then, And, page }) => { 
    await When('I select the "Submit Workflow" example from the dropdown', null, { page }); 
    await And('I click the "Send" button', null, { page }); 
    await And('I click the "Monitor" button on the first node', null, { page }); 
    await Then('the host should receive a "NODE_MONITOR_CLICK" event', null, { page }); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('e2e/features/node-action-events.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":11,"pickleLine":11,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":12,"gherkinStepLine":12,"keywordType":"Action","textWithKeyword":"When I select the \"Workflow with Edges\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Workflow with Edges\"","children":[{"start":14,"value":"Workflow with Edges","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":13,"gherkinStepLine":13,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":14,"gherkinStepLine":14,"keywordType":"Outcome","textWithKeyword":"Then the editor should display 3 nodes","stepMatchArguments":[{"group":{"start":26,"value":"3","children":[]},"parameterTypeName":"int"}]},{"pwStepLine":15,"gherkinStepLine":15,"keywordType":"Action","textWithKeyword":"When I click the \"Display\" button on the first node","stepMatchArguments":[{"group":{"start":12,"value":"\"Display\"","children":[{"start":13,"value":"Display","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":16,"gherkinStepLine":16,"keywordType":"Outcome","textWithKeyword":"Then the host should receive a \"NODE_DISPLAY_CLICK\" event","stepMatchArguments":[{"group":{"start":26,"value":"\"NODE_DISPLAY_CLICK\"","children":[{"start":27,"value":"NODE_DISPLAY_CLICK","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]}]},
  {"pwTestLine":19,"pickleLine":18,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":20,"gherkinStepLine":19,"keywordType":"Action","textWithKeyword":"When I select the \"Workflow with Edges\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Workflow with Edges\"","children":[{"start":14,"value":"Workflow with Edges","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":21,"gherkinStepLine":20,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":22,"gherkinStepLine":21,"keywordType":"Action","textWithKeyword":"And I click the \"Edit mode\" button in the editor toolbar","stepMatchArguments":[{"group":{"start":12,"value":"\"Edit mode\"","children":[{"start":13,"value":"Edit mode","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":23,"gherkinStepLine":22,"keywordType":"Action","textWithKeyword":"And I click the \"Settings\" button on the first node","stepMatchArguments":[{"group":{"start":12,"value":"\"Settings\"","children":[{"start":13,"value":"Settings","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":24,"gherkinStepLine":23,"keywordType":"Outcome","textWithKeyword":"Then the host should receive a \"NODE_SETTINGS_CLICK\" event","stepMatchArguments":[{"group":{"start":26,"value":"\"NODE_SETTINGS_CLICK\"","children":[{"start":27,"value":"NODE_SETTINGS_CLICK","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]}]},
  {"pwTestLine":27,"pickleLine":25,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":28,"gherkinStepLine":26,"keywordType":"Action","textWithKeyword":"When I select the \"Workflow with Edges\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Workflow with Edges\"","children":[{"start":14,"value":"Workflow with Edges","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":29,"gherkinStepLine":27,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":30,"gherkinStepLine":28,"keywordType":"Action","textWithKeyword":"And I click the \"Edit mode\" button in the editor toolbar","stepMatchArguments":[{"group":{"start":12,"value":"\"Edit mode\"","children":[{"start":13,"value":"Edit mode","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":31,"gherkinStepLine":29,"keywordType":"Action","textWithKeyword":"And I click the \"Link stage\" button on the first node","stepMatchArguments":[{"group":{"start":12,"value":"\"Link stage\"","children":[{"start":13,"value":"Link stage","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":32,"gherkinStepLine":30,"keywordType":"Outcome","textWithKeyword":"Then the host should receive a \"NODE_LINK_STAGE_CLICK\" event","stepMatchArguments":[{"group":{"start":26,"value":"\"NODE_LINK_STAGE_CLICK\"","children":[{"start":27,"value":"NODE_LINK_STAGE_CLICK","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]}]},
  {"pwTestLine":35,"pickleLine":32,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":36,"gherkinStepLine":33,"keywordType":"Action","textWithKeyword":"When I select the \"Submit Workflow\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Submit Workflow\"","children":[{"start":14,"value":"Submit Workflow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":37,"gherkinStepLine":34,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":38,"gherkinStepLine":35,"keywordType":"Action","textWithKeyword":"And I click the \"Submit\" button on the first node","stepMatchArguments":[{"group":{"start":12,"value":"\"Submit\"","children":[{"start":13,"value":"Submit","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":39,"gherkinStepLine":36,"keywordType":"Outcome","textWithKeyword":"Then the host should receive a \"NODE_SUBMIT_CLICK\" event","stepMatchArguments":[{"group":{"start":26,"value":"\"NODE_SUBMIT_CLICK\"","children":[{"start":27,"value":"NODE_SUBMIT_CLICK","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]}]},
  {"pwTestLine":42,"pickleLine":38,"tags":[],"steps":[{"pwStepLine":7,"gherkinStepLine":8,"keywordType":"Context","textWithKeyword":"Given the playground is open","isBg":true,"stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":9,"keywordType":"Context","textWithKeyword":"And the editor iframe is ready","isBg":true,"stepMatchArguments":[]},{"pwStepLine":43,"gherkinStepLine":39,"keywordType":"Action","textWithKeyword":"When I select the \"Submit Workflow\" example from the dropdown","stepMatchArguments":[{"group":{"start":13,"value":"\"Submit Workflow\"","children":[{"start":14,"value":"Submit Workflow","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":44,"gherkinStepLine":40,"keywordType":"Action","textWithKeyword":"And I click the \"Send\" button","stepMatchArguments":[{"group":{"start":12,"value":"\"Send\"","children":[{"start":13,"value":"Send","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":45,"gherkinStepLine":41,"keywordType":"Action","textWithKeyword":"And I click the \"Monitor\" button on the first node","stepMatchArguments":[{"group":{"start":12,"value":"\"Monitor\"","children":[{"start":13,"value":"Monitor","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]},{"pwStepLine":46,"gherkinStepLine":42,"keywordType":"Outcome","textWithKeyword":"Then the host should receive a \"NODE_MONITOR_CLICK\" event","stepMatchArguments":[{"group":{"start":26,"value":"\"NODE_MONITOR_CLICK\"","children":[{"start":27,"value":"NODE_MONITOR_CLICK","children":[{"children":[]}]},{"children":[{"children":[]}]}]},"parameterTypeName":"string"}]}]},
]; // bdd-data-end