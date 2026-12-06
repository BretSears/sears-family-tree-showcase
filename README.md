# Sears Family Tree

An interactive family-tree website I built by directing AI tools, together with a 3D game of Finlaggan, the medieval seat of the Lords of the Isles.

**Live site:** https://sears-family-tree.surge.sh. It's password protected because it holds family details; email [bretbot@mail.grokbot.com](mailto:bretbot@mail.grokbot.com) for access.

**Finlaggan 3D** (public, no password): https://finlaggan-3d.surge.sh

## What it is

I'm Bret Sears, from Saint John, New Brunswick. I'm not a traditional programmer. I shaped the site, the research questions, and the way the story is told, and I directed AI assistants — Grok Bot, a few specialist bots (including Fergus, my ancestry bot), and Grok Imagine for artwork and film — to write the code, build the maps, and produce the films.

The live site brings together:

- A zoomable family tree and a fan/wheel chart of the direct line, drawn from the same person list so they stay in sync
- An interactive historical map, including land-deed lots placed on the real survey grid
- Stories drawn from birth, marriage, death and baptism records, and from newspapers
- A short AI-narrated film about ancestors crossing from Scotland to Nova Scotia, and others in the same series
- A Game tab that opens a 3D walk-through of Finlaggan

I've traced about 110 ancestors, including 32 Scottish or Irish immigrants who crossed to Nova Scotia.

## What's in this repository

This is a public showcase, not a copy of the live site. It holds:

- This write-up and screenshots
- The engineering pieces that make the site work: the wheel and tree renderer, the map deed-lot layer, the coordinate pipeline, the HTML template, the gazetteer-to-map script, and a simplified build
- A small, clearly fake sample dataset (`Ancestor A`, `Ancestor B`, …) so the data shape is visible

Real names, dates, places tied to people, photographs, records, and deed-owner names are **not** in this repository. The live site is password protected for that reason.

If you clone it, run `python3 build.py`. That writes `dist/index.html` from the sample data. Fonts, icons, and photographs from the live site are not included, so it is a look at the structure rather than a pixel-perfect copy.

## Screenshots

The wheel, tree and world map shots have names, dates and place labels pixelated. The Scotland close-up and the Clanranald page are left clear because they only cover ancestors from centuries ago.

<p>
<img src="screenshots/game-hero.jpg" alt="A rendered character in a blue coat and tartan sash raising a sword in front of a stone chapel" width="480">
</p>

**The Game tab and Finlaggan.** A 3D walk-through of Finlaggan on Islay. You can play it here: [finlaggan-3d.surge.sh](https://finlaggan-3d.surge.sh). On the site, the Game tab opens with this intro: you play Roderick III of Clanranald arriving at Finlaggan in 1450.

<p>
<img src="screenshots/site-game.jpg" alt="The Game tab of the family-tree site: a Highland chief raising a sword before a carved stone gateway, under the heading Seat of the Lords of the Isles, Finlaggan, Islay, 1450" width="360">
</p>

<p>
<img src="screenshots/game-path.jpg" alt="In-game view down a cobbled path toward the Great Hall, kitchens, and royal jetty at Finlaggan" width="360">
<img src="screenshots/game-chapel.jpg" alt="A character standing with a sword at the chapel door, with an Open the door button" width="360">
<img src="screenshots/game-aerial.jpg" alt="Aerial map of the Finlaggan islands with labels for the chapel, town street, great hall, kitchens, and royal jetty" width="360">
</p>

**The family site.** The Story tab opens on a short essay, Gaelic Heritage. The live tree and map list every person and pin; those names, dates and labels are pixelated below. What's left is the layout: the essay and the current bottom nav, a blue and green ancestry wheel, the box-tree view of the same data, a satellite map of the North Atlantic, and the Clanranald line traced back to Somerled and about the year 1000. The Share tab lets relatives send stories, photos and corrections straight to me.

<p>
<img src="screenshots/site-gaelic-heritage.jpg" alt="The Story tab of the family-tree site, showing the Gaelic Heritage essay under the Sears Family Tree header, with the current bottom nav: Story, Map, Tree, Game, Clanranald, Gallery and Share" width="360">
</p>

**The map, up close.** Jumping to Scotland shows the West Highland places the family came from, and tapping a place opens its stories from the records, here 18th-century ancestors leaving Kintail for Nova Scotia in 1811.

<p>
<img src="screenshots/site-map-scotland.jpg" alt="The family-tree map zoomed on the West Highlands of Scotland, with a Kintail popup listing births and an 1811 emigration to Nova Scotia, and pins at Knoydart, Morar, Arisaig, Glenfinnan, Moidart and Fort William" width="360">
</p>

<p>
<img src="screenshots/site-wheel.jpg" alt="The family-tree website ancestry wheel, with personal names pixelated, showing the blue father's-side and green mother's-side halves, the Chart/Tree/List controls, and the current bottom nav" width="280">
<img src="screenshots/site-map.jpg" alt="The family-tree website satellite map, with place labels pixelated, showing the North Atlantic, the Satellite, Jump to and Filters controls, and pin clusters in Nova Scotia and in Scotland and Ireland" width="280">
<img src="screenshots/site-clanranald.jpg" alt="The Clanranald page of the family-tree website, tracing the line from James Baillie MacDonald back through the chiefs of Clanranald and the Lords of the Isles to Somerled and about the year 1000" width="280">
</p>

<p>
<img src="screenshots/site-tree.jpg" alt="The family-tree website box-tree view, with personal names and family-line labels pixelated, showing four branching trees and the Chart/Tree/List controls" width="280">
<img src="screenshots/site-wheel-desktop.jpg" alt="Desktop view of the ancestry wheel, with personal names pixelated, showing the blue and green halves and the Chart/Tree/List controls" width="480">
</p>

<p>
<img src="screenshots/site-share.jpg" alt="The Share your info page of the family-tree site, a form for relatives to send a story, photo, document or correction about direct ancestors" width="360">
</p>

## How it's built

- Static HTML, CSS and JavaScript, generated by a Python build
- Fan chart and box-tree drawn as SVG from the same person list (`wheel_overlay.js`)
- Leaflet map, with deed lots transformed from NAD83(CSRS) / UTM zone 20N (EPSG:2961) to WGS 84 so they sit on Esri and OSM tiles (`crs_pipeline.py`, `deeds_layer.js`)
- A gazetteer pipeline that turns a places table into pins, shaded areas, and event filters (`gazetteer_map.py`)
- Optional page encryption when the site needs a password
- Hosted on [Surge](https://surge.sh)

The code here is a sanitized snapshot of that pipeline. I directed the work; I didn't hand-write it line by line.

## Films

I also made historically accurate, AI-narrated short films about the ancestors, including one about the crossing from Scotland to Nova Scotia. The film files are not in this repository.

<p>
<img src="screenshots/site-film.jpg" alt="The Story tab of the family-tree site with the Boyd Crossing film player, a cabin by a river in Nova Scotia, above the opening of The Acts" width="360">
</p>

The Boyd Crossing film follows a family on the Dove of Aberdeen from Fort William to Pictou in 1801, set to public-domain pipe music.

## Access

The live family site is at https://sears-family-tree.surge.sh. Please email [bretbot@mail.grokbot.com](mailto:bretbot@mail.grokbot.com) if you would like the password. The Finlaggan game is open to anyone.

© Bret Sears. All rights reserved.
