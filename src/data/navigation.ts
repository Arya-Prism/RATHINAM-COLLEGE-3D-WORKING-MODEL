import type { NavEdge, NavNode } from '../types/campus';

/**
 * Exact campus road segments modeled after Page 1 architectural masterplan & Page 6 map:
 * - Pollachi Main Road (NH-209) along South-East edge
 * - Long diagonal entry boulevard curving NW past the Main College Wing & Villa Grid
 * - IT Park diagonal avenue linking NOUS, Augusta, Bently, and Tech Cube
 * - North-East Hostel & SEZ courtyard loop road
 * - West Residential Villa Grid parallel lanes
 */
export const CAMPUS_ROADS: {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  width: number;
  isHighway?: boolean;
}[] = [
  // Pollachi Main Road (NH-209) running continuously along south-east perimeter
  { x1: 48, z1: 94, x2: 152, z2: 34, width: 10, isHighway: true },

  // Main Entry Spur (exact 90° turn off NH-209 straight through Rathinam Main Gate)
  { x1: 96, z1: 66.3, x2: 86, z2: 49.0, width: 8.5 },
  // Main Entry Avenue continuing NW past College Wing & Gate
  { x1: 86, z1: 49.0, x2: 40, z2: 38, width: 7.2 },
  { x1: 40, z1: 38, x2: -6, z2: 44, width: 6.5 },
  { x1: -6, z1: 44, x2: -32, z2: 34, width: 6.5 },
  // Western perimeter road curving neatly beside Auditorium & Tech Cube
  { x1: -32, z1: 34, x2: -34, z2: -38, width: 5.5 },

  // College & SEZ spine road running NE toward India Land & Hostels
  { x1: 40, z1: 38, x2: 52, z2: 12, width: 6 },
  { x1: 52, z1: 12, x2: 76, z2: -6, width: 6 },
  { x1: 76, z1: -6, x2: 78, z2: -36, width: 5.5 },

  // East-West connector between SEZ row and Hostels (below railway)
  { x1: 78, z1: -36, x2: 24, z2: -36, width: 5.5 },
  { x1: 24, z1: -36, x2: -34, z2: -38, width: 5.5 },

  // Central diagonal avenue running north of IDEA Lab & Central Library
  { x1: 42, z1: -6, x2: -30, z2: -38, width: 5.8 },
  // Cross link from College Wing / TOWER C up to Central Avenue
  { x1: 12, z1: 28, x2: 40, z2: 2, width: 5.0 },
];

/**
 * Connected campus boundary green polygon nestled south of the double-track railway (z = -72)
 * and bounded cleanly on the south-east by Pollachi Main Road (NH-209).
 */
export const CAMPUS_GREEN_POLYGON: [number, number][] = [
  [-52, -64],
  [124, -64],
  [104, -36],
  [104, 12],
  [108, 52],
  [84, 66],
  [36, 46],
  [-4, 68],
  [-38, 66],
  [-46, 38],
  [-52, -16],
];

/**
 * Navigation graph strictly following roads/walkways and clearing all building bounding boxes
 * so A* pathfinding routes accurately from any campus landmark to another without cutting walls.
 */
export const NAV_NODES: NavNode[] = [
  { id: 'n_gate', x: 90.8, z: 57.2, label: 'Main Gate', landmarkBuildingId: 'main-gate', isRoad: true },
  { id: 'n_entry_bend', x: 86, z: 49, isRoad: true },
  { id: 'n_entry_mid', x: 64, z: 44, isRoad: true },
  { id: 'n_cgate', x: 40, z: 38, label: 'College Gate', landmarkBuildingId: 'college-gate', isRoad: true },

  // Southern & West entry spine
  { id: 'n_s_mid', x: 14, z: 42, isRoad: true },
  { id: 'n_sw_bend', x: -6, z: 44, isRoad: true },
  { id: 'n_india_s', x: -24, z: 38, label: 'India Land SEZ', landmarkBuildingId: 'india-land-tower', isRoad: true },
  { id: 'n_west_bend', x: -34, z: 22, isRoad: true },

  // College & IT Park East connectors
  { id: 'n_grand_hall', x: -18, z: 47, label: 'Grand Hall', landmarkBuildingId: 'grand-hall' },
  { id: 'n_college_s', x: 52, z: 26, label: 'College Wing', landmarkBuildingId: 'arts-science-block', isRoad: true },
  { id: 'n_augusta_s', x: 60, z: 43, label: 'Augusta IT Block', landmarkBuildingId: 'augusta-it-block', isRoad: true },
  { id: 'n_bently_s', x: 76, z: 46, label: 'Bently Tech Block', landmarkBuildingId: 'bently-it-block', isRoad: true },
  { id: 'n_nous_s', x: 14, z: 34, label: 'NOUS IT Park', landmarkBuildingId: 'nous-it-park' },
  { id: 'n_eng_e', x: 14, z: 12, label: 'TOWER C', landmarkBuildingId: 'engineering-block' },
  { id: 'n_west_audi', x: -26, z: 14, isRoad: true },

  // East SEZ / India Land spine
  { id: 'n_east_mid', x: 52, z: 12, isRoad: true },
  { id: 'n_aic_s', x: 46, z: 2, label: 'AIC RAISE Hub', landmarkBuildingId: 'aic-innovation-hub' },
  { id: 'n_east_turn', x: 78, z: -6, isRoad: true },
  { id: 'n_cube_s', x: 84, z: 2, label: 'Tech Cube Tower', landmarkBuildingId: 'cube-glass-it' },
  { id: 'n_glass_s', x: 78, z: -20, label: 'Glass Wing', landmarkBuildingId: 'tilted-glass-block', isRoad: true },
  { id: 'n_sports', x: 82, z: -34, label: 'Sports Court', landmarkBuildingId: 'sports-ground', isRoad: true },

  // Central diagonal avenue behind TOWER C (serving IDEA Lab & Central Library)
  { id: 'n_it_east', x: 40, z: 2, isRoad: true },
  { id: 'n_diag_1', x: 24, z: -4, isRoad: true },
  { id: 'n_lib_nw', x: -2, z: -25, label: 'Central Library', landmarkBuildingId: 'central-library', isRoad: true },
  { id: 'n_idea_s', x: -20, z: -24, label: 'IDEA Lab', landmarkBuildingId: 'idea-lab', isRoad: true },
  { id: 'n_it_nw', x: -34, z: -36, isRoad: true },

  // Northern hostel & canteen corridor (strictly between IT rear and Hostels)
  { id: 'n_north_e', x: 74, z: -36, isRoad: true },
  { id: 'n_hostel_b', x: 58, z: -36, label: 'TOWER B', landmarkBuildingId: 'hostel-west-l', isRoad: true },
  { id: 'n_north_jct', x: 38, z: -36, isRoad: true },
  { id: 'n_hostel_a', x: 28, z: -36, label: 'TOWER A', landmarkBuildingId: 'hostel-north-l', isRoad: true },
  { id: 'n_canteen', x: 14, z: -36, label: 'Food Court', landmarkBuildingId: 'canteen', isRoad: true },
  { id: 'n_audi_n', x: -9, z: -38, label: 'Main Auditorium', landmarkBuildingId: 'auditorium', isRoad: true },
];

export const NAV_EDGES: NavEdge[] = [
  { from: 'n_gate', to: 'n_entry_bend', type: 'road' },
  { from: 'n_entry_bend', to: 'n_bently_s', type: 'road' },
  { from: 'n_bently_s', to: 'n_entry_mid', type: 'road' },
  { from: 'n_entry_mid', to: 'n_augusta_s', type: 'road' },
  { from: 'n_augusta_s', to: 'n_cgate', type: 'road' },
  { from: 'n_entry_mid', to: 'n_college_s', type: 'road' },
  { from: 'n_cgate', to: 'n_college_s', type: 'road' },
  { from: 'n_cgate', to: 'n_s_mid', type: 'road' },
  { from: 'n_s_mid', to: 'n_nous_s', type: 'walkway' },
  { from: 'n_s_mid', to: 'n_sw_bend', type: 'road' },
  { from: 'n_sw_bend', to: 'n_india_s', type: 'road' },
  { from: 'n_sw_bend', to: 'n_grand_hall', type: 'walkway' },
  { from: 'n_grand_hall', to: 'n_india_s', type: 'walkway' },
  { from: 'n_india_s', to: 'n_west_bend', type: 'road' },
  { from: 'n_west_bend', to: 'n_west_audi', type: 'road' },
  { from: 'n_west_audi', to: 'n_it_nw', type: 'road' },

  // Academic plaza links
  { from: 'n_nous_s', to: 'n_eng_e', type: 'walkway' },
  { from: 'n_eng_e', to: 'n_it_east', type: 'walkway' },
  { from: 'n_college_s', to: 'n_east_mid', type: 'road' },
  { from: 'n_east_mid', to: 'n_aic_s', type: 'walkway' },
  { from: 'n_aic_s', to: 'n_it_east', type: 'walkway' },
  { from: 'n_east_mid', to: 'n_east_turn', type: 'road' },
  { from: 'n_east_turn', to: 'n_cube_s', type: 'walkway' },
  { from: 'n_east_turn', to: 'n_glass_s', type: 'road' },
  { from: 'n_glass_s', to: 'n_sports', type: 'road' },
  { from: 'n_sports', to: 'n_north_e', type: 'road' },

  // Central diagonal avenue behind TOWER C
  { from: 'n_it_east', to: 'n_diag_1', type: 'road' },
  { from: 'n_diag_1', to: 'n_lib_nw', type: 'road' },
  { from: 'n_lib_nw', to: 'n_idea_s', type: 'road' },
  { from: 'n_idea_s', to: 'n_it_nw', type: 'road' },

  // Northern hostel & canteen corridor
  { from: 'n_north_e', to: 'n_hostel_b', type: 'road' },
  { from: 'n_hostel_b', to: 'n_north_jct', type: 'road' },
  { from: 'n_north_jct', to: 'n_hostel_a', type: 'road' },
  { from: 'n_hostel_a', to: 'n_canteen', type: 'road' },
  { from: 'n_canteen', to: 'n_audi_n', type: 'road' },
  { from: 'n_audi_n', to: 'n_it_nw', type: 'road' },
];
