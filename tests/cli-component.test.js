const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { withCli } = require("./helpers/cli");

const CLOCK_SPEC = "src/components/Clock.cy.js";
const STEPPER_SPEC = "src/components/Stepper.cy.js";
const CLOCK_TEST = "Clock.cy.js > <Clock> > mounts";
const STEPPER_TEST = "Stepper.cy.js > <Stepper> > mounts";

async function expectFirstPrompt({ findByText }, { disabled = false } = {}) {
  await findByText("Choose to filter by specs, specific test titles or tags");
  await findByText("Specs");
  await findByText(
    `Test titles or tags (requires cy-grep)${disabled ? " (disabled)" : ""}`,
  );
}

async function expectSpecList({ findByText }) {
  await findByText("Select specs to run");
  await findByText(CLOCK_SPEC);
  await findByText(STEPPER_SPEC);
}

async function expectTitleOrTagPrompt({ findByText }) {
  await findByText("Choose to filter by specific test titles or tags");
  await findByText("Test titles");
  await findByText("Test tags");
}

async function expectTestList({ findByText }) {
  await findByText("Select tests to run");
  await findByText(CLOCK_TEST);
  await findByText(STEPPER_TEST);
}

async function expectTagList({ findByText }) {
  await findByText("Select tags to run");
  await findByText("@nightly");
  await findByText("@p3");
  await findByText("@sanity");
}

describe("component: basic input prompt flows", () => {
  it("handles spec select", () =>
    withCli(["--submit-focused", "--component"], async (cli) => {
      await expectFirstPrompt(cli);
      await cli.keyboard("[Enter]");
      await expectSpecList(cli);
      await cli.keyboard("[Enter]");
      await cli.findByText(`Select specs to run: ${CLOCK_SPEC}`);
      await cli.findByText("Running Cypress");
    }));

  it("handles test title select", () =>
    withCli(["--submit-focused", "--component"], async (cli) => {
      await expectFirstPrompt(cli);
      await cli.keyboard("[ArrowDown][Enter]");
      await expectTitleOrTagPrompt(cli);
      await cli.keyboard("[Enter]");
      await expectTestList(cli);
      await cli.keyboard("[Enter]");
      await cli.findByText(`Select tests to run: ${CLOCK_TEST}`);
      await cli.findByText("Running Cypress");
    }));

  it("handles tag select", () =>
    withCli(["--submit-focused", "--component"], async (cli) => {
      await expectFirstPrompt(cli);
      await cli.keyboard("[ArrowDown][Enter]");
      await expectTitleOrTagPrompt(cli);
      await cli.keyboard("[ArrowDown][Enter]");
      await expectTagList(cli);
      await cli.keyboard("[ArrowDown][Enter]");
      await cli.findByText("Select tags to run: @p3");
      await cli.findByText("Running Cypress");
    }));
});

describe("component: prompt flags skip beginning prompts", () => {
  it("handles --specs flag", () =>
    withCli(["--submit-focused", "--component", "--specs"], async (cli) => {
      await expectSpecList(cli);
      assert.equal(cli.queryByText("Choose to filter by specs"), false);
      await cli.keyboard("[Enter]");
      await cli.findByText(`Select specs to run: ${CLOCK_SPEC}`);
      await cli.findByText("Running Cypress");
    }));

  it("handles --titles flag", () =>
    withCli(["--submit-focused", "--component", "--titles"], async (cli) => {
      await expectTestList(cli);
      await cli.keyboard("[Enter]");
      await cli.findByText(`Select tests to run: ${CLOCK_TEST}`);
      await cli.findByText("Running Cypress");
    }));

  it("handles --tags flag", () =>
    withCli(["--submit-focused", "--component", "--tags"], async (cli) => {
      await expectTagList(cli);
      await cli.keyboard("[ArrowDown][Enter]");
      await cli.findByText("Select tags to run: @p3");
      await cli.findByText("Running Cypress");
    }));

  it("cannot pass both --titles and --tags", () =>
    withCli(
      ["--submit-focused", "--component", "--titles", "--tags"],
      async (cli) => {
        await cli.findByText("Cannot choose both titles and tags");
        await cli.exit;
      },
    ));
});

describe("component: print selected displays prior to run", () => {
  const args = ["--submit-focused", "--component", "--print-selected"];

  it("handles spec display", () =>
    withCli(args, async (cli) => {
      await expectFirstPrompt(cli);
      await cli.keyboard("[Enter]");
      await expectSpecList(cli);
      await cli.keyboard("[Enter]");
      await cli.findByText("Spec(s) selected:");
      await cli.findByText(`[ '${CLOCK_SPEC}' ]`);
      await cli.findByText("Running Cypress");
    }));

  it("handles test title display", () =>
    withCli(args, async (cli) => {
      await expectFirstPrompt(cli);
      await cli.keyboard("[ArrowDown][Enter]");
      await expectTitleOrTagPrompt(cli);
      await cli.keyboard("[Enter]");
      await expectTestList(cli);
      await cli.keyboard("[Enter]");
      await cli.findByText("Test(s) selected:");
      await cli.findByText("spec: 'Clock.cy.js',");
      await cli.findByText("parent: [ '<Clock>' ],");
      await cli.findByText("test: 'mounts'");
      await cli.findByText("Running Cypress");
    }));

  it("handles tag display", () =>
    withCli(args, async (cli) => {
      await expectFirstPrompt(cli);
      await cli.keyboard("[ArrowDown][Enter]");
      await expectTitleOrTagPrompt(cli);
      await cli.keyboard("[ArrowDown][Enter]");
      await expectTagList(cli);
      await cli.keyboard("[ArrowDown][Enter]");
      await cli.findByText("Tag(s) selected:");
      await cli.findByText("Select tags to run: @p3");
      await cli.findByText("Running Cypress");
    }));
});

describe("component: handles choose spec pattern prompt", () => {
  it("handles spec pattern", () =>
    withCli(
      ["--submit-focused", "--component", "--choose-spec-pattern"],
      async (cli) => {
        await expectFirstPrompt(cli, { disabled: true });
        await cli.keyboard("[Enter]");
        await expectSpecList(cli);
        await cli.keyboard("[Enter]");
        await cli.findByText("Reorder the specs in desired run order:");
        await cli.findByText(`> ${CLOCK_SPEC}`);
        await cli.keyboard("[Enter]");
        await cli.findByText(
          `Reorder the specs in desired run order: ${CLOCK_SPEC}`,
        );
        await cli.findByText("Running Cypress");
      },
    ));
});

describe("component: handles prompt searching", () => {
  it("handles searching", () =>
    withCli(["--submit-focused", "--component"], async (cli) => {
      await expectFirstPrompt(cli);
      await cli.keyboard("[Enter]");
      await expectSpecList(cli);
      await cli.keyboard("Stepper[Enter]", { delay: 300 });
      await cli.findByText(`Select specs to run: ${STEPPER_SPEC}`);
      await cli.findByText("Running Cypress");
    }));
});

describe("component: accepts custom cypress config", () => {
  const args = [
    "--submit-focused",
    "--component",
    "--config-file",
    "cypress.new.config.js",
  ];

  it("specs: passing --config-file and --component reads component specPattern", () =>
    withCli(args, async (cli) => {
      await expectFirstPrompt(cli);
      await cli.keyboard("[Enter]");
      await expectSpecList(cli);
      assert.equal(cli.queryByText("cypress/e2e"), false);
      await cli.keyboard("[Enter]");
      await cli.findByText("Running Cypress:");
    }));

  it("titles: passing --config-file and --component reads component specPattern", () =>
    withCli(args, async (cli) => {
      await expectFirstPrompt(cli);
      await cli.keyboard("[ArrowDown][Enter]");
      await expectTitleOrTagPrompt(cli);
      await cli.keyboard("[Enter]");
      await expectTestList(cli);
      assert.equal(cli.queryByText("todo.cy.js"), false);
      await cli.keyboard("[Enter]");
      await cli.findByText("Running Cypress:");
    }));
});
