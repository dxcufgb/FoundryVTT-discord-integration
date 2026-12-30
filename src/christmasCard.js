// The Christmas card: on 24 December, from 09:00 in the bot's timezone, each server gets the card
// (assets/christmas-card.jpg) once, in its main channel. It has its own timer, independent of the Foundry
// monitor's settings. state.christmasCards records the year per server after a successful send, so a
// restart never sends it twice and a failed send is tried again at the next check that day.

import path from "node:path";
import { PROJECT_ROOT } from "./config.js";
import { explainError, postPermissionsFor } from "./discord/health.js";
import { own, put } from "./state.js";

export const CHRISTMAS_CARD_FILE = path.join(PROJECT_ROOT, "assets", "christmas-card.jpg");
export const CHECK_INTERVAL_MS = 10 * 60 * 1000;

// The main channel of a server is its "default" channel; without one, the first of these that is set.
const CHANNEL_ORDER = ["default", "status", "world", "session", "updates", "restart"];

const CARD_PERMISSIONS = [["ViewChannel", "View Channel"], ["SendMessages", "Send Messages"], ["AttachFiles", "Attach Files"]];

/** The year whose card is due at `date` in `timeZone` (24 December from 09:00 to midnight), or null. */
export function dueYear(date, timeZone) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23" })
      .formatToParts(date)
      .map((p) => [p.type, Number(p.value)]),
  );
  return parts.month === 12 && parts.day === 24 && parts.hour >= 9 ? parts.year : null;
}

/** The channel a server's card goes to, or null when it has none configured. */
export function mainChannel(state, guildId) {
  const { channels } = state.guild(guildId);
  for (const type of CHANNEL_ORDER) {
    const channelId = own(channels, type);
    if (channelId) return channelId;
  }
  return null;
}

export class ChristmasCard {
  /**
   * @param {object} deps
   * @param {{ channels: { fetch(id:string): Promise<any> } }} deps.client
   * @param {import("./state.js").StateStore} deps.state
   * @param {string} deps.timeZone IANA name
   * @param {() => Date} [deps.now]
   * @param {object} [deps.log]
   */
  constructor({ client, state, timeZone, now = () => new Date(), log = console }) {
    this.client = client;
    this.state = state;
    this.timeZone = timeZone;
    this.now = now;
    this.log = log;
    this.timer = null;
    this.ticking = false;
  }

  /** Check now and then every ten minutes. */
  start(intervalMs = CHECK_INTERVAL_MS) {
    this.stop();
    this.timer = setInterval(() => void this.tick(), intervalMs);
    void this.tick();
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  /** Send the card to every server that is still due one. Never throws and never overlaps itself. */
  async tick() {
    if (this.ticking) return;
    this.ticking = true;
    try {
      const year = dueYear(this.now(), this.timeZone);
      if (year === null) return;
      for (const guildId of Object.keys(this.state.data.guilds)) {
        if (own(this.state.data.christmasCards, guildId) === year) continue;
        const channelId = mainChannel(this.state, guildId);
        if (channelId) await this.send(guildId, channelId, year);
      }
    } catch (err) {
      this.log.warn(`Christmas card check failed: ${err?.message ?? err}`);
    } finally {
      this.ticking = false;
    }
  }

  async send(guildId, channelId, year) {
    let channel = null;
    try {
      channel = await this.client.channels.fetch(channelId);
      if (!channel || typeof channel.send !== "function") throw new Error(`channel ${channelId} not found or not a text channel`);
      await channel.send({
        content: "Merry Christmas! 🎄",
        files: [{ attachment: CHRISTMAS_CARD_FILE, name: path.basename(CHRISTMAS_CARD_FILE) }],
        allowedMentions: { parse: [] },
      });
      this.state.update((d) => put(d.christmasCards, guildId, year));
      this.log.info(`Christmas card posted in server ${guildId}.`);
    } catch (err) {
      const reason = explainError(err, channel?.guild, channel, postPermissionsFor(channel, CARD_PERMISSIONS));
      this.log.warn(`could not post the Christmas card to ${guildId}/${channelId} (will try again today): ${reason}`);
    }
  }
}
