# SevenSins Raid Tools

A collection of tools useful for folks participating in the raid minigame on [SevenSins](https://twitch.tv/sevensins)'s Twitch channel. 

[Click here to go to the site!](https://belthesar.github.io/sevensins-raid-tools)

## Page templates

Page sections live in `templates/NN-name.html` (two-digit order prefix, e.g. `03-new-page.html`). The prefix sets tab order and is stripped from the id (`tpl-name`).

The root element of each template needs:
- `data-tab="Label"`: tab label. Required.
- `data-renderer="key"`: marks a page that needs custom JS. The key must match a `RENDERERS` entry in `app.js`. Omit for static pages.

The build fails if a `data-renderer` key has no `RENDERERS` entry, or a `RENDERERS` key has no template.

After editing or adding a template, run:

```sh
npm run build:templates   # regenerates the marked region in index.html
npm run check:templates   # exits 1 if index.html is stale
```

Do not edit the region between `templates:start` and `templates:end` in `index.html` by hand.
