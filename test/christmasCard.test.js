import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { CHRISTMAS_CARD_FILE, ChristmasCard, dueYear, mainChannel } from "../src/christmasCard.js";
import { PROJECT_ROOT, buildConfig } from "../src/config.js";
import { StateStore } from "../src/state.js";
import { fakeClock, quietLog, tmpState } from "./helpers.js";

/** A client whose channels record what is sent; ids in `failing` refuse with Missing Permissions. */
function fakeClient(failing = new Set()) {
  const sent = [];
  return {
    sent,
    failing,
    channels: {
      async fetch(id) {
        return {
          id,
          async send(payload) {
            if (failing.has(id)) throw Object.assign(new Error("Missing Permissions"), { code: 50013 });
            sent.push({ id, payload });
          },
        };
      },
    },
  };
}

function setup(start = "2026-12-24T10:00:00Z", failing) {
  const state = tmpState();
  const client = fakeClient(failing);
  const clock = fakeClock(start);
  const card = new ChristmasCard({ client, state, timeZone: "Europe/Stockholm", now: clock.now, log: quietLog });
  return { state, client, clock, card };
}

test("the card is due on 24 December from 09:00 to midnight in the configured timezone", () => {
  const due = (iso) => dueYear(new Date(iso), "Europe/Stockholm");
  assert.equal(due("2026-12-24T07:59:00Z"), null);
  assert.equal(due("2026-12-24T08:00:00Z"), 2026);
  assert.equal(due("2026-12-24T22:59:00Z"), 2026);
  assert.equal(due("2026-12-24T23:00:00Z"), null);
  assert.equal(due("2026-12-23T12:00:00Z"), null);
  assert.equal(due("2026-11-24T12:00:00Z"), null);
});

test("the main channel is default, else another configured channel, else none", () => {
  const state = tmpState();
  state.setChannel("a", "updates", "u");
  state.setChannel("a", "status", "s");
  assert.equal(mainChannel(state, "a"), "s");
  state.setChannel("a", "default", "d");
  assert.equal(mainChannel(state, "a"), "d");
  state.setMentionRole("b", "role");
  assert.equal(mainChannel(state, "b"), null);
});

test("each server gets one card a year, with the image and no pings, also across restarts", async () => {
  const { state, client, clock, card } = setup();
  state.setChannel("g1", "default", "c1");
  state.setChannel("g1", "status", "c2");
  state.setMentionRole("g1", "role");
  state.setMentionRole("nochannel", "role");
  await card.tick();
  await card.tick();
  assert.equal(client.sent.length, 1);
  assert.equal(client.sent[0].id, "c1");
  assert.deepEqual(client.sent[0].payload, {
    content: "Merry Christmas! 🎄",
    files: [{ attachment: CHRISTMAS_CARD_FILE, name: "christmas-card.jpg" }],
    allowedMentions: { parse: [] },
  });

  const reloaded = new StateStore(state.file).load();
  await new ChristmasCard({ client, state: reloaded, timeZone: "Europe/Stockholm", now: clock.now, log: quietLog }).tick();
  assert.equal(client.sent.length, 1);

  clock.set("2027-12-24T10:00:00Z");
  await card.tick();
  assert.equal(client.sent.length, 2);
});

test("a failed send is not recorded, does not stop other servers and is retried", async () => {
  const { state, client, card } = setup("2026-12-24T10:00:00Z", new Set(["c1"]));
  state.setChannel("g1", "default", "c1");
  state.setChannel("g2", "default", "c2");
  await card.tick();
  assert.deepEqual(client.sent.map((s) => s.id), ["c2"]);
  assert.equal(state.data.christmasCards.g1, undefined);
  client.failing.clear();
  await card.tick();
  assert.deepEqual(client.sent.map((s) => s.id), ["c2", "c1"]);
});

test("nothing is sent before it is due, and CHRISTMAS_CARD=false turns it off", async () => {
  const { state, client, card } = setup("2026-12-23T12:00:00Z");
  state.setChannel("g1", "default", "c1");
  await card.tick();
  assert.equal(client.sent.length, 0);

  const env = { DISCORD_TOKEN: "t", DISCORD_CLIENT_ID: "c" };
  assert.equal(buildConfig(env).christmasCard, true);
  assert.equal(buildConfig({ ...env, CHRISTMAS_CARD: "false" }).christmasCard, false);
});

test("the image exists, fits Discord's upload limit and is part of the release files", () => {
  const image = fs.readFileSync(CHRISTMAS_CARD_FILE);
  assert.deepEqual([...image.subarray(0, 3)], [0xff, 0xd8, 0xff]);
  assert.ok(image.length < 8 * 1024 * 1024);
  const build = fs.readFileSync(path.join(PROJECT_ROOT, "scripts", "build-release.sh"), "utf8");
  assert.match(build, /^COMMON=\([^)]*\bassets\b[^)]*\)/m);
});
