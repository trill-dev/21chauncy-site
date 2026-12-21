# 21chauncy.com

Independent site for residents and owners of 21 Chauncy St. Not part of the condo trust, the trustees or management.

- `index.html`: home page. Building drawing with windows you can light, a tree that changes with the seasons, street cleaning and weather panels, and the link to join the WhatsApp group.
- `joinwhatsapp/index.html`: how to join the neighbors' WhatsApp group (21chauncy.com/joinwhatsapp)
- `joinwhatsapp/poster.css`: styles for the join page
- `assets/reveal.js`: shows the admins' number only when someone taps "Show number"
- `assets/button.css`: the join button
- `worker.js`: serves the pages, tells search engines not to list anything, and runs two live feeds:
  - `/api/sweeping`: next street cleaning dates for 21 Chauncy St, from the City of Cambridge's schedule (ReCollect)
  - `/api/weather`: weather for 02138, from the National Weather Service
- `wrangler.jsonc` and `.assetsignore`: Cloudflare settings

## Seasons

The home page picks its decorations by the date in Boston: holiday tree Dec 1 to Jan 2, then winter, spring (Mar to May), summer (Jun to Aug) and autumn (Sep to Nov). Add `?season=spring` (or winter, summer, autumn, holiday) to the address to preview one.

## Publishing

Hosted on a Cloudflare Worker named `21chauncy`, deployed with `npx wrangler deploy` from this folder. Pushing here does not update the live site by itself.
