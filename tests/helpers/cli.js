const { spawn } = require("node:child_process");
const { resolve } = require("node:path");
const { stripVTControlCharacters } = require("node:util");
const { setTimeout: sleep } = require("node:timers/promises");

const ROOT = resolve(__dirname, "../..");
const CLI = resolve(ROOT, "index.js");

const KEYS = {
  Enter: "\r",
  ArrowDown: "\x1b[B",
  ArrowUp: "\x1b[A",
  Space: " ",
};

// Spawns the CLI and exposes helpers to wait for output and send keystrokes.
function render(args = [], { timeout = 15000 } = {}) {
  const child = spawn(process.execPath, [CLI, "run", ...args], {
    cwd: ROOT,
    env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" },
    stdio: ["pipe", "pipe", "pipe"],
    // own process group so cleanup also kills any Cypress process it started
    detached: process.platform !== "win32",
  });

  let raw = "";
  let exited = false;
  const exit = new Promise((res) => {
    child.on("exit", (code) => {
      exited = true;
      res(code);
    });
  });

  const onData = (chunk) => {
    raw += chunk.toString();
  };
  child.stdout.on("data", onData);
  child.stderr.on("data", onData);

  const output = () => stripVTControlCharacters(raw);
  // prompts wrap at 80 columns when not attached to a TTY
  const normalize = (str) => str.replace(/\s+/g, " ");
  const includes = (text) => normalize(output()).includes(normalize(text));

  async function findByText(text) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      if (includes(text)) return true;
      if (exited) break;
      await sleep(25);
    }
    throw new Error(
      `Timed out waiting for "${text}". Output:\n${output()}`,
    );
  }

  function queryByText(text) {
    return includes(text);
  }

  // Accepts a sequence like "[ArrowDown][Enter]" or "window[Enter]".
  async function keyboard(sequence, { delay = 50 } = {}) {
    const tokens = sequence.match(/\[[A-Za-z]+\]|[^[]/g) || [];
    for (const token of tokens) {
      const key = token.startsWith("[") ? KEYS[token.slice(1, -1)] : token;
      if (key === undefined) throw new Error(`Unknown key ${token}`);
      if (!exited) child.stdin.write(key);
      await sleep(delay);
    }
  }

  async function cleanup() {
    if (!exited) {
      try {
        if (process.platform === "win32") child.kill("SIGKILL");
        else process.kill(-child.pid, "SIGKILL");
      } catch {}
      await exit;
    }
  }

  return {
    findByText,
    queryByText,
    keyboard,
    output,
    exit,
    cleanup,
  };
}

async function withCli(args, fn) {
  const cli = render(args);
  try {
    await fn(cli);
  } finally {
    await cli.cleanup();
  }
}

module.exports = { render, withCli };
