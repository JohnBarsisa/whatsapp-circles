# Circles V2 | Personal WhatsApp greetings

[Open the web app](https://johnbarsisa.github.io/whatsapp-circles/) · [Download the Windows project](https://github.com/JohnBarsisa/whatsapp-circles/archive/refs/heads/main.zip)

Choose a completed iPhone backup or a batch of WhatsApp CSV files. Circles summarises available direct conversations, suggests circles, and prepares personal greetings. It keeps names, numbers, counts, first and last dates, and up to 90 recent active dates. It does not create a searchable message archive, restore messages into WhatsApp, or send anything automatically.

## On Windows

### Choose your route

| What you have | How to import |
| --- | --- |
| A compatible, readable Apple Devices or iTunes backup on this PC | Run the Windows launcher and choose the backup’s Manifest.db. |
| An encrypted local backup | Keep encryption enabled. Open the backup with its password in iMazing and export WhatsApp CSV. |
| A readable ChatStorage.sqlite from your own completed backup | Choose it with the Windows launcher. Keep any matching -wal beside it. |
| A WhatsApp iCloud backup only | Circles cannot read it directly. If your chats are on your iPhone, use a computer backup or the iMazing route. |
| CSV files already exported from WhatsApp in iMazing | Use Import chats in the web app or the Windows launcher. |

### Route A · Local iPhone backup

1. Install [Apple Devices](https://apps.microsoft.com/detail/9np83lwlpz9k) if needed. Connect the iPhone by USB, unlock it and approve Trust on your own computer. Choose your phone → General → the option to back up your iPhone data to this computer → Back Up Now. Let the backup finish. Keep existing encryption enabled. Protect your computer and backups, which contain personal data beyond WhatsApp.
2. Under General → Manage Backups, right-click the desired backup and choose Show in Explorer. Note the folder with **Manifest.db**. If necessary, press Windows + R and paste `%USERPROFILE%\Apple\MobileSync\Backup`. For classic iTunes try `%APPDATA%\Apple Computer\MobileSync\Backup`. Open the appropriate device folder. Keep its subfolders in place.
3. Install [Node.js 24 LTS or newer](https://nodejs.org/en/download) for Windows. Open a fresh PowerShell window and check `node --version`. Download the Windows project above and select Extract All. No npm packages, Python, administrator access or GitHub token are needed to run Circles.
4. Inside the extracted folder, double-click **Start-Circles.cmd**. Keep its console open. A private local page should open in your browser. If it does not, copy the full 127.0.0.1 address from that console into Edge or Chrome. The same launcher can be started from PowerShell in the extracted folder with `node desktop.cjs`.
5. Open your previous .circles file first, if you have one. Optionally import a contact list (.vcf) before importing activity for better names and birthdays. Select **Import chats → Choose backup**. In the Windows picker select **Manifest.db**. The public GitHub Pages site has no access to the local reader.
6. Review the results as described below. Close the tab and stop the console with Ctrl+C when finished. The reader processes snapshots only. Repeat with a newer backup whenever you want a refresh.

### Route B · One bulk export from iMazing

1. On your Windows PC, open [iMazing](https://imazing.com/). Connect and trust your iPhone, or add an existing Apple backup from the Backups section. Enter any required backup password only in trusted backup software. Circles never asks for the Apple backup password.
2. Select **WhatsApp** for your personal number. Refresh the snapshot if needed. Clear search and date filters. Focus the conversation list on the left, then press **Ctrl+A** there. Check the number selected. Selecting inside a single conversation can select only its messages.
3. Choose **Export to CSV** and keep **Include header row** enabled. Use English headers and numeric dates. Skip attachments. The trial can limit message exports. Check [trial terms](https://imazing.com/faq/imazing-trial) before purchasing anything.
4. Keep exports in a private local folder outside GitHub and shared cloud folders. Avoid opening and resaving CSVs in Excel, which can change phone numbers. Open [Circles](https://johnbarsisa.github.io/whatsapp-circles/) or the local launcher. Choose **Import chats → CSV files**, then select the combined CSV or all non-overlapping files at once. Choose day first or month first to match the file, check the country for domestic numbers, then **Analyse files**.
5. Raw CSV files may contain message text. Remove them from your computer when you no longer need them. Never upload them or an iPhone backup to a repository or a public issue.

### Review and save

- Verify names and numbers, particularly when the chat title differs from a saved name. Date order matters. Compare a few last dates against the phone before applying. Uncheck group chats that look like individual people. The manual review filter shows uncertain matches, duplicate numbers and potentially older snapshots. Supply missing phone numbers only when verified.
- Use the circle dropdown to correct any label. **Include this page** checks numbered rows on the visible page. **Select matched** resets the batch to the automatically matched rows. Changing the review filter does not discard the other selections. **Apply import** applies all selected rows across pages. If two selected chats share a phone number, choose one.
- Imports replace activity for matching numbers. Use a complete snapshot for refreshes. Personal labels, nicknames, birthdays and exclusions stay in place. Click a person to view counts or correct their circle. The activity filter lets you find frequent, regular, occasional, one-sided or quiet conversations.
- Select **Save list → Save encrypted file**. Choose a unique passphrase of 12 or more characters. Confirm the .circles download is on disk. Reopen via **My files → Open saved file**. There is no cloud sync, autosave or passphrase recovery. The Windows and web versions use the same encrypted file format. Keep the latest version private.

## How categories work

Circles uses explainable local rules. It does not send conversations to a language model. Family terms, explicit friendship labels and work or vendor names can suggest a circle. Without a name cue, regular two-way activity with at least five records each way can suggest Friends. Occasional two-way activity with at least three records can suggest Acquaintances. Unclear cases stay Unsorted. An honorific like “Auntie” may not imply kinship. Correct it before choosing an audience.

| Activity | Rule, in priority order |
| --- | --- |
| Unknown | No activity data |
| Dormant | Last record at least 90 days ago |
| One-sided | At least 20 records with known direction and fewer than 10% in one direction |
| Frequent | At least 20 distinct active dates in the last 90 days |
| Regular | 8–19 active dates in the last 90 days |
| Occasional | 1–7 active dates in the last 90 days |

### Coverage and limits

Direct import targets personal WhatsApp’s common iOS ChatStorage schema. It reads the Files index and ZWACHATSESSION and ZWAMESSAGE metadata. It does not query message bodies. Backups vary by WhatsApp version, retained history and settings. Unsupported databases, cloud-only content, deleted records and unavailable chats may not be represented. Groups, broadcasts and channels are excluded where identifiable. Opaque WhatsApp identifiers never become phone numbers. Named unresolved entries may need manual matching.

The CSV importer accepts common English iMazing columns such as Chat Session, Message Date, Type, Sender ID and Sender Name, plus simpler Chat, Phone, Date, Direction files. Use comma, tab or semicolon delimiters and UTF-8 or BOM-marked UTF-16. Incoming and outgoing labels are recognised. Unrecognised directions count towards activity only. Dates use the calendar date in the CSV. The backup reader converts Apple's timestamps to Lagos time. Rows can include non-text events, so totals are estimates. Some versions omit chat IDs, making same-name conversations or lone group senders ambiguous. Repeated message IDs in the same session are deduplicated when available. Overlapping files without message IDs may inflate counts.

The local Node.js reader binds only to 127.0.0.1 using a random session path. It uses a Windows PowerShell file picker and opens supported databases read-only. WAL-mode databases may require temporary copies including private contents under the Windows temp folder. These are removed on normal completion. Use a trusted computer with adequate free space. A forced exit could leave a temporary folder named circles- followed by random characters. Raw backups and CSVs are separate from the encrypted Circles file.


## First use on iPhone

1. Try the sample list. Choose Upcoming birthdays, tick the header checkbox and select Write. The sample cannot open WhatsApp.
2. Open Contacts → Lists. Touch and hold a list, choose Export, include names, phone numbers and birthdays, then save to Files. Skip notes and photos. Start with a small list to check the local phone format.
3. In Circles, choose Import contacts. Choose the right region for domestic mobile numbers and review the preview. If your iPhone already has a family list, export and label that first, then import All Contacts. Existing numbers are ignored on later imports. You can also select several rows and choose Group.
4. Optional activity comes from one-to-one chats only. In WhatsApp, tap the contact name → Export chat → Without media. Save to Files. If you receive a ZIP, tap it in Files to extract it. Use Add chat for the intended contact, select the .txt and verify the date order, latest date and count. Remove the unencrypted exports from Files when finished if you no longer need them.
5. Tap circles to combine them. Each other filter narrows that union. Use Lists to name the query. Changing filters clears selection. The top checkbox selects all eligible matches across every page. Each mobile number is a separate row. Check shared and multiple numbers manually.
6. Select Write and verify each recipient. Use {first} for a greeting name or first word, and {name} for the full contact name. Creating a new queue replaces the previous queue. Edit individual drafts in Drafts. Check the account, recipient and message in WhatsApp. Send or, if available, hold Send to schedule 10 minutes to 14 days ahead. Mark done or scheduled only after checking WhatsApp. These are manual labels. Removing or changing a Circles draft never cancels a real scheduled message.
7. Save list downloads an encrypted .circles file. Verify it downloaded before closing. Reopen with My files. Save a fresh copy after changes. There is no password recovery. Do not leave an unlocked tab on a shared device.
8. Occasions exports annual reminders for a private calendar, with an alert at 09:00 WAT. To use a calendar app that cannot import directly, import the .ics from a desktop synced to the phone. Check for duplicates and alert settings. Names in the calendar are readable. Leap day events skip non-leap years.

## Useful saved lists

| List | Circles | Activity | Birthday |
| --- | --- | --- | --- |
| Christmas at home | Close family, Family | All activity | All birthdays |
| Friends in touch | Close friends, Friends | Last 30 days | All birthdays |
| Time to reconnect | Friends, Acquaintances | Quiet for 90+ days | All birthdays |
| Birthday planning | All people | All activity | Within 14 days |

## Design and permissions

GitHub Pages serves the static application. The browser File API reads only selected files. No contacts API, WhatsApp session, cookies, analytics, tracking pixel, remote font or remote account is required. A hosting provider may still record normal page requests. The app restricts fetch connections using its content security policy.

- The contact parser reads common UTF-8 vCards, including folded lines, FN or N, TEL and BDAY. It discards the birth year. Nigerian domestic mobile format is the default. The UK option accepts domestic mobile numbers. Use explicit +country codes for mixed lists. Validation checks shape only. A valid-looking number may be wrong or unregistered. Some legacy formats and landlines are skipped. The single vCard and text export limit is 50 MB. Bulk CSV files are read in chunks.
- The chat parser looks for common numeric timestamp and author patterns. The activity record contains total matching headers, last message date and distinct active dates in the trailing 90 days. Both directions count. Eight or more active dates qualifies for the frequent filter. Missing exports stay unknown. Reimport for updates. Locale, date order, a truncated export and system entries can bias results. More than two detected senders blocks import, but that cannot reliably detect every group.
- Data stays in tab memory until cleared or closed. The explicit encrypted download uses browser Web Crypto, PBKDF2-SHA256 with 600,000 iterations, a random 16-byte salt and AES-256-GCM with a fresh 12-byte IV. A readable file, an unlocked tab, a compromised device or modified hosted scripts can expose information. Keep control of the hosting account. No localStorage or persistent database is used.
- The WhatsApp handoff is a user click to wa.me. This discloses the destination number and message in a URL to WhatsApp and potentially browser history. Avoid sensitive content. Check the sending account if personal and Business apps are both installed. A contact's exclusion applies to this app only. It does not revoke previously scheduled messages or imported calendar events.

## Development

Use Node.js 24 LTS or newer for `node --test test.js v2.test.cjs`. No package installation or build is needed. From this source tree run `python -m http.server 8000 --bind 127.0.0.1 --directory docs` and visit http://localhost:8000. Use HTTPS in production. Only the contents of docs are needed at the web root. For GitHub Pages use the setup steps below.

## Business phase proposal

Keep a separate business database and server, separate from the personal file. Require authenticated access and register the business phone with Meta. Store its access token on the server. Collect each recipient's voluntary opt-in, allowed topics, source and timestamp. Never copy the personal list as business consent. Check eligibility and opt-outs both when preparing and when dispatching. Require approved templates for business-initiated messages outside the service window. Preview the actual audience and content for approval. Add a time-zone-aware scheduler, a unique recipient/occasion/year key, an outbox, rate limits, verified callbacks and suppression on opt-out. Reconcile uncertain delivery before retrying. This release has no business credentials, worker or automatic dispatch.

## Official references

- [Apple Devices for Windows](https://support.apple.com/guide/devices-windows/back-up-and-restore-your-device-mchla3c8ed03/windows)
- [Locate an iPhone backup](https://support.apple.com/en-gb/108809)
- [iMazing WhatsApp bulk export](https://imazing.com/guides/how-to-export-whatsapp-chats-from-iphone-to-your-computer-as-pdf-excel-csv-or-rsmf)

- [Export iPhone contacts](https://support.apple.com/en-euro/guide/iphone/iph075ddebf2/ios)
- [Export a WhatsApp chat](https://faq.whatsapp.com/1180414079177245?cms_platform=iphone)
- [Click to chat](https://faq.whatsapp.com/5913398998672934/)
- [Scheduled messages](https://blog.whatsapp.com/say-it-at-the-right-time-with-scheduled-messages)
- [WhatsApp Business policy](https://business.whatsapp.com/policy)
- [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)


## Create the GitHub repository and enable Pages

Only use this for a new repository. Use a clean copy of the project. Keep real exports, phone numbers, tokens and saved files outside the source directory. The script stages an explicit list of files in a fresh temporary repository. Check the active account and review the source first. No existing repository is overwritten.

1. Install Node.js 22+, Git and GitHub CLI. In the extracted folder, run `node deploy.mjs --check`. This checks the source without connecting to GitHub.
2. Sign in using `gh auth login`, then run `gh auth setup-git` and `gh auth status`. Check the active account. Do not paste a password or token into chat.
3. Choose one. Run `node deploy.mjs --public` for public source or `node deploy.mjs --private` for private source. The latter requires a compatible GitHub plan for Pages. Both can result in a publicly reachable site. The script creates whatsapp-circles under the current account, pushes main and requests Pages from /docs.
4. Check Settings → Pages for the actual URL and deployment progress. If Pages setup fails after the repository exists, select Deploy from a branch → main → /docs there. Avoid rerunning creation. Clone the new repository for further edits.

For a manual upload, create a repository, add the files preserving the docs folder, then choose the same Pages settings. Public access to the application does not share the contents of a user's browser session.

