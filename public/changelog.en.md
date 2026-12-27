# PVEMon ChangeLog
History rebuilt from the first numbered version. Most recent first.

## 3.7.1 · 27/12/2026
- **Atalaya 1.1.1: the widget ↻ button no longer opens a window.** A circle spins on the widget itself while it refreshes.
- **Without VPN:** only the "disconnected" card shows, without dimming the screen. It gives the time of the last data, in red only if older than one hour.

## 3.7.0 · 27/12/2026
- **Atalaya 1.1.0: a rebuilt widget.** Choose the text size (Normal, Large or Extra large) when you add it and later in its settings. It follows the phone's light or dark mode, shows the Atalaya icon, a large title and time and a ↻ button that is easy to hit.
- **More data on the large widget:** disk and temperature of each node, and how many VMs, LXC and containers are running, with the names of the stopped ones. Temperature only shows for nodes with SSH access set up; only monitored VMs and containers are counted. Needs server 3.7.0.

## 3.6.1 · 26/12/2026
- **Atalaya 1.0.1: the widget now changes when you stretch it.** On some phones (seen on Samsung) enlarging it kept showing only the three small rows.
- **Atalaya version on screen:** at the bottom of the menu, next to the server version, and on the connection screen.

## 3.6.0 · 26/12/2026
- **Atalaya 1.0.0: home screen widgets.** One widget you can stretch from 2×2 to 4×4: nodes and machines, backups, active alerts and the failed backup, depending on what fits. It refreshes every 15 minutes and with the ↻ button. After more than an hour without data the time and button turn red; if tapping it cannot connect, it tells you to turn on the VPN or go back to your local network. Needs PVEMon or BCKMon 3.6.0.
- **User menu on short phones:** it now scrolls. In Atalaya, swiping inside a menu no longer reloads the page.
- **DagaLab.** Its logo appears on the sign-in screen, at the bottom of the menu and on the Atalaya connection screen.

## 3.5.0 · 26/12/2026
- **Security in kiosks (PVEMon only, administrators only).** New «Security · CrowdSec» tile for your panels: IPs blocked now, new in 24 h, the most frequent reasons and active alerts, without showing any IP address. Add it from the panel editor, under «Summaries and text».
- **Screenshots and manual up to date.** The manual and the project website now show the new icon and the Security, Docker › Image updates and Devices screens.

## 3.4.0 · 26/12/2026
- **New icons.** PVEMon gets a new icon (a lighthouse inside a hexagon) on the web, the installed app, the browser tab, notifications, the manual and the project website. BCKMon keeps its own. If you use the installed app, the icon updates the next time you open it; on a phone you may need to reinstall it to see it.
- **«Part of Centinela».** Next to the icon of the Centinela family (PVEMon, BCKMon and Atalaya), on the sign-in screen and at the bottom of the menu, with «by Dagarin». The Atalaya app shows the same (version 0.1.1).
- **«Open Arcane» button** in Docker › Image updates. If you enter your Arcane address (optional), a button appears to open it and update from there. PVEMon still never touches Docker: it only watches and notifies.

## 3.3.0 · 19/12/2026
- **New family brand: Centinela.** PVEMon, BCKMon and Atalaya are now «part of the Centinela family, by Dagarin». Only texts change: it shows on the login screen, in the menu, in the READMEs and in the manual (cover and footer). Icons, colours and application names stay the same, and nothing changes in your installs, Docker images or the Atalaya app.

## 3.2.1 · 19/12/2026
- **Important fix for 3.2.0:** while checking Docker images, PVEMon could shut itself down and restart (the container showed as «exited with code 1»). Fixed. If you installed 3.2.0, please update.

## 3.2.0 · 19/12/2026
- **Docker image update notices (PVEMon only).** PVEMon compares the image of every running container with the one in its registry (Docker Hub, GHCR, lscr.io…) and notifies you **once** when there is a newer one; if another update shows up, the notice lists **all pending ones**. While any remain, a weekly reminder (configurable, or none). It arrives through your usual channels and stays open in Alerts until you update. On the Docker tab: an «Image updates» card (check every 6, 12 or 24 hours, «Check now», monitored containers only) and an «Update available» tag in the lists. PVEMon **updates nothing**: it only notifies.
- **Important for this feature:** the socket-proxy of every Docker host now needs `IMAGES: 1` besides `CONTAINERS: 1` (the Docker tab shows the updated YAML). Without it that host reports «IMAGES=1 missing» and the rest keeps working. Stopped containers, digest-pinned ones, local images and private registries are skipped.
- **Devices (PVEMon and BCKMon).** Under **Customise › Profile › Devices** you generate a code (and a QR) for every phone. With it an app signs in without user name or password; each device can be removed instantly. A device cannot change the password, 2FA or manage other devices. Only a fingerprint of the code is stored, never the code.
- **Atalaya (Android APK) in the `android/` folder.** A wrapper around the web that connects to your PVEMon or BCKMon at the address you give it (for example the local one, over VPN) and, if it cannot connect, asks «Is your phone connected to the VPN?» with shortcuts to WireGuard or Tailscale. Built and signed on GitHub with the `atalaya-vX.Y.Z` tag; instructions in `android/INSTALAR.md`.
- `/api/health` now reports the edition (`app`: pvemon or bckmon).

## 3.0.0 · 01/12/2026
- **Security · CrowdSec (PVEMon only, administrators only).** New «Security» tab that reads your CrowdSec local API with a read-only bouncer key (stored encrypted and never shown again): IPs blocked now and new in 24 h, community list (count only), latest block, hourly chart of blocks with its own history (7, 30 or 90 days), breakdown by reason and an IP table with search. Summary card on the Status screen.
- **Light on your network:** the state is checked every minute (a few bytes), the blocks every 5 minutes (1 to 15 as you like, a few KB) and the community list, which weighs several MB, is only counted at most every 6 hours.
- **Security alerts** in the Alerts list and through Telegram, webhook, Teams, push and e-mail (to administrators): CrowdSec not responding (critical), spike in blocks, one of your own IPs gets blocked (critical, with the command to unblock it), new block reason (off by default) and no data or invalid key.
- **Read-only API:** new `/api/v1/crowdsec` and a `crowdsec` block in `/api/v1/summary`.
- **Wizard to create e-mail formats** (Settings › Backups › Other backups › By e-mail › «Create a format with the wizard»): paste a sample e-mail and, step by step, point out the backup name, the source, the «went well» word and the «fails» word. It warns if a word also appears in an e-mail that went well, tests the format with your sample e-mails and only saves if you confirm. All local, no artificial intelligence.
- Includes everything from 2.5.0 (backup grid, editing in a window, NFS picker, self-updating alerts notice) and the new manual with the CrowdSec and wizard chapters.

## 2.5.0 · 01/12/2026
- **Backup grid view** (now the default) in **Backups** and in **Settings › Other backups**: one row per backup with the status dot (green, yellow or red), the type icon, the name, the source and the date of the last successful backup; failing ones come first and show the reason. A button at the top switches to the usual detail view and the app remembers the last one you used (per browser).
- **Editing a backup in a separate window** with all its data (name, type, NFS path, days and hours limit, minimum size), the error and the last file found, and a single «Save». In the Settings grid each row has a pencil; in Backups, a backup with an error opens its editor directly (administrators only). Otherwise it opens the detail page.
- **Detail page of a backup with a problem:** «Configure this backup» button (administrators).
- **Settings › backups:** the buttons of each backup (Check now, Edit, Duplicate, Remove) sit in a band with the same size and order everywhere.
- **NFS folder picker:** the field title changes depending on whether you pick a file or a folder, and the «↰ Up» row is always shown (from the shared folder it goes back to the server's folder list).
- **Alerts notice in the header:** it updates by itself every 15 seconds and when you return to the tab; you no longer need to sign out and in for it to disappear.
- Combined PVEMon + BCKMon **manual** with the new design (cover, contents with page numbers, numbered chapters) and more detail, in Spanish and English.

## 2.4.4 · 16/11/2026
- **Mobile:** the header no longer overlaps the title with the navigation buttons (Status, Backups, Kiosk): they now sit on the right next to the avatar, and the alerts notice drops to a second line.

## 2.4.3 · 15/11/2026
- **Fixed:** the Panel (server summary), the e-mail backups panel, the kiosk «Backup status» element and `/api/v1/summary` reported backups as fine when there was **no successful backup at all** (for example a green «Backups: 0 OK»). Now, with no successful backup, «No backups» is shown as a warning, machines without a backup are counted separately and the API summary no longer says `ok`.

## 2.4.2 · 15/11/2026
- **Fixed:** if Proxmox does not allow reading the contents of a backup storage (permission or connection), the VM/LXC backups showed as "no backups" **with no warning at all**. The error is now shown with its reason.
- The commands that grant the Sys.Syslog permission now give the token **PVEAuditor + MonSyslog** on `/nodes`: in Proxmox a permission on a more specific path replaces the one inherited from `/`, and with only `MonSyslog` the token lost read access (Sys.Audit) on the nodes. Manuals and guides updated.

## 2.4.1 · 15/11/2026
Consolidation release: no new features, to leave a clean and stable base.
- **Renewed manual** (PVEMon and BCKMon, Spanish and English): cover with the new logo, new sections on **colours, theme and icons**, **failed logins to Proxmox** (with the commands to grant the permission) and **kiosk elements**, new screenshots with sample data and up-to-date news.
- **Installation guide from scratch** (4 PDFs): Docker Compose, Docker Hub (`docker run`) and graphical managers (Arcane, Portainer, Dockge, Synology), first sign-in, HTTPS with Nginx Proxy Manager, maintenance and common problems. New menu link: **Installation · PDF**.
- **Code clean-up:** removed unused functions and variables on server and client, orphan CSS and a small leftover of test-only code; the compiler now warns about unused code. 0 vulnerabilities in dependencies. Data read from the Proxmox log is length-limited.
- The console help (`cli.js`) now lists `reset-2fa`.
- Fixed in the manual: the first administrator is created with `create-admin`, not from the web.

## 2.4.0 · 15/11/2026
- **Failed Proxmox logins (PVEMon only):** new card on each node (and a summary on Home) showing failed login attempts in the last 24 h and 15 min, the most active IP and the latest events. Read from the `pvedaemon` log every 5 min. The token needs the **Sys.Syslog** privilege on `/nodes`; if missing, the card says so. An expired-session notice from the Proxmox web UI also counts as a failure.
- **Telegram alert:** new rule "Failed Proxmox logins" (more than 4 failures in 15 min). New metrics `auth.fail` and `auth.fail.recent`. `/api/v1/summary` now includes a `security` block.
- If the permission is missing, the card shows the exact commands for that node (Sys.Syslog role for the token) with a **Copy** button. Kiosk element titles are larger.
- **Kiosk:** new **"Backup status"** element (green when all is well, red listing failing backups) and **"Backup detail"**.
- Smaller uptime-counter smiley.
- **New "Atalaya" brand:** tower with ring and waves for PVEMon, tower inside a shield for BCKMon, in all five palettes. Simplified version for favicon and notification badge.

## 2.3.4 · 12/11/2026
- **Backups panel:** the «Alarm in» column is now called **«Status»** and shows only the face and the counter (no text). The column that said «State» (Correct / Error…) is now called **«Result»**.
- **Counter:** the word «days» no longer follows it. It counts **days** while more than a day is left; then **hours:minutes** (HH:MM) and, in the last hour, **minutes:seconds** (MM:SS), ticking live.
- Backup sheet: same counter, without «days» after it.

## 2.3.3 · 12/11/2026
- Backup sheet: the «Stop monitoring / Monitor» button now lines up with the last line of the card and no longer sticks out.

## 2.3.2 · 12/11/2026
- **Clearer backup sheet:** the top card («Backup · running» and «Source») is removed, as it repeated what the state already says. The **Stop monitoring / Monitor** button moves to the main card, bottom right.

## 2.3.1 · 12/11/2026
- **Settings cards with a title band:** every card with an inner title now carries the same colour band, separated from the content, as «Active» and «Latest alerts».
- **Backups by mail:** «Copias que llegan por correo» becomes «Backups by mail» and sits in its own card, like the e-mail accounts. Text is centred with its icon and the Edit/Remove buttons line up with the title (also on accounts and sources).
- Settings › Backups (BCKMon): the «Copies» tab is gone, as it no longer made sense.
- **Menu:** Theme now comes first.
- **Each backup’s sheet:** the repeated «Correct» and age cards (and range buttons) are removed and, next to the state, a **face with a counter** like PVEMon’s uptime one is added: it changes face and colour as the alarm date approaches, and is in crisis if the backup failed or the date has passed.
- **App name:** «PVEMon» and «BCKMon» are always written with that exact capitalisation (before, «bckmon» or «pvemon» appeared in several texts, e.g. the heartbeat).
- PDF guides updated with all of the above.

## 2.3.0 · 12/11/2026
- **Updated manuals, and the first one exclusive to BCKMon.** Four PDF guides (PVEMon and BCKMon, in Spanish and English) with new screenshots, downloadable from the menu: **Manual · PDF**, below the © line (in your language and for your edition). They are generated with `tools/manual/build.py`.
- **Menu reordered:** **Log out** now sits right after the options (no separator), and **Theme** moves to the bottom, on a single line with the three buttons (Auto, Light, Dark) smaller and with an icon.
- **Header:** the navigation buttons are now centred on the page (they used to drift to the right).
- **The weekly summary moves to Settings › Notifications**, below the e-mail card, titled **«Send weekly summary»**; the Summary tab under Backups is gone.
- **Alerts:** the title and the «Backup with a problem» rule are merged into one card, with «For N min [severity]» and Save on one line and the checkbox below.
- **E-mail formats better explained:** the machine and task fields are renamed («fixed name» / «pattern that extracts it from the e-mail», with an example) and a full worked explanation is added.
- **Backups:** the application’s own backup comes first and is named «PVEMon backup» / «BCKMon backup».
- Fixed: in the Backups panel, the reason of a backup with a problem overflowed the row and misaligned the columns.

## 2.2.4 · 08/11/2026
- **The application’s own backup now appears in the Backups panel** as one more backup (administrators only), in its own card: status (OK / error / old), last successful, size and “Alarm in”, with its own monochrome icon that follows the palette and light/dark mode. Clicking it opens Settings › System › Backups. It shows up as soon as you enable automatic backup or make the first one. It turns “old” if longer than expected passes (the longest gap between scheduled backups plus 3 hours).
- The Settings tab pills are no longer transparent: they have a solid background almost identical to the page’s.

## 2.2.3 · 08/11/2026
- **Automatic backup: new Microsoft OneDrive destination** (personal or business account), with the same folder browser. Authorise it with `rclone authorize "onedrive"`; pvemon detects the account’s drive by itself when saving.
- Dropbox, Google Drive and OneDrive: if rclone renews the access token, pvemon stores the new one (encrypted) so backups do not stop working over time.

## 2.2.2 · 08/11/2026
- Automatic backup: fields with a button (“Destination folder” + “Choose folder…”, “New folder name” + “Create folder”) are now aligned.
- Clearer message when the NFS server answers “read-only”: the NFS rule applied to pvemon’s IP does not allow writing.

## 2.2.1 · 08/11/2026
- **Settings reorganised** so they are not so long:
  - **Backups** (new): tabs **PVE backups**, **Other backups** and **Summary** (the weekly summary that used to be in System). In BCKMon: **Backups** and **Summary**.
  - **System** now has three tabs: **BCKMon export** (move backups between applications), **External services** (heartbeat and Home Assistant API) and **PVEMon backups** (automatic backup to a destination and restore from a file).
  - The manual “download encrypted backup” button is gone: automatic backups cover it.
- **Automatic backup: NFS destination** (NFSv3, with pvemon’s own client, nothing is mounted). The browser shows the folders the NAS exports, lets you create subfolders and also works for restoring. The NAS must allow pvemon’s IP to write (on Synology: read/write NFS rule with “Map all users to admin”).
- The “Powered on since” card now reads **“Powered on for”**, so it fits on one line.

## 2.2.0 · 07/11/2026
- **Automatic backup to a destination** (Settings → **Backup**, administrators only). It stores the usual encrypted backup (configuration, users, keys and notices) wherever you choose and deletes the oldest ones:
  - **Destinations**: a folder on the server (a mounted folder works too: USB drive, NFS NAS…), an **SMB/CIFS network share** (Synology, Ugreen…), **SFTP/SSH**, **Dropbox** and **Google Drive**. The last four use **rclone**, which is now included in the image.
  - **Folder browser**: after choosing the destination, press “Choose folder…”, browse, open folders, create a new one and pick it. “Test connection” checks user, password and folder.
  - **Schedule**: pick the **days of the week** and one or more **times** (up to 6 a day) and how many backups to keep (older ones are deleted). The server time and the next backup are shown. If pvemon was off at that time, the backup runs as soon as it starts that same day. If a backup fails, administrators are notified by e-mail and Telegram.
  - **Encryption**: backups are encrypted with a password you set (minimum 8 characters), stored encrypted in the database. Destination passwords and the Dropbox/Drive token are also stored encrypted and never shown again.
  - **Restore from the app**: “Show backups at the destination” lists what is there and **Restore** downloads, checks and applies it (pvemon restarts; the previous configuration is kept just in case). There is also “Back up now”.
  - Dropbox and Google Drive: authorise the account with `rclone authorize` on a computer with a browser and paste the token into the screen (the screen explains it). A mounted folder is needed for “Server folder” (example in `docker-compose.yml`).
- **Backups**: the “Last successful” data is centred in its column.

## 2.1.3 · 07/11/2026
- **Backups**: the table headers fit on a single line; “Backup type” becomes **“Type”** and “Alarm in” replaces the longer title (the full text remains as a tooltip). Columns readjusted so status and size don't wrap.

## 2.1.2 · 07/11/2026
- **Backups**: tidier backups table. The “Monitored” traffic light, the status and “Alarm in” are centred under their titles, the size is right-aligned and wider, and “Last successful” shows only the date (no “… ago”).

## 2.1.1 · 07/11/2026
- **Backups**: the backups table has two new columns, **Backup type** (Proxmox, Synology Hyper Backup, Duplicati, NFS file…) and **Monitored** (green/red traffic light).
- You can **sort by any column** by clicking its title; the active column is highlighted and an arrow (▲ ascending, ▼ descending) shows the direction. Clicking again reverses the order. On mobile there is a “Sort by” selector with a direction button. Default: Status ascending (problems first).

## 2.1.0 · 07/11/2026
**First stable release of the 2 series.** It gathers everything from betas 2.0.0-beta.1 to beta.16 (see below). You can go back to 1.5.7 at any time (`docs/VOLVER-A-1.5.7.md`); the database does not change.
- New format-template dropdown with a **“Blank template”** option that clears the form so you can start from scratch.
- Dropdowns have their own, clearer arrow, visible in light and dark mode.
- The “Beta” tag is removed from the header and the login: it will show up by itself on any future version with a hyphen (for example 2.2.0-beta.1).

## 2.0.0-beta.16 · 07/11/2026
- **Ring headers**: the “used/total” text moves below the title (no more misalignment) and on the right there is a **traffic light** based on the usage percentage: green below 80 %, yellow 80–95 %, red above 95 %. Applies to nodes, machines and containers.
- **Built-in Synology Hyper Backup format**: the switch is now a clear button (“Turn off / Turn on built-in format”) with its state (“on / off”) next to the name.
- **Format templates**: the buttons become a dropdown with Duplicati, Cobian, Synology Hyper Backup and **Proxmox** (“vzdump backup status” emails: source = node from the subject). Choosing one fills in the form and tells you what is still missing.

## 2.0.0-beta.15 · 07/11/2026
- The three rings (CPU, Memory and Disk) now sit **above** the table, both in the nodes panel and on each machine's page.
- **Container page**: it now also shows its three rings (CPU, memory and disk) relative to the machine hosting it.

## 2.0.0-beta.14 · 07/11/2026
- **Nodes**: the three rings (CPU, Memory and Disk) now sit in one row, below the machines table, without legends. Texts are shortened to “4.2/12 threads”, “8.9 GB/15 GB” and “75 GB/326 GB”, and the table now has CPU, Memory and Disk columns (used/assigned).
- Selecting a table row (or a slice of any ring) highlights that machine in all three rings and the % in the centre changes to that machine's; with nothing selected it goes back to the total.
- **Machine page**: a single card with its containers table (CPU, Memory and Disk) and, below, the three rings with the same behaviour. A node's page also shows all three indicators now.

## 2.0.0-beta.13 · 07/11/2026
- **Per-machine table** above each node's rings, with columns CPU (“2.4 of 4 threads”), percentage and memory, plus a node total row. Hovering (or focusing) a row, or a slice or line of any ring, highlights that machine in all three rings (CPU, Memory and Disk) at once. Clicking opens its page.
- CPU card: the legend shows “x of y threads · percentage” per machine and the header “x threads in use of N”.

## 2.0.0-beta.12 · 07/11/2026
- **“CPU” card** on each node, next to Memory and Disk: a ring with the real processor usage in the centre (“of N threads”) and the split by machine (threads each one is using right now), “System and others” and “Free”.
- **Independent sessions**: BCKMon uses its own session cookie (`bckmon_sid`), so signing in to PVEMon and BCKMon from the same browser and IP (different port) no longer logs you out of the other application. PVEMon is unchanged. In BCKMon you have to sign in once after updating.
- **Synology Hyper Backup format**: new switch to turn off the built-in format (Settings › Backups › Other backup programs) and use only custom formats.
- **Sample templates** for custom formats for Duplicati and Cobian: they fill in the “Add a new format” form so you can adjust it with a real email.

## 2.0.0-beta.11 · 01/11/2026
- **Colour palettes** in both applications: Aurora (cyan/violet, PVEMon's), Lima (green, BCKMon's so far), Cobre (copper), Índigo and Grafito (graphite). Each has dark and light mode and its own logo (app icon, favicon and PWA manifest). By default PVEMon stays on Aurora (unchanged) and BCKMon moves to Cobre. Pick it in Personalize by clicking the logo; it is saved per user.
- **Personalize** reorganised: a “Profile” tab with a single card (photo, language, colour, password and two-step verification) and a separate “Notifications” tab. Language is no longer in the user menu.
- **Login**: language is now a small dropdown on the left of the footer (Spanish by default), so it is not mistaken for the sign-in button.
- “PVEMon” is now written in capitals in the PVEMon edition texts (some screens used to show the name in lowercase).

## 2.0.0-beta.10 · 01/11/2026
- “BCKMon” is now written in capitals throughout the BCKMon edition (it used to show “bckmon” in the heartbeat card and its help).
- Backups using the built-in Synology Hyper Backup format have their own icon (a blue NAS) in the backup lists and in settings.
- Docker image based on Debian 13 (`node:22-trixie-slim`) instead of Debian 12: fewer known vulnerabilities in the Docker Scout report. The application's own code and dependencies were already clean.
- Own repository for BCKMon: the GitHub Actions workflow builds only the image of the repository it runs in (PVEMon → `dagarines/pvemon`, BCKMon → `dagarines/bckmon`). Includes a BCKMon README and docker-compose.

## 2.0.0-beta.9 · 01/11/2026
- The rules of the built-in Synology Hyper Backup format (Backup_local, external NAS…) can now be seen under “Other backup programs”, with a **Create editable copy** button that generates an equivalent custom format with every field editable. Custom formats are applied before the built-in one.
- Custom formats have a new field: “Ignore if the subject contains…” (for notices that are not a backup, such as integrity checks).

## 2.0.0-beta.8 · 01/11/2026
- New: **Duplicate** button for custom email formats (“Other backup programs”). It creates a copy with another name and opens the form with all its fields (subject, sender, text, good/bad words, source and task) so you can change what you need. Handy for similar formats or when an email's format changes.

## 2.0.0-beta.7 · 01/11/2026
- Editing a backup that arrives by email now shows all its fields: source, name and the deadline (days and hours) after which it warns if no successful backup arrives, with a “Use the source limit” button.
- Editing a file check shows its source and has a **Test** button to check the connection before saving.
- **Cancel** button also on the add-file-check form.

## 2.0.0-beta.6 · 01/11/2026
- Fixed: mail accounts (a code-ordering error in beta 4) and backups arriving by email (an old bug: the edit form broke) could not be edited. They can be edited again in PVEMon and BCKMon.
- New: **Duplicate** button for mail accounts (the copy is disabled and keeps the same password) and for file checks (same path and limits, different name). The edit form opens so you can adjust what you need. Backups arriving by email cannot be duplicated: they are created on their own with each email, and a copy with no emails of its own would always stay “no data”.

## 2.0.0-beta.5 · 01/11/2026
- Fixed: the BETA tag in the header no longer takes up width. It is now a small superscript attached to the name, so on mobile the menu and avatar no longer get misaligned (PVEMon and BCKMon).

## 2.0.0-beta.4 · 01/11/2026
- New: **several mail accounts**. In Settings › Backups you can add, edit, test and remove accounts; each one has its own folders (inbox, processed, excluded), its own mark-as-read option and its own switch. The account you already had becomes the first one automatically (the old setting is left untouched, in case you go back to 1.5.7). Excluded senders and custom formats apply to all of them.
- New: Settings › Backups is reorganised into three views: **By email** (accounts, backups arriving by email, excluded senders, emails that are not understood and custom formats), **By file** (NFS checks and the backups checked that way) and **By source** (each NAS or computer with all its backups).
- New: the sign-in screen shows the version (and BETA).
- Moving backups between applications: mail accounts are exported with their password (the file is encrypted) and, when imported, are left **disabled**, so PVEMon and BCKMon do not read and move the same emails at once. Files from beta 2 and 3 are still valid.

## 2.0.0-beta.3 · 01/11/2026
- Backups can now be moved **in both directions**: export from PVEMon and import in BCKMon, or export from BCKMon and import in PVEMon (Settings › System has both cards in both applications). Same file format (`.bckmonx`); it only adds what is missing.
- New `actualizar.sh` script to update both local images and containers from a zip in `/opt`.

## 2.0.0-beta.2 · 01/11/2026
- New: **Export to BCKMon** (PVEMon, Settings › System). Creates an encrypted file (`.bckmonx`) with only what BCKMon needs: backup sources, backups, IMAP mail, excluded senders, custom formats and file checks (NFS), with their history. It does not include Proxmox servers, Docker, users, kiosks or alerts.
- New: **Import from PVEMon** (BCKMon, Settings › System). It only adds what is missing and replaces nothing; mail is configured only if BCKMon has none yet. The mail password is re-encrypted with BCKMon's own `SECRET_KEY`.
- Fixed: BCKMon could keep showing the PVEMon icon if the browser had it cached at the same address (icons are cached for 30 days). BCKMon now requests its icons from its own address.

## 2.0.0-beta.1 · 01/11/2026
- **Beta version.** The header shows “BETA” while the version carries “-beta”. The stable one is still 1.5.7 (`dagarines/pvemon:1.5.7`); on Docker Hub `latest` does not point to the beta. How to go back: `docs/VOLVER-A-1.5.7.md`.
- **BCKMon is born**, a second application built from the same code and focused only on backups: you get it with `EDITION=bckmon` (image `dagarines/bckmon`). Different name, icon and colours (greens), Backups is the home screen, Settings reorganised (Backups, Backup alerts, Notifications, Users, System), no nodes, VMs, LXC, Docker, disks or updates, and the read-only API only offers backups and alerts. It does not connect to Proxmox or Docker, nor scan the network.
- PVEMon stays exactly the same (apart from the “BETA” badge). The database does not change: `data/` also works with 1.5.7.
- Internal: new `EDITION` variable (`pvemon` by default) and `/brand.js`, `/manifest.webmanifest` and icons for each edition.

## 1.5.7 · 01/11/2026
- New: a third folder in “Mailbox where the backup notifications arrive”: “Folder excluded emails are moved to”. Emails from excluded senders are moved there **without being marked as read**, so you can review them and decide whether they still need to be excluded. Leave it empty not to move them. It works even if “Mark as read and move” is off. The folder is created if it does not exist.
- Excluded emails no longer appear in the “not moved” notice when this folder is set.

## 1.5.6 · 01/11/2026
- Improved: the mailbox status line now says which emails in the inbox folder were not moved and why (format not recognised, type of email that PVEMon ignores, excluded sender, or the source “X” has not been added).

## 1.5.5 · 01/11/2026
- Fixed: with “Mark as read and move”, emails of a task set to “Stop monitoring” always stayed in the inbox folder. They are now moved too (the source is added and the email is recognised).
- New: after each check, the mailbox status line says how many emails in the inbox folder were not moved and why (“not moved: N (their source is not added or the email is not recognised)”). To get them moved, add their source under “Backup sources”.

## 1.5.4 · 01/11/2026
- Fixed: with “Mark as read and move” on, emails that PVEMon had already read in an earlier check (for example because you turned the option on later, or a previous attempt failed) were never marked or moved to the processed folder; only newly arrived ones were. They are now handled too.
- Improved: every field in Settings (mail, notifications, users, backups, API, kiosks…) now has a visible title above it that does not disappear once it is filled in. The example stays inside the field.

## 1.5.3 · 01/11/2026
- New on GitHub: forms to open Issues (bug and suggestion) in Spanish and English, asking for version and logs and warning not to paste keys or IPs. Nothing changes in the application.

## 1.5.2 · 01/11/2026
- Fixed: the read-only API (`/api/v1/backups`) left out backups that the Backups screen did show: those of unmonitored items and newly added tasks that did not have a status yet. It now lists every backup PVEMon knows, with a new `monitored` field, and a new task appears as “none” until its first evaluation.
- The summary (`/api/v1/summary`) and its “ok” still count only monitored backups, like the alerts.
- Home Assistant: if your sensor counts backups with `backups | length`, use `backups | selectattr('monitored') | list | length` to count only the watched ones.

## 1.5.1 · 01/11/2026
- Fixed: in the kiosk (view and editor), any tile of a node, VM, LXC, container or backup showed “T is not a function” instead of the tile. It was a 1.5.0 bug (a function parameter hid the translation function).
- Fixed: each user’s “My notifications” screen had the same naming problem and could not be opened.
- Fixed: in the weekly summary, the day selector appeared in Spanish in the English interface (lunes, martes…).
- Examples in the interface and in the changelogs now use generic data (email, IP and file name).
- User guide as a PDF, in Spanish and English, with new screenshots made with fictitious data; download it from the README.
- Internal: the browser cache is now `pvemon-v90`.

## 1.5.0 · 31/10/2026
- **PVEMon is now available in two languages: Spanish and English.** Spanish is the default. Change it with the **Español / English** selector on the login screen and in Menu → Language. Your choice is remembered in the browser and in your user, so on another device it appears in your language when you log in.
- Everything is translated: screens, help texts, kiosks and the panel editor, the ChangeLog, server errors and messages, alerts and their rules, emails, push notifications and the weekly summary. Each person receives notifications in their own language. Channels with no specific user (Telegram, webhook and Teams) use the language of the oldest administrator.
- Dates, times and decimals follow the chosen language (decimal comma in Spanish, decimal point in English).
- The read-only API (/api/v1) does not change: it stays in Spanish so nothing that already uses it breaks.
- Security: dependencies updated (`@fastify/static` 10.1.8 with `glob`/`minimatch` fixed): 0 vulnerabilities in production.
- Internal: the Spanish text is the dictionary key (public/i18n/en.json and en-server.json); a text with no translation is shown in Spanish. New per-user language column (automatic migration) and a tools/i18n-check.mjs tool to check that no text is left untranslated.

## 1.4.3 · 31/10/2026
- The **uptime marker** also appears on the **Nodes**, **VM** and **LXC** screens, on each row, between the name and the memory and storage/disk meters.
- On the main screen (Status), the marker is in each node's header, just to the left of the “POWERED ON” indicator.
- Light theme: the marker digits are no longer black; they are now light cards with the digit in the accent colour, matching the rest of the interface. The dark theme keeps the glowing-sign look.

## 1.4.2 · 31/10/2026
- New **uptime marker**, in the style of the “days without accidents” signs in factories: a counter of glowing digits with the **days without a reboot** (hours or minutes if it has been up for less than a day) and a little face whose mood changes with how long the server has been up.
- It appears on the card of each **node**, **VM** and **LXC**, next to the status, and on the cards of each server in Menu → Nodes (where it replaces the “Powered on for” data; hover over the marker to see the exact time).
- Moods: just booted (< 1 h, dizzy), eager to keep going (< 1 day, sad), getting into rhythm (< 3 days), all good (< 30 days, happy), rock solid (30-100 days, star eyes) and uptime legend (100+ days, with a crown). Powered off: resting face and counter off.
- Smooth animations that respect the system's “reduce motion” setting; works in light and dark themes and on mobile.

## 1.4.1 · 27/10/2026
- The **Kiosk** button now **opens a menu** under the button itself to choose which kiosk to open, instead of opening a selection screen. It lists kiosks first and then single panels, with ★ on the main one and the last used highlighted. It closes with Escape or by clicking outside.
- Inside the kiosk, the “⋯” menu includes “Switch kiosk” with the same list.

## 1.4.0 · 27/10/2026
- Kiosk panel editor: **Cmd/Ctrl + Z** undoes the last change (several times) and **Cmd/Ctrl + Shift + Z** (or Ctrl + Y) redoes it. It undoes moving, resizing, adding, removing, indicators, text and screen ratio. Inside a text field the browser's normal undo still applies.
- Panel editor: the **arrow keys** move the selected tile (or tiles) by half a point; with Shift, by 5.
- **Several kiosks**: what used to be “rotating groups” is now called **kiosks**. A kiosk gathers the panels you want (the same panel can be in several) and rotates between them. The **Kiosk** button above lets you **choose which one to open** (it remembers the last used); if there is only one, it opens it directly.
- The “Backups status” summary (and the backup warnings and summaries of the nodes) **no longer show machines that are not monitored**.

## 1.3.0 · 25/10/2026
- Machine cards: they now show the IP address (and the others if there are several) of each VM and LXC, next to cores, memory and disk.
- VM cards: they show the guest agent (qemu-guest-agent) status: installed and responding, enabled but not responding, or not enabled in Proxmox.
- Node card: it shows the address pvemon uses to connect to it (when the server has a single node).

## 1.2.2 · 25/10/2026
- Fixed: when editing a file check, “Invalid input: expected "nfs"” appeared and it was not saved.

## 1.2.1 · 25/10/2026
- Copying the API key also works when pvemon is opened over HTTP (no browser clipboard).
- Errors when saving an edit (tasks, formats, checks) are now shown inside the form.
- When saving formats or excluded senders, the mailbox re-read is done in the background so saving does not hang waiting.

## 1.2.0 · 25/10/2026
- Backup email: two new settings, “folder where the emails arrive” and “folder they are moved to”. With “Mark as read and move”, pvemon marks as read and moves the emails already incorporated (only from registered sources; it never deletes). It creates the processed folder if it does not exist. This way Home Assistant no longer has to take care of it.
- “Edit” button on sources (name), tasks (name; for file checks, all the data) and custom formats (all fields, including the source and task regular expressions).
- File checks: the name accepts wildcards (* and ?). For example “folder/backup_*.ics” checks the newest file matching the pattern, with the same age and size limits.
- Machines: pvemon stores the IP of each VM/LXC and whether the guest agent (qemu-guest-agent) is enabled and responding. They appear in /api/v1/guests (ip, ips, guestAgent).

## 1.1.0 · 25/10/2026
- New read-only API (/api/v1) for Home Assistant, the future Android app and scripts: summary, nodes, machines, backups, disks and alerts. No key can change anything.
- API keys in Settings → System: one per program, shown only once, with last-used date and a delete button.
- Disks: power cycles are now also stored (along with hours, temperature and wear).
- Pending updates: pvemon checks them on its own (at startup and every 6 h, read-only) so the data is there without pressing anything.

## 1.0.0 · 25/10/2026
- First stable version: the BETA label is removed.
- New subtitle “PVE nodes and Backups monitor” on the login screen, the bar and the manifest.
- File checks on a network disk: the “in development” SMB and FTP options are removed (NFS only).
- Dependencies updated (Fastify, Nodemailer, Mailparser and others): 0 vulnerabilities in production.
- README rewritten and tidied.

## 0.14.7 · 24/10/2026
- Status panel and node card: all the node's physical disks are identified (model, type, size and device), not only the system one, and “Disk health” lists each disk (and ZFS pool) with its status.

## 0.14.6 · 24/10/2026
- Push notifications: PVEMon's own small icon (white silhouette on transparent) in Android's status bar, instead of Edge's.

## 0.14.5 · 24/10/2026
- The “back” arrow is removed from the header on all screens.
- Mobile: Status, Backups and Kiosk fit on the first line next to the menu; warnings go on their own line below, more visible.
- Settings: if the tabs do not fit they wrap to a second line instead of scrolling.
- ChangeLog: small button on the same line as the version, before BETA.

## 0.14.4 · 24/10/2026
- Mobile: the header becomes two lines (brand, warnings and menu on top; Status, Backups and Kiosk below) and the menu only shows the photo.
- The status panel no longer shows “All good” or “All OK”: the banner and the warning only appear when there are problems.
- Kiosk: in a rotating group you move to the next or previous panel by swiping (also “Previous panel” in the ⋯ menu).

## 0.14.3 · 24/10/2026
- Fixed: the active user can now change their own password from Settings → Users (asks for the current and the new one).
- New ChangeLog button next to the version in the menu and copyright notice.

## 0.14.2 · 24/10/2026
- Pending-updates text aligned with its button, and each alert rule's checkbox aligned with its title.
- “Remove SSH access” leaves the node clean (key, script and old apt hook).

## 0.14.1 · 24/10/2026
- Fixed the internal error when pressing “Forget access”.
- Icons in the “Memory” and “Disk” titles of the status panel.

## 0.14.0 · 24/10/2026
- PVEMon only reads: updating/rebooting from the app and the subscription-warning fix are removed; it only warns about pending updates.
- Read-only SSH script v4 (check, temp, version), optional, and a “Remove SSH access” section.
- Disks card before “Connection and maintenance”.
- Status panel: new “Disk health” row and box titles with an icon and unified size.

## 0.13.0
- Disk monitoring: SMART, wear, temperature and ZFS every 30 minutes, with alerts.
- Notifications through generic webhook and Microsoft Teams.
- Snooze active alerts.
- Two-step verification (2FA) with an authenticator app.

## 0.12.1
- Kiosk: rotating panel groups with order, time and transition (pixel dissolve or blur).
- “Kiosk” button in the bar: opens in full screen the panel or group marked ★ Main.
- Text box, multiple selection with a box and custom sizes.
- Warnings lead to the first item with a problem.

## 0.11.2
- Kiosk: per-panel theme, summary tiles (systems and backups) and tighter MINI tiles.

## 0.11.1
- Kiosk: resize from the sides, MINI button, click a tile to open the item and preview.

## 0.11.0
- Kiosk mode: clean screens with node, VM, LXC, Docker and backup tiles, canvas editor, error band and one panel per device.

## 0.10.3
- Narrow-screen adjustments (Nodes list bars and menu button on mobile).

## 0.10.2
- PVEMon icon on the welcome screen.

## 0.10.1
- Default minimum size of 1 KB in file checks and icons per backup type.

## 0.10.0
- Check a file on a network disk (NFS) with a folder browser and “newest file”.

## 0.9.3
- Managing each node moves to its card (“Connection and maintenance”) and “Add node or search the network” button.

## 0.9.2
- Nodes as a list and node card with machine data and charts.

## 0.9.1
- VM and LXC cards; memory and disk rings with used and free.

## 0.9.0
- VM and LXC menus grouped by node and help for setting up the heartbeat.

## 0.8.0
- Encrypted PVEMon backup and restore.
- External heartbeat (Healthchecks, Uptime Kuma…).
- Maintenance mode of 1 h, 4 h or 24 h.
- Weekly backup summary and storage space control.

## 0.7.2
- Status and Backups buttons in the title bar.

## 0.7.1
- Size of Hyper Backup backups, storage diagnostics and Proxmox backup size from the task log.

## 0.7.0
- Backups screen with the status of all backups and Docker expandable per machine.

## 0.6.6
- Button to fix the “No valid subscription” warning (removed in 0.14.0).

## 0.6.5
- Fix for access from networks with a proxy, office or VPN.

## 0.6.4
- Security: headers, origin check, account lockout and request limits.

## 0.6.3
- Performance: response compression and cache for fonts and icons.

## 0.6.2
- Settings tabs with the same width.

## 0.6.1
- Dark mode with a dimmed gradient on buttons and help texts.

## 0.6.0
- Expandable Docker in the machine list.

## 0.5.x
- 0.5.0: numbered versions, Settings with tabs and Telegram notifications.
- 0.5.3: update with a progress bar (removed in 0.14.0).
- 0.5.4 and 0.5.5: “?” pop-up help.
- 0.5.6: icons and colour per item type.

## Before 0.5 (phases 1–26)
- Monitoring of nodes, VMs, LXC and Docker through the Proxmox API with a read-only token.
- Alerts with rules, email notifications and push notifications.
- Users with administrator and monitor roles, and per-item access.
- Proxmox backups and NAS backups by email (IMAP).
- Light and dark themes, profile photo, network search for nodes and Docker deployment.
- Everything becomes “Nodes”, without the cluster concept in the interface.
