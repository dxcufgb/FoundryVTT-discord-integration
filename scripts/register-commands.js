// Register (or re-register) the slash commands without starting the bot.
// Usage: npm run register-commands
import { loadConfig } from "../src/config.js";
import { commands } from "../src/discord/commands/index.js";
import { registerCommands } from "../src/discord/registerCommands.js";

try {
  const config = loadConfig();
  await registerCommands(config, commands);
} catch (err) {
  // Only Discord's own answer (status, code, message) is printed, never the request, the configuration or the
  // text of any other error (an HTTP library's message could quote the Authorization header).
  const reply = typeof err?.status === "number" ? err.rawError : undefined;
  const status = Number.isInteger(err?.status) ? err.status : null;
  const code = Number.isInteger(reply?.code) ? reply.code : null;
  const systemCode = typeof err?.code === "string" && /^[A-Z][A-Z0-9_]{1,40}$/.test(err.code) ? err.code : null;
  if (typeof reply?.message === "string") console.error(`Discord refused the request: ${reply.message}`);
  else if (err?.problems) console.error(err.message); // loadConfig: names the settings, never their values
  else console.error(`Registering the commands failed${systemCode ? ` (${systemCode})` : ""}.`);
  if (status !== null) console.error(`HTTP status: ${status}`);
  if (code !== null) console.error(`Discord error code: ${code}`);
  process.exit(1);
}
