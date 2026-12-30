# Rathinam Campus Tour 3D

An interactive 3D virtual campus exploration platform for **Rathinam Technical Campus** (Rathinam Techzone, Pollachi Main Road / NH-209, Eachanari, Coimbatore, Tamil Nadu).

## Key Features

- **Interactive 3D Campus Environment**: 14 architecturally distinct, multi-part 3D structures including the Main Entrance Gate, Administrative Block, Computing & AI Block (CSE / AI & DS), Core Engineering Block (ECE / EEE / Mechanical / Biomedical), Central Library (RFID Digital Centre), AICTE IDEA Lab & AIC RAISE Hub, Rathinam IT Park & SEZ Tower, Heavy Engineering & Civil Workshops, Main Auditorium, Food Court & Cafeteria, Sports Complex (Turf, Basketball Court, Swimming Pool), Boys & Girls Hostels, and Solar Carport Parking Plaza.
- **Realistic Campus Surroundings**: Pollachi Main Road (NH-209), bus shelter, compound wall, internal roads, pedestrian walkways, central fountain plaza, distant Western Ghats horizon, instanced coconut palms and rain trees, streetlights, benches, and campus shuttle bus.
- **Camera Modes & Controls**: Smooth damped 360° Orbit, Aerial overview, Main Gate arrival view, and First-Person Walking mode (`WASD` / Arrow keys + drag look with building collision avoidance).
- **Interactive Selection & Information Panels**: Click any building in 3D, from the explorer list, or directly from the synchronized 2D mini-map to inspect departments, facilities, illustrative interior previews, and event notices.
- **Live Campus Search & Category Filters**: Weighted instant search across building names, departments, laboratories, and facilities with suggestion dropdown and category tabs.
- **A* Campus Wayfinding**: True A* shortest-path routing across the pedestrian/roadway graph with building-clearance validation, glowing 3D elevated pathway ribbon, directional chevrons, distance & walk-time estimates, intermediate landmarks, and step-by-step instructions.
- **Guided Virtual Tour**: 8-stop cinematic campus tour with smooth camera transitions, narration, progress bar, and Next / Previous / Exit controls.
- **Synchronized 2D Mini-Map & Compass**: Displays buildings, roads, walkways, active navigation route, selected block, and live camera bearing.
- **Day / Night Mode & Event Markers**: Toggle sunlit daytime vs. illuminated night ambiance (glowing windows, streetlights, and floodlights) and toggle floating campus event markers.
- **QR Deep-Link Sharing & 360° Interior Previews**: Pure client-side ISO/IEC 18004 QR code generator encoding direct `?building=<id>` deep links, plus drag-to-pan interior visualizations for key venues.
- **Editable Approximate Layout**: Live position (`X`, `Z`) and dimension (`width`, `depth`, `height`) sliders per building with local persistence and JSON export.

## Campus Data & Approximation Notice

Public institutional context reflects **Rathinam Technical Campus** inside the 70+ acre integrated **Rathinam Techzone Campus** on Pollachi Main Road (NH-209), Eachanari, Coimbatore. Because official CAD survey measurements are not publicly bundled, all 3D building coordinates, footprints, heights, road distances, and generated interior preview images are **approximate architectural visualizations** compressed to a walkable virtual scale. Dimensions and positions can be edited directly inside the app via **Edit Layout**.

## Keyboard Shortcuts

- **Mouse Drag / Scroll**: Orbit, pan, and zoom in 3D
- **W A S D / Arrow Keys**: Walk in First-Person mode
- **R**: Reset camera to campus overview
- **N**: Toggle Day / Night lighting
- **H**: Hide / show UI controls
- **Esc**: Close modal, exit tour, or deselect building

## Development & Scripts

```bash
npm install
npm run dev      # Start dev server on http://localhost:3000
npm run lint     # Type-check with TypeScript
npm run build    # Production Vite build
```

Run pure logic unit tests (A* pathfinding, building clearance, search, QR encoder):

```bash
npx --yes tsx --test src/utils/campusLogic.test.ts
```

## Project Structure

- `src/data/campus.ts` — Campus building catalog, departments, facilities, tour stops, events, and camera presets
- `src/data/navigation.ts` — Pedestrian/roadway waypoint graph and road segments
- `src/utils/pathfinding.ts` — Pure A* pathfinding and building-clearance checker
- `src/utils/search.ts` — Weighted live search and category filtering
- `src/utils/qr.ts` — Pure TypeScript ISO/IEC 18004 QR code matrix generator
- `src/three/textures.ts` — Procedural CanvasTextures (grass, asphalt, pavers, turf, windows, signboards)
- `src/three/CampusEnvironment.ts` — Terrain, Western Ghats horizon, roads, fountain plaza, instanced foliage, streetlights, shuttle
- `src/three/CampusBuildings.ts` — 14 bespoke multi-part architectural building models and event markers
- `src/three/NavigationPath.ts` — 3D glowing A* route ribbon and start/destination pins
- `src/three/CampusScene.ts` — WebGL lifecycle, software-WebGL guard, lighting, camera modes, and raycasting
- `src/components/` — Modular UI panels, mini-map, guided tour, modals, and controls
