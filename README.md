# RG Mirage 3D

A walkable 3D tour of a luxury three-bedroom apartment (three bedrooms, a study, open-air terraces, 1,218 sq ft carpet area). It runs in the browser on desktop, tablet and phone. Nothing is downloaded after the page loads.

**Live:** https://captainomega007.github.io/rg-mirage-3d/

An offline copy is a single file, [`docs/rg-mirage-3d.html`](docs/rg-mirage-3d.html). Download it and open it in any WebGL 2 browser.

## Using it

| Mode | What it does |
| --- | --- |
| Dollhouse | Cutaway view of the whole home. Drag to orbit, scroll or pinch to zoom. |
| Floor plan | Top-down plan. Tap a room to walk there. |
| Walk | First-person. Walk through every space, including the terraces. |

- **Desktop:** WASD or arrow keys to walk, Shift to sprint, drag to look, `R` to show or hide the room list.
- **Phone and tablet:** use the walk pad and drag to look. Swipe the room list down to close it.
- **Minimap:** shown while walking. Tap it for the full plan, and use the rotate button to keep it facing the way you look.
- **Lighting:** daylight, golden hour and night. Room lights are warm and bright, with sleek standing lamps around the seating area. They come on at full strength the moment you step into a room, stay on while you are there, and fade out gently (turning a deeper amber as they dim) once you have moved well away.
- **View settings:** separate controls for main lights and warm indirect LEDs, field of view, room scale and graphics quality (Performance, Balanced, Ultra). *Photo mode* hides the interface for a clean shot, and *Save view* downloads an image. *Save 4K PNG* renders the current aspect ratio at 3840 pixels on the long edge. Balanced and Ultra show one live reflection on the nearest visible mirror or bedroom TV in Walk mode. Performance uses a static finish.

Your lighting, quality and map preferences are remembered in the browser.
Open `#noir/day` or `#noir/night` to face the guest room collection. [View the 4K daylight render](public/previews/noir-4k.jpg).

## Run it locally

Node 22 or newer.

```sh
npm ci
npm run dev          # development server
npm run build        # production build into docs/
npm run build:html   # production build plus the single-file offline copy
```

`docs/` is the folder GitHub Pages serves (branch `main`, folder `/docs`).

## Project layout

| File | Role |
| --- | --- |
| `plan.js` | Room geometry and layout, in plan units (24 per foot) |
| `furniture.js`, `display.js`, `comics.js`, `floors.js` | Furniture models, artwork and floor finishes |
| `details.js` | Living floor finish, deck lanterns, contact shadows, planting and table settings |
| `botany.js` | Curved leaves, vein textures, stems, vines and blossoms |
| `daylight.js`, `reflections.js` | Baked skylight and local mirrors |
| `lighting.js`, `indirect.js`, `ceilings.js` | Fixtures, cove lighting and ceilings |
| `engine.js` | Renderer, collision, room lighting and quality scaling |
| `app.js`, `index.html`, `style.css` | Interface, minimaps and controls |

## Credits

See [`public/CREDITS.txt`](public/CREDITS.txt). Three.js is MIT licensed ([`public/THREE-LICENSE.txt`](public/THREE-LICENSE.txt)). Surface maps and the sky panorama are CC0 from Poly Haven.
