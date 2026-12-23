# Installing the bot

The bot runs on the **same machine as Foundry VTT** so it can reach Foundry on its local address and read Foundry's data folder. It needs **Node.js 20 or newer**.

## 1. Create the Discord application

1. Go to <https://discord.com/developers/applications> and click **New Application**. Name it, for example, "Foundry".
2. **General Information** → copy the **Application ID**. This is `DISCORD_CLIENT_ID`.
3. **Bot** → click **Reset Token**, copy the token. This is `DISCORD_TOKEN`. Treat it like a password.
4. Recommended: still under **Bot** → *Privileged Gateway Intents*, **turn on *Server Members Intent*** and save (leave *Presence* and *Message Content* off). The bot uses it only to find each server's administrators for the [update notice](#update-notices), and only requests it when `UPDATE_NOTIFY` is `admins` (the default). Without it the bot still runs: Discord refuses the intent, the bot logs one warning (`The "Server Members Intent" is not enabled for this bot, so update notices will go to server owners only …`), connects again without it and sends update notices to server owners only.
5. **Installation** → under *Install Link* choose *Discord Provided Link*, and under *Default Install Settings → Guild Install* add the scopes `applications.commands` and `bot`, with these bot permissions: **View Channels**, **Send Messages**, **Send Messages in Threads**, **Embed Links**, **Read Message History** (to show a decided poll's result), **Create Events** (for `/planning-poll` and `/session set`), **Connect** (so those events can be held in a voice channel) and, if you want the bot to ping a role, **Mention @everyone, @here and All Roles** (or make that role mentionable).
6. Open the install link in your browser and add the bot to your server.

If you prefer to build the invite link yourself:

```
https://discord.com/oauth2/authorize?client_id=<APPLICATION ID>&scope=bot+applications.commands&permissions=17867065216000
```

## 2. Install on Linux (guided installer)

On the machine that runs Foundry, run the installer. It checks for Node.js 20+ (and offers to install it), finds your running Foundry server to suggest its user, port and data folder, asks for the Discord token and IDs, writes the configuration, and installs and starts a systemd service.

**Install on Linux**:

```
curl -fsSL https://raw.githubusercontent.com/dxcufgb/install/main/install.sh | sudo bash -s foundryvtt-discord-integration
```

or download `foundryvtt-discord-integration-linux.tar.gz` from the [latest release](https://github.com/dxcufgb/FoundryVTT-discord-integration/releases/latest), then:

```
tar xzf foundryvtt-discord-integration-linux.tar.gz
cd foundryvtt-discord-integration-X.Y.Z
sudo ./install.sh
```

The one-liner downloads `foundryvtt-discord-integration-<version>-linux.tar.gz` from the latest release, checks it against the release's `SHA256SUMS.txt`, extracts it and runs its `install.sh` with your options. The older one-liner, `curl -fsSL https://github.com/dxcufgb/FoundryVTT-discord-integration/releases/latest/download/install.sh | sudo bash`, still works and now checks the bundle's SHA-256 too. `install.sh` at the top of the archive runs `deploy/linux/install.sh`; both take the same options.

Press Enter to accept a suggested value in `[brackets]`.

| Option | Meaning |
| --- | --- |
| (none) | install or upgrade in place, interactive (asks for what it needs) |
| `--yes`, `-y` | non-interactive: no questions; missing required settings → clear error |
| `--auto-update` / `--no-auto-update` | turn automatic updates on / off as part of this install |
| `--enable-auto-update` / `--disable-auto-update` | turn them on / off on an existing install, nothing else |
| `--check-update` | only check: exit 0 = up to date, 10 = newer release available, other = error |
| `--update-now` | install the latest release now (same path as the daily updater) |
| `--uninstall` [`--purge`] | remove (keep / also delete settings and data) |
| `--help` | usage listing exactly these first, then the bot's own options |

The bot's own options:

| Option | Meaning |
| --- | --- |
| `--non-interactive` | same as `--yes` |
| `--token <bot token>`, `--client-id <id>` | Discord bot token and application ID (required for a new install with `--yes`) |
| `--guild-id <id>` | Discord server ID: slash commands appear there at once (optional) |
| `--data-path <folder>` | Foundry's user data folder (contains `Config`, `Data`, `Logs`) |
| `--app-path <folder>` | Foundry's install folder (optional) |
| `--url <url>` | Foundry URL as seen from this machine (default `http://localhost:30000`) |
| `--user <name>` | Linux account the bot runs as (default: the account running Foundry) |
| `--dir <folder>` | install folder (default `/opt/foundryvtt-discord-integration`) |
| `--timezone <IANA name>`, `--interval <seconds>` | timezone for restart windows; how often Foundry is checked (default 30) |
| `--no-start` | do not start the service after installing |
| `--version <tag>` | with the older one-liner (`install.sh` alone): install that release instead of the latest |

Unattended installs (scripts, Ansible, CI) pass everything on the command line:

```
sudo ./install.sh --yes --token <bot token> --client-id <application id> \
  --data-path /home/foundry/foundrydata --user foundry [--guild-id <server id>] \
  [--url http://localhost:30000] [--timezone Europe/Stockholm] [--interval 30] [--no-start] [--auto-update]
```

Afterwards:

```
sudo systemctl status foundryvtt-discord-bot     # running?
sudo journalctl -u foundryvtt-discord-bot -f     # live log
sudo nano /opt/foundryvtt-discord-integration/.env && sudo systemctl restart foundryvtt-discord-bot
sudo /opt/foundryvtt-discord-integration/deploy/linux/install.sh --uninstall [--purge]
```

Running the installer again upgrades in place and keeps your `.env` and `data/` folder. The installer also asks whether to install new releases automatically (off unless you say yes; see [Automatic updates](#automatic-updates)). If Foundry itself runs under systemd, you can make the bot wait for it by adding `After=foundry.service` (your unit's name) to `/etc/systemd/system/foundryvtt-discord-bot.service`.

## 3. Install on Windows (setup wizard)

Download `foundryvtt-discord-integration-<version>-setup.exe` from the [latest release](https://github.com/dxcufgb/FoundryVTT-discord-integration/releases/latest) and run it. The wizard:

1. Checks for Node.js 20 or newer and offers to download and install Node.js LTS if it is missing.
2. Asks for the Discord bot token, application ID and (optional) server ID.
3. Asks for the Foundry URL, Foundry's user data folder (pre-filled with `%LOCALAPPDATA%\FoundryVTT` when it exists), the timezone (`auto` uses the computer's) and how often to check Foundry.
4. Offers *Install new releases automatically* (unchecked by default; see [Automatic updates](#automatic-updates)).
5. Installs the bot under `C:\Program Files\FoundryVTT Discord integration`, writes the configuration to `C:\ProgramData\FoundryVTT Discord integration\.env` and registers a Scheduled Task *FoundryVTT Discord integration* that starts the bot at boot (as SYSTEM, without anyone logging in) and restarts it if it stops.

The Start menu folder has shortcuts to **Edit configuration** (stop and start the task afterwards in Task Scheduler), **Check configuration**, and **Run bot in a window (log)** for watching the log live. Running a newer setup upgrades in place and keeps the configuration; uninstalling asks whether to delete it.

`.env` holds the Discord token and the `data` folder the bot's state and the administration page's password hash, so only Administrators, SYSTEM and the account the bot's task runs as may use them (`deploy\windows\protect-config.ps1`, run by setup.exe, `install-task.ps1` and every automatic update, which also fixes installations made by older versions): `.env` gives that account read access, `data` modify access, and the settings folder itself (logs, the updater token) is for Administrators and SYSTEM only. Users, Everyone and Authenticated Users have no access, nothing is inherited from `C:\ProgramData`. That is why the three shortcuts ask for administrator rights. To edit `.env` by hand, use an editor started as administrator.

Silent install, for scripts:

```
setup.exe /VERYSILENT /SUPPRESSMSGBOXES /DiscordToken=<token> /ClientId=<application id> [/GuildId=<server id>] ^
  [/FoundryUrl=http://localhost:30000] [/DataPath="C:\Users\me\AppData\Local\FoundryVTT"] [/Timezone=Europe/Stockholm] [/Interval=30] [/AutoUpdate=1]
```

and `unins000.exe /VERYSILENT [/PurgeConfig=1]` to remove it again.

If you prefer not to use the setup wizard, the `-windows.zip` bundle contains the same files plus `deploy\windows\install-task.ps1`, which registers the scheduled task from an elevated PowerShell (`-RunAsUser` runs it as a specific account instead of SYSTEM). [NSSM](https://nssm.cc) also works if you want a real Windows service.

## 4. Configuration reference

All settings live in `.env` (`/opt/foundryvtt-discord-integration/.env` on Linux, `C:\ProgramData\FoundryVTT Discord integration\.env` on Windows). The installers write it for you; this is what the values mean:

```
DISCORD_TOKEN=<bot token>
DISCORD_CLIENT_ID=<application id>
DISCORD_GUILD_ID=<server id, optional>
FOUNDRY_URL=http://localhost:30000
FOUNDRY_DATA_PATH=<Foundry user data folder>
TIMEZONE=Europe/Stockholm
```

`FOUNDRY_DATA_PATH` is the folder Foundry calls *User Data* (it contains `Config`, `Data` and `Logs`). Typical locations:

| Platform | Default user data folder |
| --- | --- |
| Linux (Node install) | `~/.local/share/FoundryVTT` or whatever `--dataPath` points at (often `/home/<user>/foundrydata`) |
| Windows | `C:\Users\<user>\AppData\Local\FoundryVTT` |
| Docker (felddy image) | the folder mounted at `/data` |

`SESSION_SUMMARY_DIR` (optional) is where the Foundry module **dxcufgbs-session-summary** writes its session summaries, which the bot posts to a campaign's channel when its world goes back to setup (see [Session summaries](../README.md#session-summaries)). Leave it empty for the module's default, `session-summaries` in Foundry's Data folder (`<FOUNDRY_DATA_PATH>/Data/session-summaries`). If the GM changed the module's *Export folder* setting, put the same value here (relative to the Data folder), or an absolute path. The bot only reads that folder. A missing folder is not a problem: the bot works without the module, and `npm run check-config` says whether the folder exists.

`ADMIN_PORT` (optional) turns on the password-protected [administration page](../README.md#administration-page); set the password with `sudo node scripts/admin-password.js` in the install folder (Linux) or `npm run admin-password` (Windows, from the install folder in a PowerShell started as administrator: the data folder is not open to other accounts), then restart the bot.

`CHRISTMAS_CARD` (optional, on unless set to `false`): on 24 December, from 09:00 in `TIMEZONE`, the bot posts a Christmas card once in each server's `default` channel, or else in the first of its `status`, `world`, `session`, `updates` or `restart` channels. Servers without channels get none and nobody is tagged. The bot needs **Attach Files** in that channel; a failed send is tried again every ten minutes until midnight.

`DISCORD_GUILD_ID` makes slash commands appear immediately instead of after up to an hour. (Right-click your server → *Copy Server ID*; needs *Developer Mode* under Discord's *Advanced* settings.) The remaining variables are described in the [README](../README.md#configuration).

Check a configuration by hand: `node scripts/check-config.js [--env <file>]` validates it, probes Foundry and counts the installed systems and modules without touching Discord.

Running from source instead of an installer: `npm ci`, copy `.env.example` to `.env`, fill it in, `npm start`.

## 5. Set up channels in Discord

In your Discord server (as an administrator):

1. In the channel where you want everything by default: `/channel set type:default`
2. Optionally send specific kinds elsewhere, e.g. `/channel set type:updates channel:#foundry-updates`
3. `/channel mention role:@GM` to ping a role when Foundry goes down unexpectedly.
4. `/restart-window set start:04:00 duration:15` if Foundry restarts on a schedule.
5. `/test-message type:status` to confirm the bot can post there.

The bot must be able to **view** and **send messages** in each chosen channel (check the channel's permissions for the bot's role).

### Permissions, reinstalling and removing the bot

- Permissions can be changed after the bot has joined: *Server Settings → Roles →* the bot's role (or a channel's permission overrides). No reinstall is needed. The bot checks its permissions at startup and whenever its role or a channel changes, and if something is missing it says so **once** in the server's `status` channel (falling back to the `default` channel). Set one with `/channel set type:status`.
- When a command or button needs a permission the bot lacks, the reply says exactly which one, in which channel (or the server), and where to add it: *the channel → Edit Channel → Permissions* (add the bot's role and allow it), or *Server Settings → Roles →* the bot's role. A ❌ on a channel overrides the role. `/channel set` and `/campaign voice-channel` warn right away when the bot cannot post or hold events in the chosen channel.
- The one thing editing permissions cannot fix is a bot added **without the `applications.commands` scope**. The bot detects that and posts the invite link in the status channel; an administrator opens it and authorises again (the bot does not have to be removed first).
- The settings of a server (channels, mention role, game master role, campaigns, planned sessions, open polls) are kept in `state.json`, keyed by the server. They are **not** deleted when the bot is removed, so inviting it back restores everything and there is nothing to set up again. Deleting `state.json` or the data folder does reset it.

## Upgrading

Run the installer for the new version (the Linux one-liner or `sudo ./install.sh` from the new archive, or the new `setup.exe`; on Linux `sudo /opt/foundryvtt-discord-integration/deploy/linux/install.sh --update-now` fetches and installs the latest release). Both upgrade in place, register the slash commands of the new version (the bot does so again when it starts) and keep the data folder, whose `state.json` remembers your channels, windows and which updates were already announced, and the settings in `.env`: they write the settings they ask about and keep every other line (comments, `ADMIN_PORT`, `UPDATE_NOTIFY`, `SESSION_SUMMARY_DIR` and so on) as it is. Or let the bot update itself: see [Automatic updates](#automatic-updates).

## Automatic updates

Off by default. When turned on, the machine checks GitHub once a day for a newer release of the bot and installs it the same way as a manual upgrade, then restarts the bot. Nothing happens when the installed version is current; only a strictly newer full release is installed (drafts and pre-releases are ignored).

Each run:

1. asks `https://api.github.com/repos/dxcufgb/FoundryVTT-discord-integration/releases/latest` for the latest release and compares its version with the installed one (semantic versioning);
2. downloads the bundle for this platform (`foundryvtt-discord-integration-<version>-linux.tar.gz`, `-setup.exe`, or `-windows.zip` for an installation made from the zip) and checks its SHA-256 against the release's `SHA256SUMS.txt` (no checksum, no update; for a `setup.exe` from a release up to v1.3.2, which listed it only in `SHA256SUMS-setup.txt`, that file is used);
3. installs it with the release's own installer (`install.sh --non-interactive --no-start` on Linux, `setup.exe /VERYSILENT` on Windows; a zip installation gets the new files copied over the old ones);
4. puts `.env` back exactly as it was, byte for byte; `data/` is never touched, except that the release notes for the [update notice](#update-notices) are put there as `update-notice.json`, never through a link: they are written to a new file under a random name that is then renamed over `update-notice.json` (a data folder that is itself a link, or on Linux not owned by the bot's user, gets no notes; the bot then uses the bundled `CHANGELOG.md`). On Windows each run also gives `.env` and `data` the permissions described under [Install on Windows](#3-install-on-windows-setup-wizard);
5. restarts the bot. If the installer fails, or the bot was running before and does not stay up afterwards, the previous version is restored (Linux and zip installations; a failed `setup.exe` undoes its own changes). The rollback is checked as well: every restore step must succeed and, if the bot was running before, it must be running again 15 seconds after the restore. Otherwise the log says `ROLLBACK FAILED: <version> could not be restored; …` with the steps to recover by hand, and the update exits with an error. The backup is then kept instead of deleted (Linux: `/var/tmp/foundryvtt-discord-bot-update.*/` with `backup.tar`, `env.bak` and `unit.bak`; Windows, zip installations: the `backup` folder inside `fvtt-discord-update-*` in the temp folder of the account that ran the update, for the SYSTEM task usually `C:\Windows\SystemTemp` or `C:\Windows\Temp`); the log prints the exact path. Delete it once the bot runs again. Re-running the installer of the previous release (`install.sh` from its `-linux.tar.gz`, or its `setup.exe`/zip) also restores it; `.env` and `data/` are kept.

Only one update runs at a time, every request uses HTTPS with a timeout, and nothing is written into Foundry's folders.

**Linux** (a systemd timer, `foundryvtt-discord-bot-update.timer`, daily with up to an hour of random delay; the update runs as root because it runs the installer):

```
sudo /opt/foundryvtt-discord-integration/deploy/linux/install.sh --enable-auto-update     # turn on
sudo /opt/foundryvtt-discord-integration/deploy/linux/install.sh --disable-auto-update    # turn off
sudo /opt/foundryvtt-discord-integration/deploy/linux/install.sh --check-update         # is there a newer release? (exit 10 = yes)
sudo /opt/foundryvtt-discord-integration/deploy/linux/install.sh --update-now           # update now
sudo /opt/foundryvtt-discord-integration/deploy/linux/auto-update.sh --check              # the same check, always exit 0
sudo systemctl start foundryvtt-discord-bot-update                                        # update now, as the timer does
sudo journalctl -u foundryvtt-discord-bot-update                                          # what it did
systemctl list-timers foundryvtt-discord-bot-update.timer                                 # when it runs next
```

Or answer *yes* to the installer's question, or pass `--auto-update` (`--no-auto-update` turns it off) to an unattended install. Re-running the installer keeps the current choice. The updater runs as root, so the installer makes the program files root-owned (only `data/` and `.env` belong to the bot's account), and both turning it on and every run refuse an install folder, file or parent folder that another account can change, such as an in-place install from a checkout in your home folder. The same goes for the Node.js the bot runs with: install it system-wide (distribution packages or NodeSource), not with nvm in a home folder, or turning on automatic updates is refused.

**Windows** (a Scheduled Task, *FoundryVTT Discord integration update*, daily around 04:00 with up to an hour of random delay, running as SYSTEM):

- tick *Install new releases automatically* in the setup wizard, or pass `/AutoUpdate=1` (`/AutoUpdate=0` turns it off) to a silent install. A newer setup keeps the current choice;
- or, from an elevated PowerShell in `C:\Program Files\FoundryVTT Discord integration`:

  ```
  .\deploy\windows\auto-update.ps1 -Enable     # turn on
  .\deploy\windows\auto-update.ps1 -Disable    # turn off
  .\deploy\windows\auto-update.ps1 -Check      # is there a newer release?
  .\deploy\windows\auto-update.ps1             # update now
  ```

  For a zip installation, `install-task.ps1 -AutoUpdate` turns it on as well. Because the task runs as SYSTEM, `-Enable` refuses a folder that non-administrators can change; install under Program Files. If the bot task of a setup.exe installation was re-registered to run as another account (`install-task.ps1 -RunAsUser`), the updater refuses to run setup.exe, which would register it as SYSTEM again; update that installation by hand.

The log is `C:\ProgramData\FoundryVTT Discord integration\auto-update.log`. Uninstalling removes the task (Windows) or the timer (Linux).

**GitHub token (optional).** The repository is public, so no token is needed. GitHub allows 60 anonymous API requests an hour per IP address, which a daily check never gets near. For a private fork, or behind a shared address that runs out, put a token that can read the repository's releases in `/etc/foundryvtt-discord-integration/github-token` (owned by root, `chmod 600`; when `INSTALL_GITHUB_TOKEN` is set while the Linux installer turns automatic updates on, it is stored there if the file does not exist yet, after asking when interactive) or `C:\ProgramData\FoundryVTT Discord integration\github-token` (the updater restricts it to Administrators and SYSTEM). It is only ever sent to `api.github.com`, never to the download servers, and never logged.

## Update notices

When the bot starts on a newer version than it ran before (after an automatic or a manual upgrade), it sends one direct message to each server administrator: the owner and every member with the *Administrator* permission of each server the bot is in, one message per person listing their servers. It contains the changelog of the new version (the GitHub release notes when the auto-updater installed it, otherwise the version's section of the installed `CHANGELOG.md`) and a link to the release. Each version is announced at most once; the very first start only records the version. Members who do not accept direct messages from server members are skipped (logged).

`UPDATE_NOTIFY` in `.env` chooses who gets it: `admins` (default), `owner` (only server owners) or `off`. Finding the administrators needs the *Server Members Intent* (see step 1.4). With `admins` and the intent not enabled, the bot logs a warning at every start and behaves as `owner` (notices go to server owners only); enable the intent, or set `UPDATE_NOTIFY=owner` to silence the warning. `owner` and `off` do not request the intent.

## Troubleshooting

- **Slash commands do not appear, or are the old ones after an update**: the installers register the commands of the installed version, and the bot registers them again every time it starts (a failure is retried for a few minutes; see the log). Global commands (no `DISCORD_GUILD_ID`) can take up to an hour to change, and Discord clients keep the old list until they are restarted (Ctrl+R on desktop, or close and reopen the app). Set `DISCORD_GUILD_ID` for instant registration, or run `node scripts/register-commands.js` by hand. When `DISCORD_GUILD_ID` is added, changed or removed, the bot empties the set it registered before (remembered in `data/state.json`), so the old commands do not stay next to the new ones. The bot must have been invited with the `applications.commands` scope.
- **"Only server administrators can use this command"**: configuration commands require the *Administrator* permission in that server.
- **Foundry shows as down but is running**: check `FOUNDRY_URL`. Use the local address (`http://localhost:30000`), not a public hostname behind a proxy that might need authentication. `curl http://localhost:30000/api/status` should return JSON.
- **No update messages**: `FOUNDRY_DATA_PATH` must point at the user data folder and be readable by the user the bot runs as. `/updates list` shows what the bot sees. The first scan is silent on purpose.
- **Warning "The "Server Members Intent" is not enabled for this bot, so update notices will go to server owners only"**: the bot runs normally, but update notices reach only server owners, not every Administrator. To include administrators, enable the intent in the Developer Portal (your application → **Bot** → *Privileged Gateway Intents* → *Server Members Intent* → Save) and restart the bot (`sudo systemctl restart foundryvtt-discord-bot`, or end and start the task in Task Scheduler). To keep owner-only notices, set `UPDATE_NOTIFY=owner` in `.env` and the warning goes away.
- **No session summary after a session**: the campaign bound to the world needs its own channel (`/campaign edit`), the module must have exported the session (it writes `index.json` and `session-…json` into the summary folder; `npm run check-config` shows the folder), and only sessions that ended within the last 24 hours are posted. With `LOG_LEVEL=debug` the log says why nothing was posted when the world stopped. The administration page lists the recent summaries and where they went.
- **Administration page does not open**: `ADMIN_PORT` must be set and a password saved (the log says "no password yet" otherwise); restart the bot after both. Open `https://`, not `http://`. "unknown host name": add the name you use to `ADMIN_HOSTS`.
- **Nothing is posted**: `/channel list` shows the routing; `/test-message` tests a channel. Look at the log (`journalctl -u foundryvtt-discord-bot` on Linux, *Run bot in a window* from the Start menu on Windows).
- **Windows: the task is there but the bot is not running**: open Task Scheduler and look at the task's *Last Run Result*; run *Check configuration* from the Start menu. If Node.js was installed during setup and the bot still does not start, reboot once so the new PATH is picked up by the task.
