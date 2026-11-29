# wokidoo.github.io

Charles Partous's portfolio, built with [Quarto](https://quarto.org).

```sh
quarto preview   # live-reloading local preview (also shows draft posts)
quarto render    # full build into _site/
```

Pushing to `main` builds and publishes the site through
`.github/workflows/publish.yml`.

## Where things live

| You want to…                     | Edit                                   |
|----------------------------------|----------------------------------------|
| Change the intro, about, skills  | `index.qmd`                            |
| Add/remove a job                 | `experience/*.yml` (one file per job)  |
| Add/remove a degree              | `education/*.yml` (one file per entry) |
| Add/remove a project             | `projects/*.qmd` (one file per project)|
| Write a blog post                | `blog/posts/<date-slug>/index.qmd`     |
| Change nav links, socials, footer| `_quarto.yml`                          |
| Change colours, fonts, sizes     | `theme/settings.scss`                  |
| Change how one component looks   | `theme/_<component>.scss`              |
| Change a listing's HTML          | `_templates/*.ejs`                     |
| Change the animated background   | `shaders/*.frag` (see `shaders/README.md`) |

To **remove** anything, delete its file. Listings pick up changes
automatically.

## Adding things

### A job (`experience/`) or degree (`education/`)

Copy an existing `.yml` file and edit it. Every field except `title` is
optional:

```yaml
- title: Gameplay Programmer
  org: Some Studio
  url: https://example.com        # makes the org name a link
  start-date: 2027/01
  end-date: 2027/12               # leave out for "Present"
  logo: img/logos/some-studio.svg # drop the logo in img/logos/
  logo-bg: dark                   # only if the logo is white
  points:
    - What you did
    - What you shipped
```

Entries are sorted newest first by `start-date`.

### A project (`projects/`)

```yaml
---
title: My Game
subtitle: One-line pitch
image: ../img/projects/my-game.gif   # or a full URL; SVGs show as icons
tags: [Godot, GDScript]
repo: https://github.com/wokidoo/MyGame   # optional "Source code" button
play: https://wokidoo.itch.io/my-game     # optional "Play it" button
year: 2027        # shown on the card; the Projects page sorts newest first
featured: true    # also show it under "Selected work" on the home page
order: 1          # position within "Selected work", lowest first
---

Optional write-up. The card always links to the project's page, which has the
image and the `play`/`repo` buttons at the top. The same buttons are on the card.
```

The Projects page has filter and sort buttons, built automatically from each
project's `tags` and `year` (script: `_includes/project-controls.html`).
New tags show up as buttons with nothing else to edit. Views can be linked to,
e.g. `projects.html#tag=Godot&sort=newest`; the tag chips on cards do this.

### A blog post

Copy `blog/posts/2026-11-25-hello-world/`, rename the folder (the name becomes
the URL), and edit `index.qmd`. Posts with `draft: true` show in
`quarto preview` but not on the live site. Put images in the same folder.
When the first post is live, uncomment the **Blog** link in `_quarto.yml`.

## Changing the look

Almost everything is in **`theme/settings.scss`**: accent colour, light and
dark palettes, background glow strength (0 turns it off), fonts, column width,
corner radius. If you change a font, update the Google Fonts link in
`_includes/fonts.html` as well.

The animated background is a three.js shader: see `shaders/README.md`. To try
a different shader on any page, add `?bg=<name>` to the URL.

How the theme files fit together:

- `theme/site.scss` picks the light/dark palette, hands it to Bootstrap, and
  publishes CSS variables (`--paper`, `--ink`, `--accent`, …).
- `theme/_*.scss` hold one component each (`_home`, `_timeline`,
  `_projects`, `_blog`, `_chrome` for the navbar/footer, `_background`,
  `_base`). They use only the CSS variables, so they work in both modes.
- `theme/light.scss` and `theme/dark.scss` only say which mode is being built.
