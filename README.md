# Circles V4 | Personal WhatsApp greetings

[Open the web app](https://johnbarsisa.github.io/whatsapp-circles/) · [Download the Windows project](https://github.com/JohnBarsisa/whatsapp-circles/archive/refs/heads/main.zip)

Choose a completed iPhone backup or a batch of WhatsApp CSV files. Circles summarises available direct conversations, suggests circles, and prepares personal greetings. It keeps names, numbers, counts, first and last dates, and up to 90 recent active dates. It does not create a searchable message archive, restore messages into WhatsApp, or send personal WhatsApp messages automatically.

## First run

Select **Get started** to see the connection guide or **Try sample list** to test with fictional data. In the sample choose **Reconnect**, then open a name to see why they matched. Use **Try a query** for more examples. The default switches to New Year from 26 December through 7 January. Change it on the greeting banner at any time.

- **Refresh backup** re-reads a selected compatible folder after a fresh Apple Devices backup. It works while the tab is open and your browser allows access. Review the results and choose **Apply import**. The directory handle is held in memory for this workspace only. **Disconnect** releases the app reference. Revoke site permissions separately in the browser if needed. Refresh merges by number and leaves absent contacts in place. CSV and standalone files must be selected again.
- **Check suggestions** lets you review and confirm labels. A saved manual label takes priority. Frequent two-way conversations with 25+ active days, at least 35 messages each way and at least 28% in each direction can suggest Close friends. Check especially for colleagues or service providers. Family suggestions use names.
- **Closeness score** is a descriptive interaction score. Up to 40 points come from active days in 90, 25 from recency, 20 from balance of known directions and 15 from total volume. No history means no score. Open a person to see their evidence.
- New bulk imports store aggregate daily-start counts by month for this and the previous calendar year. A start is the earliest recorded message on a date. Unknown timestamps and tied first senders are omitted. The starter filter requires three known days. A fresh import may be needed for older saved lists. “Close earlier this year” requires at least eight active days in a completed month this year. Missing data is not evidence of silence.
- In **Write greetings → Writing assistant**, choose a tone. **Suggest wording** runs offline. **Use on-device AI** uses the browser Prompt API when available and may need a model download. Only a tone, group and occasion go into the model prompt. Names are inserted afterwards. Review all drafts.
- **Occasions** provides recurring calendar reminders. A dashboard reminder also appears for birthdays or holidays due in the next seven days. Install calendar alerts using the downloaded .ics file if you need alerts while the app is closed.

## Seasonal greetings in the browser

1. Open [Circles](https://johnbarsisa.github.io/whatsapp-circles/) in a full browser. **Try sample list** uses fictional people with WhatsApp disabled. **Exit sample** before using your own data.
2. For a quick start, choose **Import contacts** with a vCard (.vcf) and **Suggest from names**. For activity, choose **Import chats** as described below. You can do both, starting with contacts for the best names and birthdays.
3. Choose **Family & friends**, or type a query into **Find people** and click **Find**. Review the applied filters and names. Correct any circle or greeting name by opening the contact. **Group** moves a selection together. **Saved lists** saves the filters so you can rerun them later.
4. Use **Write greetings** for all eligible matches or tick a smaller selection first. Keep **Different message for each circle** on to edit each circle’s wording separately. Check nicknames, family terms and religious wording. Uncheck anyone you wish to omit. **Create drafts** makes one editable greeting per selected number.
5. Review each draft. **Open WhatsApp** shares that one number and message with WhatsApp. Check your account, recipient and wording, tap Send there and then **Mark done** in Circles. **Copy message** lets you paste into a chat yourself. You can also skip a draft. Circles cannot see delivery or detect messages sent outside the app.
6. **Still to greet** shows eligible numbers without a done or scheduled mark for the current occasion. **Personal only** also omits Work and Vendors. **New Year →** switches to its own progress for the upcoming year in December. Clearing drafts preserves marks. A new draft for the same number can replace an unfinished one after confirmation.
7. Before closing or refreshing, use **Save list → Save encrypted file** and keep the latest download. Reopen it before each new session. There is no automatic cloud backup.

### Queries to try

- Family and friends I spoke to in the last 30 days
- Everyone not yet greeted except work and vendors
- Friends I haven’t spoken to in 90 days
- Friends with at least 20 messages
- Birthdays in the next 14 days

The query box understands a limited English vocabulary. It shows the filters it recognised. An unrecognised phrase clears the results until you correct it or reset the filters. Use the separate search field to find names or numbers. An activity filter needs chat history. **Insights** has clickable charts for circles, activity and progress. **Excel** exports the selection or matching rows in a readable .xlsx file including phone numbers. Store it privately.

Open **Personal ▾** for display settings and an independent Business workspace. Save each workspace separately. Business supports compatible CSV and contact cards. Switching workspaces does not sign into WhatsApp or change your sending account. This app has no WhatsApp Web QR login, live chat sync or unattended personal sending.

## On Windows

### Choose your route

| What you have | How to import |
| --- | --- |
| A compatible, readable Apple Devices or iTunes backup on this PC | Use Chrome or Edge and choose the device folder containing Manifest.db. |
| An encrypted local backup | Keep encryption enabled. Open the backup with its password in iMazing and export WhatsApp CSV. |
| A readable ChatStorage.sqlite from your own completed backup | Use Other backup options → Read database for a complete standalone copy. Use the launcher if there’s a separate journal. |
| A WhatsApp iCloud backup only | Circles cannot read it directly. If your chats are on your iPhone, use a computer backup or the iMazing route. |
| CSV files already exported from WhatsApp in iMazing | Use Import chats in the web app or the Windows launcher. |

### Route A · Local iPhone backup

1. Install [Apple Devices](https://apps.microsoft.com/detail/9np83lwlpz9k) if needed. Connect the iPhone by USB, unlock it and approve Trust on your own computer. Choose your phone → General → the option to back up your iPhone data to this computer → Back Up Now. Let the backup finish. Keep existing encryption enabled. Protect your computer and backups, which contain personal data beyond WhatsApp.
2. Under General → Manage Backups, right-click the desired backup and choose Show in Explorer. Note the folder with **Manifest.db**. If necessary, press Windows + R and paste `%USERPROFILE%\Apple\MobileSync\Backup`. For classic iTunes try `%APPDATA%\Apple Computer\MobileSync\Backup`. Open the appropriate device folder. Keep its subfolders in place.
3. Open the [live site](https://johnbarsisa.github.io/whatsapp-circles/) in desktop Chrome or Edge. In **Personal**, choose **Import chats → Choose backup folder**. Select that one device folder and allow read access. Do not select the entire Backup parent folder. Keep the folder and all its files on your PC. No installation of Node.js is needed for this route.
4. Review the suggested circles, names and dates. **Apply import** keeps activity summaries, not a browsable history. Repeat with a newer backup to refresh. See **Review and save** below.
5. If the browser reports an encrypted database, keep encryption enabled and use Route B. For a separate WhatsApp journal, use the optional Windows launcher or CSV. Do not delete journal files. Direct browser support is experimental and tested with synthetic snapshots. A completed backup may omit some chats.

### Optional Windows launcher for compatible backups

1. Install [Node.js 24 LTS or newer](https://nodejs.org/en/download) for Windows. Open a fresh PowerShell window and check `node --version`. Download the Windows project above and select Extract All. No npm packages, Python, administrator access or GitHub token are needed to run Circles.
2. Inside the extracted folder, double-click **Start-Circles.cmd**. Keep its console open. A private local page should open in your browser. If it does not, copy the full 127.0.0.1 address from that console into Edge or Chrome. The same launcher can be started from PowerShell in the extracted folder with `node desktop.cjs`.
3. Open your previous .circles file first, if you have one. Optionally import a contact list (.vcf) before importing activity for better names and birthdays. Select **Import chats → Other backup options → Windows file picker**. In the Windows picker select **Manifest.db**. Only the launcher has access to the Node.js helper.
4. Review the results as described below. Close the tab and stop the console with Ctrl+C when finished. The reader processes snapshots only. Repeat with a newer backup whenever you want a refresh.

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

Circles uses explainable local rules. It does not send conversations to a language model. Family terms, explicit friendship labels and work or vendor names can suggest a circle. Without a name cue, regular two-way activity with at least five records each way can suggest Friends. Occasional two-way activity with at least three records can suggest Acquaintances. Unclear cases stay Unsorted. An honorific like “Auntie” may not imply kinship. Correct it before choosing an audience. After you manually label at least six contacts across two or more of Work, Vendors, Friends and Acquaintances with at least five directed records each, a local nearest-neighbour model can also suggest a circle on subsequent imports. It looks at recent activity, recency, volume and the share you sent. Three nearby examples must agree. Your manual labels take priority.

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

1. Try the sample list. Choose Birthdays, tick the header checkbox and select Write. The sample cannot open WhatsApp.
2. Open Contacts → Lists. Touch and hold a list, choose Export, include names, phone numbers and birthdays, then save to Files. Skip notes and photos. Start with a small list to check the local phone format.
3. In Circles, choose Import contacts. Choose the right region for domestic mobile numbers and review the preview. If your iPhone already has a family list, export and label that first, then import All Contacts. Existing numbers are ignored on later imports. You can also select several rows and choose Group.
4. Optional activity comes from one-to-one chats only. In WhatsApp, tap the contact name → Export chat → Without media. Save to Files. If you receive a ZIP, tap it in Files to extract it. Use Add chat for the intended contact, select the .txt and verify the date order, latest date and count. Remove the unencrypted exports from Files when finished if you no longer need them.
5. Tap circles to combine them. Each other filter narrows that union. Use Saved lists to name the query. Changing filters clears selection. The top checkbox selects all eligible matches across every page. Each mobile number is a separate row. Check shared and multiple numbers manually.
6. Select Write and verify each recipient. Use {first} for a greeting name or first word, and {name} for the full contact name. Drafts for other numbers stay in the queue. Edit individual drafts in Drafts. Check the account, recipient and message in WhatsApp. Send or schedule the greeting if your WhatsApp offers it. Mark done or scheduled only after checking WhatsApp. These are manual labels. Removing or changing a Circles draft never cancels a real scheduled message.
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

GitHub Pages serves the static application. The browser accesses selected files or requests read access to a selected folder. The folder reader retrieves the manifest, the matching personal WhatsApp database and checks for journal files. No backup is uploaded by Circles. No contacts API, WhatsApp session, cookies, analytics, tracking pixel, remote font or remote account is required. A hosting provider may still record normal page requests. The app restricts fetch connections using its content security policy.

- The contact parser reads common UTF-8 vCards, including folded lines, FN or N, TEL and BDAY. It discards the birth year. Nigerian domestic mobile format is the default. The UK option accepts domestic mobile numbers. Use explicit +country codes for mixed lists. Validation checks shape only. A valid-looking number may be wrong or unregistered. Some legacy formats and landlines are skipped. The single vCard and text export limit is 50 MB. Bulk CSV files are read in chunks.
- The chat parser looks for common numeric timestamp and author patterns. The activity record contains total matching headers, last message date and distinct active dates in the trailing 90 days. Both directions count. Twenty or more active dates qualifies for the frequent filter, unless one-sided or dormant. Missing exports stay unknown. Reimport for updates. Locale, date order, a truncated export and system entries can bias results. More than two detected senders blocks import, but that cannot reliably detect every group.
- Data stays in tab memory until cleared or closed. The explicit encrypted download uses browser Web Crypto, PBKDF2-SHA256 with 600,000 iterations, a random 16-byte salt and AES-256-GCM with a fresh 12-byte IV. A readable file, an unlocked tab, a compromised device or modified hosted scripts can expose information. Keep control of the hosting account. Only display preferences use localStorage. On HTTPS, a service worker caches static application files for offline use. Install via the browser menu if available, or use Share → Add to Home Screen on iPhone. WhatsApp handoff requires connectivity.
- The WhatsApp handoff is a user click to wa.me. This discloses the destination number and message in a URL to WhatsApp and potentially browser history. Avoid sensitive content. Check the sending account if personal and Business apps are both installed. A contact's exclusion applies to this app only. It does not revoke previously scheduled messages or imported calendar events.

## Development

Use Node.js 24 LTS or newer for `node --test test.js v2.test.cjs v3.test.cjs v4.test.cjs`. No package installation or build is needed. From this source tree run `python -m http.server 8000 --bind 127.0.0.1 --directory docs` and visit http://localhost:8000. Use HTTPS in production. Only the contents of docs are needed at the web root. Deploy from main, folder /docs. Change the version in docs/sw.js when updating cached assets.

## Business setup

The public site has a simulation with a fictional customer. Go to **Personal → Switch to Business → Business API → Practice with sample**. The sample never calls Meta. In the live workflow Circles uses the official WhatsApp Business Platform Cloud API for sending. It does not retrieve personal chats, register a new number, or migrate your existing WhatsApp account.

### Local connection on Windows

1. Use a registered Cloud API business sender and an approved **marketing** template with a single text BODY. Circles supports either no substitution or a single positional name variable `{{1}}`. No media, footer or buttons. Get the WhatsApp Business Account ID, phone number ID, template language code and a supported Graph API version from your Meta app. Use a token authorised for that business with `whatsapp_business_management` and `whatsapp_business_messaging`. Only use a number and content you are authorised to manage.
2. Extract the [project ZIP](https://github.com/JohnBarsisa/whatsapp-circles/archive/refs/heads/main.zip). Use Node 24 or later. Open PowerShell in that folder. Supply credentials only on your own trusted PC. This example prompts for the access token without saving it in shell history. Keep the PowerShell window open.

```powershell
$env:CIRCLES_GRAPH_VERSION = Read-Host 'Graph API version including v and decimal'
$env:CIRCLES_WABA_ID = Read-Host 'WhatsApp Business Account ID'
$env:CIRCLES_PHONE_ID = Read-Host 'Phone number ID'
$env:CIRCLES_TEMPLATE = Read-Host 'Approved marketing template name'
$env:CIRCLES_LANGUAGE = Read-Host 'Exact template language code'
$secret = Read-Host 'Meta token' -AsSecureString
try {
  $env:CIRCLES_META_TOKEN = [System.Net.NetworkCredential]::new('', $secret).Password
  node desktop.cjs
} finally {
  Remove-Item Env:CIRCLES_META_TOKEN -ErrorAction SilentlyContinue
  $secret.Dispose()
}
```

3. Use the randomly generated local URL. **Personal → Switch to Business**. Import your Business contacts separately. Mark opt-outs as excluded. Select the correct occasion and tick 1–25 eligible contacts who specifically opted in to this type of message. Do not use a personal list as evidence of business consent. Review the [Business Messaging Policy](https://business.whatsapp.com/policy).
4. **Business API → Verify with Meta** reads your configured sender and approved template. Check the exact previews and recipient numbers. Only proceed when all recipients share the opt-in source and date you record. Specify a time in the computer’s local time zone or leave blank for immediate dispatch. Confirming sends a real request for each recipient and Meta charges may apply.
5. Keep the tab and computer awake. Cancel a waiting item from **People → Business activity**. Review opt-outs yourself before each run and apply them immediately. Circles does not monitor incoming replies. Closing the tab discards waiting jobs. Submitted requests cannot be recalled. Jobs more than two minutes late are stopped. The launcher blocks repeat attempts per template and number during the same launcher session only. Use one tab. No automatic retries. Verify uncertain attempts in WhatsApp Manager before any retry.
6. Accepted requests are marked Done for the selected occasion, with the consent note in the encrypted export after you save again. Acceptance does not prove delivery. This local pilot has no webhook receipts or durable background worker. It has been tested with simulated Meta responses only. Start with an opted-in test recipient you control. Keep tokens out of source control, screenshots, uploaded files and public sites.

See Meta’s [phone numbers](https://www.postman.com/meta/whatsapp-business-platform/request/e9ady51/get-phone-numbers) and [template messages](https://www.postman.com/meta/whatsapp-business-platform/request/o65u5m5/send-message-template-text) references.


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

1. Install Node.js 24+, Git and GitHub CLI. In the extracted folder, run `node deploy.mjs --check`. This checks the source without connecting to GitHub.
2. Sign in using `gh auth login`, then run `gh auth setup-git` and `gh auth status`. Check the active account. Do not paste a password or token into chat.
3. Choose one. Run `node deploy.mjs --public` for public source or `node deploy.mjs --private` for private source. The latter requires a compatible GitHub plan for Pages. Both can result in a publicly reachable site. The script creates whatsapp-circles under the current account, pushes main and requests Pages from /docs.
4. Check Settings → Pages for the actual URL and deployment progress. If Pages setup fails after the repository exists, select Deploy from a branch → main → /docs there. Avoid rerunning creation. Clone the new repository for further edits.

For a manual upload, create a repository, add the files preserving the docs folder, then choose the same Pages settings. Public access to the application does not share the contents of a user's browser session.

