# Personal Portfolio Website

A minimal, mobile-first personal portfolio built with vanilla HTML, CSS, and JavaScript. Content is managed in Contentful and deployed to GitHub Pages.

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES modules)
- **CMS:** Contentful
- **Analytics:** Inspectlet
- **Deployment:** GitHub Pages via GitHub Actions
- **Typography:** Space Grotesk + JetBrains Mono (Google Fonts)

## Features

- **Light / dark theme.** Dark is the default. The ◐ button in the header switches it. The choice is saved in `localStorage`. An inline script in `<head>` sets the theme before first paint, so the page does not flash.
- **ASCII art.** All art is plain text in `<pre>` layers, drawn on `requestAnimationFrame`. It pauses when it is off screen or the tab is hidden, and it stays still when the user prefers reduced motion.
  - Hero: a spinning torus (drag or swipe to fling it) over a dot field that reacts to the cursor. A click or tap sends a shockwave.
  - Reading: a bookshelf with one spine per book. Hover (or tap on mobile) a spine to see its title.
  - Contact: a plasma band that swells around the cursor.
  - Projects: a glyph preview that follows the mouse over project rows (desktop only).
- **Terminal.** Click `>_` in the header, or press `/` or `` ` ``, to open it. Type `help` to list commands (`ls`, `cd`, `cat`, `open`, `theme`, `donut`, `matrix`, and more). Tab completes, ↑ / ↓ recall history, Ctrl+L clears, Esc closes. There are a few hidden commands too.
- **Text scramble.** The hero name decodes out of ASCII shade glyphs on load.
- **Ticker band.** Scrolling messages from Contentful under the header.
- **Mobile.** The layout is mobile-first. The ASCII art shows on phones too, sized for small screens; vertical swipes on the donut still scroll the page.

## Project Structure

```
personal-site/
├── index.html                  # Homepage
├── styles.css                  # Pena Minimal design system (light + dark)
├── pages/
│   └── blog.html               # Individual blog post template
├── assets/                     # Images (book placeholder, easter-egg art)
├── js/
│   ├── main.js                 # App bootstrap
│   ├── blog.js                 # Blog post page logic
│   ├── utils/                  # CMS client, DOM helpers, rich-text renderer
│   ├── panels/                 # Section renderers (hero, work, projects, writing, reading)
│   └── features/
│       ├── code-input.js       # Header terminal and its commands
│       ├── marquee.js          # Ticker band
│       ├── theme.js            # Light / dark / auto theme
│       ├── scramble.js         # Text decode effect
│       └── ascii/
│           ├── ascii-core.js   # Shared render loop, <pre> layers, pointer, torus
│           ├── hero-donut.js   # Spinning torus
│           ├── hero-field.js   # Reactive dot field behind the hero
│           ├── bookshelf.js    # Reading-list bookshelf
│           ├── contact-plasma.js
│           ├── row-preview.js  # Project row hover glyph
│           └── matrix-rain.js  # `matrix` command overlay
├── archive/                    # Previous terminal-themed site
└── v2_2026_redesign/           # Design explorations for this redesign
```

## Content Types (Contentful)

| Section  | Content type     | Key fields |
| -------- | ---------------- | ---------- |
| Hero     | `profile`        | `name`, `description`, `location` |
| Work     | `job`            | `companyName`, `employmentDateRange`, linked `roles` |
| Projects | `project`        | `name`, `url`, `blurb`, `tag` |
| Writing  | `blog`           | `title`, `publishDate`, `postBody`, `category`, `readTime` |
| Reading  | `book`           | `title`, `shortTitle`, `status` |
| Ticker   | `marqueeMessage` | `message`, `isActive` |

## Local Development

Serve the repo root with any static file server (e.g. `python -m http.server`). There is no build step.

The Contentful credentials in `js/utils/contentful-client.js` are placeholders. To see real content locally, put your space ID and access token in that file, and do not commit them.

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`. It swaps the Contentful placeholders for the `CONTENTFUL_SPACE_ID` and `CONTENTFUL_ACCESS_TOKEN` repository secrets, then publishes the repo to the `gh-pages` branch.

## Archive

The previous terminal-themed site (including the ASCII resume "simple view") lives in [`archive/`](archive/). It is not deployed as a linked page. `terminal-noir.css` at the root is left over from it and no current page uses it.
