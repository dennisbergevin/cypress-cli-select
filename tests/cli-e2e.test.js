const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { withCli } = require("./helpers/cli");

const TODO_SPEC = "cypress/e2e/1-getting-started/todo.cy.js";
const ALIASING_SPEC = "cypress/e2e/2-advanced-examples/aliasing.cy.js";
const WINDOW_SPEC = "cypress/e2e/2-advanced-examples/window.cy.js";
const TODO_TEST =
  "todo.cy.js > example to-do app > displays two todo items by default";

async function expectFirstPrompt({ findByText }, { disabled = false } = {}) {
  await findByText("Choose to filter by specs, specific test titles or tags");
  await findByText("Specs");
  await findByText(
    `Test titles or tags (requires cy-grep)${disabled ? " (disabled)" : ""}`,
  );
}

async function expectSpecList({ findByText }) {
  await findByText("Select specs to run");
  await findByText(TODO_SPEC);
  await findByText(ALIASING_SPEC);
  await findByText(WINDOW_SPEC);
}

async function expectTitleOrTagPrompt({ findByText }) {
  await findByText("Choose to filter by specific test titles or tags");
  await findByText("Test titles");
  await findByText("Test tags");
}

describe("e2e: basic input prompt flows", () => {
  it("handles spec select", () =>
    withCli(["--submit-focused"], async (cli) => {
      await expectFirstPrompt(cli);
      await cli.keyboard("[Enter]");
      await expectSpecList(cli);
      await cli.keyboard("[Enter]");
      await cli.findByText(`Select specs to run: ${TODO_SPEC}`);
      await cli.findByText("Running Cypress");
    }));

  it("handles test title select", () =>
    withCli(["--submit-focused"], async (cli) => {
      await expectFirstPrompt(cli);
      await cli.keyboard("[ArrowDown][Enter]");
      await expectTitleOrTagPrompt(cli);
      await cli.keyboard("[Enter]");
      await cli.findByText("Select tests to run");
      await cli.findByText(TODO_TEST);
      await cli.keyboard("[Enter]");
      await cli.findByText(`Select tests to run: ${TODO_TEST}`);
      await cli.findByText("Running Cypress");
    }));

  it("handles tag select", () =>
    withCli(["--submit-focused"], async (cli) => {
      await expectFirstPrompt(cli);
      await cli.keyboard("[ArrowDown][Enter]");
      await expectTitleOrTagPrompt(cli);
      await cli.keyboard("[ArrowDown][Enter]");
      await cli.findByText("Select tags to run");
      await cli.findByText("@p1");
      await cli.findByText("@p2");
      await cli.keyboard("[Enter]");
      await cli.findByText("Select tags to run: @p1");
      await cli.findByText("Running Cypress");
    }));
});

describe("e2e: prompt flags skip beginning prompts", () => {
  it("handles --specs flag", () =>
    withCli(["--submit-focused", "--specs"], async (cli) => {
      await expectSpecList(cli);
      assert.equal(
        cli.queryByText("Choose to filter by specs"),
        false,
        "first prompt should be skipped",
      );
      await cli.keyboard("[Enter]");
      await cli.findByText("Running Cypress");
    }));

  it("handles --titles flag", () =>
    withCli(["--submit-focused", "--titles"], async (cli) => {
      await cli.findByText("Select tests to run");
      await cli.findByText(TODO_TEST);
      await cli.keyboard("[Enter]");
      await cli.findByText("Running Cypress");
    }));

  it("handles --tags flag", () =>
    withCli(["--submit-focused", "--tags"], async (cli) => {
      await cli.findByText("Select tags to run");
      await cli.findByText("@p1");
      await cli.keyboard("[Enter]");
      await cli.findByText("Running Cypress");
    }));

  it("cannot pass both --titles and --tags", () =>
    withCli(["--submit-focused", "--titles", "--tags"], async (cli) => {
      await cli.findByText("Cannot choose both titles and tags");
      await cli.exit;
    }));
});

describe("e2e: print selected displays prior to run", () => {
  it("handles spec display", () =>
    withCli(["--submit-focused", "--print-selected"], async (cli) => {
      await expectFirstPrompt(cli);
      await cli.keyboard("[Enter]");
      await expectSpecList(cli);
      await cli.keyboard("[Enter]");
      await cli.findByText("Spec(s) selected:");
      await cli.findByText(`[ '${TODO_SPEC}' ]`);
      await cli.findByText("Running Cypress");
    }));

  it("handles test title display", () =>
    withCli(["--submit-focused", "--print-selected"], async (cli) => {
      await expectFirstPrompt(cli);
      await cli.keyboard("[ArrowDown][Enter]");
      await expectTitleOrTagPrompt(cli);
      await cli.keyboard("[Enter]");
      await cli.findByText("Select tests to run");
      await cli.findByText(TODO_TEST);
      await cli.keyboard("[Enter]");
      await cli.findByText("Test(s) selected:");
      await cli.findByText("spec: 'todo.cy.js',");
      await cli.findByText("parent: [ 'example to-do app' ],");
      await cli.findByText("test: 'displays two todo items by default'");
      await cli.findByText("Running Cypress");
    }));

  it("handles tag display", () =>
    withCli(["--submit-focused", "--print-selected"], async (cli) => {
      await expectFirstPrompt(cli);
      await cli.keyboard("[ArrowDown][Enter]");
      await expectTitleOrTagPrompt(cli);
      await cli.keyboard("[ArrowDown][Enter]");
      await cli.findByText("Select tags to run");
      await cli.findByText("@p2");
      await cli.keyboard("[ArrowDown][Enter]");
      await cli.findByText("Tag(s) selected:");
      await cli.findByText("Select tags to run: @p2");
      await cli.findByText("Running Cypress");
    }));
});

describe("e2e: handles choose spec pattern prompt", () => {
  it("handles spec pattern", () =>
    withCli(["--submit-focused", "--choose-spec-pattern"], async (cli) => {
      await expectFirstPrompt(cli, { disabled: true });
      await cli.keyboard("[Enter]");
      await expectSpecList(cli);
      await cli.keyboard("[Enter]");
      await cli.findByText("Reorder the specs in desired run order:");
      await cli.findByText(`> ${TODO_SPEC}`);
      await cli.keyboard("[Enter]");
      await cli.findByText(
        `Reorder the specs in desired run order: ${TODO_SPEC}`,
      );
      await cli.findByText("Running Cypress");
    }));
});

describe("e2e: handles prompt searching", () => {
  it("handles searching", () =>
    withCli(["--submit-focused"], async (cli) => {
      await expectFirstPrompt(cli);
      await cli.keyboard("[Enter]");
      await expectSpecList(cli);
      await cli.keyboard("window[Enter]", { delay: 300 });
      await cli.findByText(`Select specs to run: ${WINDOW_SPEC}`);
      await cli.findByText("Running Cypress");
    }));
});

describe("e2e: accepts custom cypress config", () => {
  const args = ["--submit-focused", "--config-file", "cypress.new.config.js"];

  it("specs: passing --config-file reads e2e specPattern", () =>
    withCli(args, async (cli) => {
      await expectFirstPrompt(cli);
      await cli.keyboard("[Enter]");
      await cli.findByText("Select specs to run");
      await cli.findByText(TODO_SPEC);
      assert.equal(cli.queryByText("2-advanced-examples"), false);
      assert.equal(cli.queryByText("src/components"), false);
      await cli.keyboard("[Enter]");
      await cli.findByText("Running Cypress:");
    }));

  it("titles: passing --config-file reads e2e specPattern", () =>
    withCli(args, async (cli) => {
      await expectFirstPrompt(cli);
      await cli.keyboard("[ArrowDown][Enter]");
      await expectTitleOrTagPrompt(cli);
      await cli.keyboard("[Enter]");
      await cli.findByText("Select tests to run");
      await cli.findByText(TODO_TEST);
      assert.equal(cli.queryByText("aliasing.cy.js"), false);
      assert.equal(cli.queryByText("Clock.cy.js"), false);
      await cli.keyboard("[Enter]");
      await cli.findByText("Running Cypress:");
    }));
});

describe("help menu displays", () => {
  it("shows help menu", () =>
    withCli(["--help"], async (cli) => {
      await cli.findByText("Interactive cli prompts to select");
      await cli.findByText("npx cypress-cli-select run [args]");
      await cli.findByText("Options:");
      await cli.findByText("Examples:");
      assert.equal(await cli.exit, 0);
    }));
});
