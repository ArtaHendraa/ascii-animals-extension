<div align="center">

<img src="icons/icon128.png" width="96" height="96" alt="ASCII Animals icon" />

# ASCII Animals New Tab

**A calm, animated new tab page for Chrome.**
Pixel and ASCII animals drift behind a frosted-glass search bar. Feed the koi, startle the frogs, chase the crabs.

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285F4?logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![Version](https://img.shields.io/github/v/release/Pawan-webdeveloper/Ascii-Animals-extension?label=version&color=8b5cf6)](https://github.com/Pawan-webdeveloper/Ascii-Animals-extension/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e.svg)](LICENSE)
[![Vanilla JS](https://img.shields.io/badge/Vanilla-JavaScript-F7DF1E?logo=javascript&logoColor=black)](newtab.js)
[![No tracking](https://img.shields.io/badge/tracking-none-0ea5e9)](#privacy)

<img src="docs/screenshots/demo.gif" alt="Demo: switching between butterflies, koi, jellyfish, dragonflies, frogs, cranes and crabs" width="800" />

</div>

---

## Contents

- [Features](#features)
- [Gallery](#gallery)
- [Installation](#installation)
- [How to use](#how-to-use)
- [Settings](#settings)
- [Permissions](#permissions)
- [Privacy](#privacy)
- [Project structure](#project-structure)
- [Development](#development)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

## Features

- 🦋 **Ten animated scenes** — butterflies, koi, jellyfish, dragonflies, frogs, cranes, crabs, manta rays, sea turtles and fireflies, each with its own movement and personality.
- 🖱️ **Interactive** — click empty space to feed the koi or startle the others. Some animals shy away from your cursor.
- 🔍 **Glass search bar** — search with your default search engine or type a web address and press Enter. Suggestions from Google and your matching shortcuts appear as you type.
- 📝 **Notes** — paper notes you can write on, drag anywhere on the page, resize and recolour. They stay put between tabs.
- 💧 **Frosted glass** — the search bar, tiles, buttons and panels are frosted glass: the animals show through blurred and tinted, with a bright edge where the light catches it. Rim light, frost and tint are all adjustable.
- ⭐ **Shortcuts** — your own websites as icon tiles with a label underneath. Pick from nine tile shapes, place them anywhere on the page, and tune size, colour, glass, border, shadow and label. Each shortcut can use the site's icon, an emoji or text, or an image you upload.
- 🏷️ **Your tab, your icon** — the browser tab can show the default icon, the animal on screen, an emoji or your own image, with a title of your choice.
- 👋 **Greeting and clock** — a time-of-day greeting with your name, plus date and time (12 h or 24 h).
- ⚙️ **Settings** — the gear in the bottom-right corner opens a large settings window with pages for General, Animals, Motion, Look and Shortcuts. Changes show up live; hold **Hold to peek** to see the page behind it.
- 🎲 **Random animal mode** — a different animal on every new tab, never the same one twice in a row.
- ☁️ **Synced settings** — your choices follow you across Chrome on every device signed in to the same profile.
- ♿ **Accessible** — keyboard shortcuts for everything, and it slows down when your system's *reduce motion* setting is on.
- 🪶 **Lightweight** — plain HTML, CSS and JavaScript. No frameworks, no build step. The only network request is for search suggestions, and you can turn it off.

## Gallery

| Butterflies | Koi |
| :---: | :---: |
| <img src="docs/screenshots/butterflies.png" alt="Butterflies scene" width="420" /> | <img src="docs/screenshots/koi.png" alt="Koi scene" width="420" /> |
| **Jellyfish** | **Dragonflies** |
| <img src="docs/screenshots/jellyfish.png" alt="Jellyfish scene" width="420" /> | <img src="docs/screenshots/dragonflies.png" alt="Dragonflies scene" width="420" /> |
| **Frogs** | **Cranes** |
| <img src="docs/screenshots/frogs.png" alt="Frogs scene" width="420" /> | <img src="docs/screenshots/cranes.png" alt="Cranes scene" width="420" /> |
| **Crabs** | **Tweaks panel** |
| <img src="docs/screenshots/crabs.png" alt="Crabs scene" width="420" /> | <img src="docs/screenshots/tweaks.png" alt="Tweaks panel open over the koi scene" width="420" /> |

## Installation

The extension isn't on the Chrome Web Store yet, so you install it in **Developer mode**. It takes about a minute.

### Option 1: Download the ZIP (easiest)

1. Go to the [**latest release**](https://github.com/Pawan-webdeveloper/Ascii-Animals-extension/releases/latest) and download `ascii-animals-extension-vX.Y.Z.zip`.
2. Unzip it into a folder you'll keep (for example `Documents/ascii-animals`).
   > ⚠️ Chrome loads the extension from that folder every time, so don't delete or move it afterwards.
3. Open **`chrome://extensions`** in Chrome.
4. Turn on **Developer mode** (toggle in the top-right corner).
5. Click **Load unpacked** and select the unzipped folder (the one that contains `manifest.json`).
6. Open a new tab. 🎉
   If Chrome asks *"Change back to Google?"* or whether to keep the new tab page, choose **Keep it**.

### Option 2: Clone with Git

```bash
git clone https://github.com/Pawan-webdeveloper/Ascii-Animals-extension.git
```

Then follow steps 3–6 above and select the cloned `Ascii-Animals-extension` folder.

### Other Chromium browsers

It also works in **Microsoft Edge** (`edge://extensions`), **Brave** (`brave://extensions`), **Opera**, **Vivaldi** and **Arc**. The steps are the same: enable Developer mode, then *Load unpacked*.

### Updating

- **ZIP install:** download the new release, replace the files in your folder, then click the ↻ reload icon on the extension's card in `chrome://extensions`.
- **Git install:** run `git pull` in the folder, then click ↻ reload.

### Uninstalling

Open `chrome://extensions` and click **Remove** on *ASCII Animals New Tab*. Your normal new tab page comes back straight away.

## How to use

### Choosing an animal

Open **Settings** (the gear in the bottom-right corner), go to **Animals** and click an animal, or press its number key:

| Key | Animal | What a click does |
| :-: | --- | --- |
| `1` | 🦋 Butterflies | They scatter. They also flutter away from your cursor. |
| `2` | 🐟 Koi | Drops food pellets. Nearby koi rush over, distant ones drift in, and they gather to eat. |
| `3` | 🪼 Jellyfish | They pulse away from the spot. |
| `4` | 🪰 Dragonflies | They dart off. They also avoid your cursor. |
| `5` | 🐸 Frogs | They leap away. |
| `6` | 🕊️ Cranes | They veer off course. |
| `7` | 🦀 Crabs | They bolt away. They also scuttle away from your cursor. |
| `8` | 🌊 Manta rays | They glide away. |
| `9` | 🐢 Sea turtles | They paddle off with a quick power stroke. |
| `0` | ✨ Fireflies | They flare up and scatter. They also drift over to your cursor and circle it. |

In the animal grid you can also move with the arrow keys.

### Searching

- Press **`/`** to jump into the search box (or just click it).
- Type a search and press **Enter** — it uses your browser's default search engine.
- Type a web address like `github.com` or `localhost:3000` and press **Enter** to go straight there.
- Suggestions appear under the search box as you type: your matching shortcuts first, then Google's suggestions. Use `↑` `↓` to pick one and **Enter** to open it, or click it. `Esc` closes the list. Google's suggestions can be turned off in **Settings → General**.

### Notes

- Click the pencil button next to the gear (or press **`N`**) for a new note, and start typing.
- Drag a note by its top strip to move it anywhere. Drag its bottom-right corner to resize it.
- Hover a note for its buttons: the colour dot changes the paper colour, and **×** deletes it (a note with writing on it takes a second click).
- Up to 40 notes. They are kept on this device (not synced) and show up in every new tab.

### Shortcuts

- Click the **+** tile, type an address like `github.com` and, if you like, a name, then press **Enter**. You can also add them in **Settings → Shortcuts**.
- Right-click a shortcut (or long-press it, or press the context-menu key on it) for a menu with **Edit** (opens it in Settings) and **Delete**. Shift + right-click gives the browser's own menu.
- In **Settings → Shortcuts** you can rename, re-address and reorder them (drag the ☰ handle, or focus it and use `↑` `↓`). Click a shortcut's tile there to pick its icon (site icon, emoji or text, or an uploaded image) and its own tile colour.
- Up to 24 shortcuts. They are saved with your settings and synced like them; uploaded images stay on this device.

> 💡 Chrome always puts the cursor in the address bar when you open a new tab, and extensions aren't allowed to take that focus away. Click the page or press `/` once it has focus.

### Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `1` – `9`, `0` | Switch animal |
| `/` | Focus the search box |
| `N` | New note |
| `↑` `↓` | Move through the search suggestions |
| `Enter` | Search / open the typed address |
| `Esc` | Close Settings, the add-shortcut form or the search suggestions |
| `↑` `↓` `←` `→` | Move between options in Settings (pages, animals, shapes, positions) |

## Settings

Click the gear in the bottom-right corner to open Settings. Changes apply instantly and are saved with Chrome sync. **Reset** puts the settings on the page you're looking at back to their defaults; your name, animal and shortcuts are kept.

| Page | Setting | What it does |
| --- | --- | --- |
| **General** | Your name | Adds your name to the greeting ("Good morning, Sam"). |
| | 24-hour clock | Switches the clock between `1:40 PM` and `13:40`. |
| | Suggestions from Google | Shows Google's suggestions under the search box as you type. Off, only your matching shortcuts are suggested. |
| | Show notes | Shows or hides your notes and the new-note button. Hidden notes are kept. |
| | Tab icon | The icon in the browser tab: the default icon, the animal on screen, an emoji or text (with or without a coloured badge), or an image you upload. |
| | Tab title | The text in the browser tab (`New Tab` when empty). |
| **Animals** | Animal | Picks the animal (the number keys do the same). |
| | Random animal each new tab | Picks a different animal on every new tab, never the same twice in a row. Turn it off to go back to your own pick. |
| | Tap reach | How far a click reaches (and how far koi notice food). |
| | Startle strength | How strongly animals react to clicks. |
| **Motion** | Density | How many animals are on screen. |
| | Speed | How fast they move. |
| | Direction | The main direction of travel (remembered per animal). |
| | Spread | How much individual animals stray from that direction (remembered per animal). |
| | Sway | How much they wobble and drift as they go. |
| **Look** | Size | How big the animals are. |
| | Depth | How much near and far animals differ in size and brightness. |
| | Cell size | The size of each pixel / ASCII cell. |
| | ASCII trails | Leaves fading ASCII characters behind moving animals. |
| | Foreground blur | Adds large, out-of-focus animals in front for a depth-of-field effect. |
| | Rim light | How bright the edge of the glass is where the light catches it. |
| | Frost, Tint | Blur and darkening behind the glass. The settings window, menus and the add form always use a little more, so their text stays readable. |
| **Shortcuts** | Show shortcuts, Show the + tile | Shows or hides the tiles, and the tile for adding one. |
| | Your shortcuts | Add, rename, re-address, reorder and remove shortcuts, and set each one's icon and tile colour. |
| | Position | Below or above the search bar, along the top, bottom, left or right edge, or in a corner. |
| | Nudge left / right, Nudge up / down | Moves the tiles from that spot by a few pixels. |
| | Tiles per row, Spacing | How many tiles sit in a row (1 makes a column) and the gap between them. |
| | Shape | Circle, squircle, rounded, square, hexagon, diamond, leaf, blob, or no tile at all. |
| | Tile size, Icon size | How big the tiles are, and the icon inside them. |
| | Tile colour, Tile tint, Frost, Shadow | The tile's colour and how tinted, frosted and raised its glass looks. |
| | Border width, Border opacity, Border colour | The tile's outline. |
| | Opacity until hovered | Fades the tiles until you point at them. |
| | Grey icons until hovered | Shows the icons in greyscale until you point at them. |
| | Grow on hover | How much a tile grows under the pointer. Off keeps it still. |
| | Label | Below the tile, beside it, or hidden. |
| | Font, Text size, Max width, Text colour, Backing behind the text | How the label looks. |

## Permissions

The extension asks for as little as possible:

| Permission | Why it's needed |
| --- | --- |
| `chrome_url_overrides.newtab` | Replaces the new tab page with this one. |
| `storage` | Saves your settings and shortcuts and syncs them across your devices. |
| `search` | Sends searches to **your** default search engine instead of a hard-coded one. |
| `favicon` | Shows each site's icon on its shortcut tile. |
| `https://suggestqueries.google.com/*` | Fetches search suggestions as you type. |

## Privacy

- **No tracking, no analytics, no ads.**
- **One network request, and only while you type in the search box:** what you've typed is sent to Google (`suggestqueries.google.com`) to fetch suggestions, without cookies. Turn off **Settings → General → Suggestions from Google** to stop it. The fonts and all code ship inside the extension.
- Settings are stored with `chrome.storage.sync`, which lives in your own Google account. Nothing is sent anywhere else.
- Your shortcuts are stored with your settings and are never sent anywhere else.
- Images you upload (tab icon, shortcut icons) are shrunk to a small square and kept in `chrome.storage.local` on this device only.
- Notes are kept in `chrome.storage.local` on this device only.

## Project structure

```
Ascii-Animals-extension/
├── manifest.json       # Extension manifest (Manifest V3)
├── newtab.html         # The new tab page markup
├── newtab.css          # Glass UI, layout and theming
├── newtab.js           # Animals, rendering, interaction, settings
├── icons/              # Toolbar and store icons (16, 32, 48, 128 px)
├── fonts/              # Geist and Geist Mono (SIL Open Font License)
└── docs/screenshots/   # Images used in this README
```

### How it works

- Each animal is drawn procedurally onto a grid of cells on a `<canvas>`. Every cell is either a solid pixel or an ASCII character, which gives the mixed pixel / text look.
- A second canvas holds the blurred foreground animals (the *Foreground blur* option).
- The glass surfaces are plain CSS `backdrop-filter` (blur and saturate) over a translucent tint, with a gradient rim.
- Animation runs on `requestAnimationFrame` with frame-rate-independent movement, and respects `prefers-reduced-motion`.

## Development

There's no build step. Edit the files and reload:

1. Load the folder with **Load unpacked** (see [Installation](#installation)).
2. Make your changes to `newtab.html`, `newtab.css` or `newtab.js`.
3. Click ↻ **reload** on the extension's card in `chrome://extensions`, then open a new tab.

You can also open `newtab.html` directly in a browser for quick UI work. Chrome-only features (shortcut icons, default search engine, synced settings) are skipped and settings fall back to `localStorage`.

**Adding a new animal:** add an entry to the `ANIMALS` array in `newtab.js` with an `id`, `label`, colour palette, default `direction`/`spread` and its draw and behaviour functions. It shows up in the animal grid in Settings automatically (with a portrait drawn from its own sprite), and number keys are assigned in order. An optional `pose` sets the animation phase used for that portrait.

## Troubleshooting

<details>
<summary><b>My new tab still shows Google / the old page</b></summary>

Make sure the extension is turned on in `chrome://extensions`. Only one extension can control the new tab page at a time, so disable any other new-tab extension. If Chrome showed a "Change back?" prompt, choose **Keep it**.
</details>

<details>
<summary><b>"Manifest file is missing or unreadable"</b></summary>

You selected the wrong folder. Pick the folder that directly contains `manifest.json`, not its parent folder or the ZIP file itself.
</details>

<details>
<summary><b>The extension disappeared after I restarted Chrome / moved the folder</b></summary>

Unpacked extensions load from their folder on disk. If you moved, renamed or deleted it, load it again from its new location.
</details>

<details>
<summary><b>The search box isn't focused when I open a new tab</b></summary>

That's a Chrome restriction: the address bar always gets focus first. Press `/` or click the search box.
</details>

<details>
<summary><b>Animations feel slow or choppy</b></summary>

Open **Settings** and lower *Density*, turn off *Foreground blur*, or raise *Cell size*. On **Look**, lowering *Frost* makes the glass cheaper to draw. If your system has *Reduce motion* turned on, animals deliberately move slower.
</details>

## Contributing

Ideas, bug reports and pull requests are welcome!

1. Fork the repository and create a branch: `git checkout -b my-feature`
2. Make your changes and test them with **Load unpacked**.
3. Commit, push and open a pull request describing what you changed (screenshots help!).

Found a bug or have an idea for a new animal? [Open an issue](https://github.com/Pawan-webdeveloper/Ascii-Animals-extension/issues).

## License

The code is released under the [MIT License](LICENSE).

The bundled fonts, [Geist and Geist Mono](https://vercel.com/font), are © Vercel and licensed under the SIL Open Font License 1.1 — see [`fonts/OFL.txt`](fonts/OFL.txt).

---

<div align="center">

If you enjoy it, consider giving the repo a ⭐ — it helps others find it!

</div>
