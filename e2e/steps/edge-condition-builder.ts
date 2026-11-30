import { expect, type Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { getEditorFrame, readLastEvent } from "../helpers/iframe";

const { When: when, Then: then } = createBdd();

/**
 * Steps for `edge-condition-builder.feature` — the condition builder in the
 * edge properties form (`data-testid="condition-builder"`, inside the
 * popover). The condition is one wrapping line (`condition-expression`) of
 * rule chips, joiner pills and parenthesised groups (`condition-group`).
 * Rules are numbered for people — "1", "2", "2.1" inside group 2
 * — and every control is named after its rule: "Field of rule 2.1",
 * "Operator of rule 2.1", "Value of rule 2.1", the value-type toggle
 * "Rule 2.1 compares text; switch to number". The preview shows the
 * condition as a sentence (`condition-sentence`) and as CEL
 * (`condition-cel`).
 */

const builder = (page: Page) =>
  getEditorFrame(page).getByTestId("properties-popover").getByTestId("condition-builder");

const ruleCard = (page: Page, n: string) =>
  builder(page).getByRole("group", { name: `Rule ${n}`, exact: true });

const control = (page: Page, what: "Field" | "Operator" | "Value", n: string) =>
  builder(page).getByLabel(`${what} of rule ${n}`, { exact: true });

const valueKindToggle = (page: Page, n: string) =>
  ruleCard(page, n).getByRole("button", {
    name: new RegExp(`^Rule ${n.replace(".", "\\.")} compares `),
  });

// ── Building ─────────────────────────────────────────────────────────────

when("I add a rule to the condition", async ({ page }) => {
  await builder(page).getByRole("button", { name: "Add rule", exact: true }).click();
});

when("I add a group to the condition", async ({ page }) => {
  await builder(page).getByRole("button", { name: "Add group", exact: true }).click();
});

when("I add a rule to condition group {string}", async ({ page }, group: string) => {
  await builder(page)
    .getByRole("button", { name: `Add rule to group ${group}`, exact: true })
    .click();
});

when(
  "I set the field of condition rule {string} to {string}",
  async ({ page }, n: string, field: string) => {
    await control(page, "Field", n).fill(field);
  },
);

when(
  "I set the value of condition rule {string} to {string}",
  async ({ page }, n: string, value: string) => {
    await control(page, "Value", n).fill(value);
  },
);

when(
  "I choose {string} as the operator of condition rule {string}",
  async ({ page }, operator: string, n: string) => {
    await control(page, "Operator", n).selectOption({ label: operator });
  },
);

when(
  "I switch the value type of condition rule {string} to {string}",
  async ({ page }, n: string, kind: string) => {
    // The toggle cycles text → number → true / false; press until it says `kind`.
    const toggle = valueKindToggle(page, n);
    for (let presses = 0; presses < 3; presses++) {
      if ((await toggle.getAttribute("aria-label"))?.includes(`compares ${kind};`)) return;
      await toggle.click();
    }
    await expect(toggle).toHaveAttribute("aria-label", new RegExp(`compares ${kind};`));
  },
);

when("I press the {string} joiner in the condition", async ({ page }, join: string) => {
  await builder(page)
    .getByRole("button", { name: new RegExp(`^Joined by ${join};`) })
    .first()
    .click();
});

when("I clear the condition", async ({ page }) => {
  await builder(page).getByRole("button", { name: "Clear condition", exact: true }).click();
});

// ── What it shows ────────────────────────────────────────────────────────

then("the condition should have {int} rule(s)", async ({ page }, count: number) => {
  await expect(builder(page).getByTestId("condition-rule")).toHaveCount(count, { timeout: 5000 });
});

then(
  "condition rule {string} should read {string} {string} {string}",
  async ({ page }, n: string, field: string, operator: string, value: string) => {
    await expect(control(page, "Field", n)).toHaveValue(field);
    await expect(control(page, "Operator", n).locator("option:checked")).toHaveText(operator);
    await expect(control(page, "Value", n)).toHaveValue(value);
  },
);

/**
 * The condition line spelled in reading order — `when [1] and ( [2.1] or
 * [2.2] )` — skipping the add / remove buttons and problem notes. Also
 * checks it IS a line: "when" and the first part sit side by side.
 */
then("the condition line should read {string}", async ({ page }, expected: string) => {
  const line = builder(page).getByTestId("condition-expression");
  await expect(async () => {
    const { spelled, sameLine } = await line.evaluate((root) => {
      const spell = (el: Element): string[] =>
        [...el.children].flatMap((child) => {
          const id = child.getAttribute("data-testid");
          if (id === "condition-rule") return [`[${child.getAttribute("data-rule")}]`];
          if (id === "condition-joiner") return [(child.textContent ?? "").trim().toLowerCase()];
          if (id === "condition-group") return spell(child);
          if (child.tagName === "BUTTON" || id === "condition-problem") return [];
          const text = (child.textContent ?? "").trim().toLowerCase();
          return text === "" ? [] : [text];
        });
      const [lead, first] = [...root.children].map((child) => child.getBoundingClientRect());
      const sameRow = !!lead && !!first && lead.top < first.bottom && first.top < lead.bottom;
      return { spelled: spell(root).join(" "), sameLine: sameRow };
    });
    expect(spelled).toBe(expected);
    expect(sameLine, '"when" and the first part share a line').toBe(true);
  }).toPass({ timeout: 5000 });
});

then("the condition should read {string}", async ({ page }, sentence: string) => {
  await expect(builder(page).getByTestId("condition-sentence")).toHaveText(sentence);
});

then("the condition should read as CEL {string}", async ({ page }, cel: string) => {
  await expect(builder(page).getByTestId("condition-cel")).toHaveText(cel);
});

then(
  "the value type of condition rule {string} should be {string}",
  async ({ page }, n: string, badge: string) => {
    await expect(valueKindToggle(page, n)).toHaveText(badge);
  },
);

then(
  "condition rule {string} should say {string}",
  async ({ page }, n: string, problem: string) => {
    await expect(ruleCard(page, n).getByTestId("condition-problem")).toHaveText(problem);
  },
);

then("the field of condition rule {string} should have focus", async ({ page }, n: string) => {
  await expect(control(page, "Field", n)).toBeFocused();
});

then("the condition preview should say {string}", async ({ page }, message: string) => {
  await expect(builder(page).getByTestId("condition-preview")).toHaveText(message);
});

then("the condition should say the edge is always taken", async ({ page }) => {
  await expect(builder(page).getByTestId("condition-empty")).toContainText(
    "No condition — this edge is always taken.",
  );
});

then("the condition builder should be read-only", async ({ page }) => {
  await expect(builder(page)).toHaveAttribute("data-readonly", "true");
  await expect(control(page, "Field", "1")).toBeDisabled();
  await expect(control(page, "Operator", "1")).toBeDisabled();
  await expect(control(page, "Value", "1")).toBeDisabled();
});

then("the host should not have received an {string} event", async ({ page }, type: string) => {
  // Give a stray event the moment it would take to arrive, then check.
  await page.waitForTimeout(300);
  expect((await readLastEvent(page))?.type).not.toBe(type);
});
