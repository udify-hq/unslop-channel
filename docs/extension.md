# Browser extension

[Back to the README](../README.md)

![The Unslop side panel open next to a fictional channel page: Needs fixing, 4 of 5 measured rules flagged, 4 low risk, Fix first: Same script, new topic, then the first rules with their results](https://raw.githubusercontent.com/udify-hq/unslop-channel/main/assets/extension-panel.png)

The same check, in Chrome, Edge and Firefox, when you do not want a terminal. A toolbar button opens a side panel (a sidebar in Firefox). On a YouTube channel or video page, **Check this channel** runs the check in your browser. The report matches the CLI for the same data. The extension does not post, like, comment or sign in, and the requests it sends itself omit cookies. To read transcripts, it opens each sampled video (about 12) in a background tab, muted and paused, one at a time, and reads the page's own "Show transcript" panel; the tab closes when done. Firefox does not draw a page in a background tab, so there each video opens in a small muted window that does not take focus, for about 10 seconds, and the panel says so before the check. That tab or window is a normal one: it uses your YouTube session if you are signed in, and may add the videos to your watch history or count a view, as when you open them yourself. Script repetition is Low risk at most, as in the CLI, until calibration backs it.

Nothing is uploaded. There is no account and no telemetry. An optional YouTube Data API key can be saved on the extension's options page. It stays in the extension's local storage and is sent only to the official API, the same way as `YOUTUBE_API_KEY` for the CLI. Leave it empty and the extension reads public pages. YouTube refuses its "next page" requests (the whole upload history and comments) when they come from an extension page, so the extension sends those few requests from a youtube.com tab you have open, through a small script on youtube.com pages: same requests, YouTube's own origin, no cookies, no header changed. If no youtube.com tab is open, or the tab was open before you installed or updated the extension, the report says so and asks you to open or reload one. **Clear data** deletes the key, the saved report and the cache. The panel and its result can be shown in English or Vietnamese (**EN | VI**). The panel starts in Vietnamese when the browser is set to Vietnamese, and remembers the language you pick. **Open full report** opens the HTML report in a new tab (in Firefox it is saved as an .html file to open). **Download** at the bottom of the panel, and in the full report, offers **.md** and **.json** (the same files as the CLI), **.pdf** (the browser's print window, where "Save as PDF" is a printer) and **.html** (the full report as a file).

![Three side panels: Needs fixing on a fictional templated channel, No flags on a fictional original channel, and the same Needs fixing result in dark mode](https://raw.githubusercontent.com/udify-hq/unslop-channel/main/assets/extension-states.png)

## Install from the Chrome Web Store (Chrome and Edge)

1. Open [Unslop Channel Check on the Chrome Web Store](https://chromewebstore.google.com/detail/unslop-channel-check/eahlahhpecnhpkpndoepdiffhmiondaj) and click **Add to Chrome**. In Edge, allow extensions from other stores when Edge asks, then click **Get**.
2. Open a YouTube channel or video page and click the Unslop button. The side panel opens.

The store updates the extension by itself when a new version is approved.

## Install from a zip (Firefox, or a build of your own)

The two zips are attached to the [GitHub release](https://github.com/udify-hq/unslop-channel/releases) when a version is published. You can also build the same folders yourself:

```bash
npm run build:extension
```

That writes `dist-extension/chromium/` (Chrome and Edge), `dist-extension/firefox/` (Firefox), and the two zips next to them: `unslop-channel-chromium.zip` and `unslop-channel-firefox.zip`. Each zip has `manifest.json` at its root. Building the zips needs `python3` and its standard-library `zipfile` module. The unpacked folders are written before that zip step.

### Chrome and Edge, by hand

Use this only for a version the store has not approved yet, or a build of your own.

1. Download `unslop-channel-chromium.zip` from the GitHub release, or use the `dist-extension/chromium/` folder from the build.
2. Unzip it. `manifest.json` is in that folder, not inside another folder.
3. Open `chrome://extensions` in Chrome, or `edge://extensions` in Edge.
4. Turn on **Developer mode**. Chrome and Edge warn that an extension loaded this way is not from the Chrome Web Store or Edge Add-ons, and that a developer-mode extension can be harmful. That warning is expected for a manual install. Unslop asks to read YouTube, YouTube's image host and, when you set a key, `www.googleapis.com`, plus the extension's own storage.
5. Click **Load unpacked** and choose the unzipped folder.
6. Open a YouTube channel or video page and click the Unslop button. The side panel opens.

### Firefox

1. Download `unslop-channel-firefox.zip` from the GitHub release, or use the `dist-extension/firefox/` folder from the build.
2. Unzip it if you want the folder. Firefox can also load the zip itself.
3. Open `about:debugging#/runtime/this-firefox`.
4. Click **Load Temporary Add-on** and choose `manifest.json` in the unzipped folder, or choose the zip.
5. Open a YouTube channel or video page and open the Unslop sidebar from the toolbar button or the sidebar menu.

A temporary Firefox add-on is removed when Firefox restarts. Load it again after a restart. That is how a temporary add-on works.

Firefox does not grant site access at install. Before the first check, open the Add-ons Manager (`about:addons`), select Unslop, open **Permissions**, and allow `www.youtube.com`, `youtu.be`, `i.ytimg.com` and `www.googleapis.com`. Until those are allowed, **Check this channel** cannot read the channel.
