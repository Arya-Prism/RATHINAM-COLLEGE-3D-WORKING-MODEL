import type {
  BuildingCategory,
  CampusBuilding,
  CampusEvent,
  CampusZone,
  TourStop,
} from '../types/campus';

export const ZONE_META: Record<
  CampusZone,
  { id: CampusZone; label: string; colorVar: string; hexDay: string; hexNight: string; ringHex: number }
> = {
  learn: {
    id: 'learn',
    label: 'Learn',
    colorVar: 'var(--learn)',
    hexDay: '#3c7d2c',
    hexNight: '#93d07f',
    ringHex: 0x3c7d2c,
  },
  work: {
    id: 'work',
    label: 'Work',
    colorVar: 'var(--work)',
    hexDay: '#b85a10',
    hexNight: '#f5a866',
    ringHex: 0xb85a10,
  },
  live: {
    id: 'live',
    label: 'Live',
    colorVar: 'var(--live)',
    hexDay: '#1c6fa8',
    hexNight: '#82c4f2',
    ringHex: 0x1c6fa8,
  },
  play: {
    id: 'play',
    label: 'Play',
    colorVar: 'var(--play)',
    hexDay: '#8c2f8f',
    hexNight: '#e39be6',
    ringHex: 0x8c2f8f,
  },
};

export const ZONE_OPTIONS: { id: CampusZone; label: string }[] = [
  { id: 'learn', label: 'Learn' },
  { id: 'work', label: 'Work' },
  { id: 'live', label: 'Live' },
  { id: 'play', label: 'Play' },
];

export const CATEGORY_OPTIONS: { id: BuildingCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'academic', label: 'Academic' },
  { id: 'labs', label: 'Labs & R&D' },
  { id: 'amenities', label: 'Amenities' },
  { id: 'sports', label: 'Sports' },
  { id: 'hostels', label: 'Hostels' },
  { id: 'itpark', label: 'IT Park' },
  { id: 'entrance', label: 'Access' },
];

export function getCoimbatoreHour(date: Date = new Date()): number {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const h = Number(parts.find((p) => p.type === 'hour')?.value ?? '10');
    const m = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
    return (h % 24) + m / 60;
  } catch {
    const utcMinutes = date.getUTCHours() * 60 + date.getUTCMinutes();
    const istMinutes = (utcMinutes + 330) % 1440;
    return istMinutes / 60;
  }
}

export function formatHour(hour: number): string {
  const norm = ((hour % 24) + 24) % 24;
  const totalMinutes = Math.round(norm * 60) % 1440;
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function isNightHour(hour: number): boolean {
  const norm = ((hour % 24) + 24) % 24;
  return norm < 6.5 || norm >= 18.5;
}

export function getCoimbatoreDateLabel(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(date);
  } catch {
    return date.toDateString().slice(0, 10);
  }
}

export function estimateCoimbatoreTemp(
  hour: number,
  weather: 'clear' | 'cloudy' | 'rain' | 'mist',
): number {
  const norm = ((hour % 24) + 24) % 24;
  // Diurnal curve peaking ~14:30 IST around 31°C and cooling ~04:30 IST around 21°C
  const base = 26 + 5 * Math.sin(((norm - 8.5) / 24) * Math.PI * 2);
  const delta =
    weather === 'rain' ? -3.2 : weather === 'cloudy' ? -1.8 : weather === 'mist' ? -2.4 : 0;
  return Math.round(base + delta);
}

export const CAMPUS_IMAGES = {
  aerial: '/src/assets/images/campus_techzone_aerial_1798632591317.jpg',
  library: '/src/assets/images/library_interior_view_1798632592243.jpg',
  auditorium: '/src/assets/images/auditorium_interior_view_1798632591547.jpg',
  ideaLab: '/src/assets/images/idea_lab_interior_1798632591679.jpg',
};

/**
 * Spatial masterplan modeled directly from the attached Rathinam Techzone Campus PDF:
 * - Page 1 architectural scale model & Page 6 official campus map
 * - North edge: double-track railway line running west-to-east (z = -74)
 * - South-East: Pollachi Main Road (NH-209) & iconic orange/blue/green pillar Rathinam Main Gate
 * - West edge: Open green campus lawn framed by rain trees and coconut palms
 * - Central diagonal spine: 5 IT Park / SEZ towers (India Land, NOUS, Augusta/Pranas, Bently, Tech Cube)
 * - South-Central & East: Main College H-Wing, V-stilt Tilted Glass Wing, Auditorium, AIC RAISE Block
 * - North-East: Twin beige/charcoal L-shaped Hostels with solar roofs flanking the ochre badminton court
 */
export const DEFAULT_BUILDINGS: CampusBuilding[] = [
  {
    id: 'main-gate',
    name: 'Rathinam Techzone Main Gate',
    shortName: 'Main Gate',
    zone: 'play',
    category: 'entrance',
    categoryLabel: 'Main Entrance',
    style: 'gate',
    floors: 1,
    description:
      'Iconic main entrance portal along Pollachi Main Road (NH-209), featuring dark slate-clad monument walls, white louvered overhead canopy, and the three signature orange, blue, and green tubular pillars.',
    facilities: [
      '24×7 Security Checkpost',
      'Institution Directory Wall',
      'Direct NH-209 Bus Stop',
      'Landscaped Entry Median',
      'Campus Wayfinding Signage',
    ],
    transform: { x: 90.8, z: 57.2, width: 24, depth: 7, height: 8.5, rotationY: 0.524 },
    colors: {
      primary: '#f4f0e8',
      secondary: '#262d36',
      accent: '#e07a2c',
      glass: '#477b96',
    },
    cameraOffset: { x: 14, y: 11, z: 24 },
    navNodeId: 'n_gate',
    image: CAMPUS_IMAGES.aerial,
    imageCaption: 'Rathinam Techzone Campus, Eachanari, Coimbatore',
    approximationNote: 'Positioned parallel to Pollachi Main Road (NH-209) from reference entrance photographs.',
  },
  {
    id: 'college-gate',
    name: 'Rathinam College Secondary Gate',
    shortName: 'College Gate',
    zone: 'play',
    category: 'entrance',
    categoryLabel: 'Campus Access',
    style: 'college-gate',
    floors: 1,
    description:
      'Internal white concrete gateway leading from the main avenue straight into the academic college courtyard and student two-wheeler parking bays.',
    facilities: [
      'Two-Wheeler & Visitor Parking',
      'Security Booth',
      'Pedestrian Entry Lane',
    ],
    transform: { x: 34, z: 36, width: 12, depth: 4, height: 5.8, rotationY: 0.25 },
    colors: {
      primary: '#edece8',
      secondary: '#4a525c',
      accent: '#1c6fa8',
      glass: '#4b7e96',
    },
    cameraOffset: { x: 14, y: 10, z: 18 },
    navNodeId: 'n_cgate',
    approximationNote: 'Secondary gate modeled from reference campus entrance photos.',
  },
  {
    id: 'arts-science-block',
    name: 'Main College & Arts/Science Wing',
    shortName: 'College Wing',
    zone: 'learn',
    category: 'academic',
    categoryLabel: 'Academic Complex',
    style: 'admin',
    floors: 3,
    description:
      'Multi-wing H-shaped academic complex flanking the south-eastern arrival zone, housing Arts & Science, Architecture, Administration, and the brick-column Rathinam @ TIPS Global welcome porch.',
    departments: [
      'Arts & Science Programs',
      'School of Architecture',
      'Admissions & Admin Offices',
      'Rathinam @ TIPS Global',
    ],
    facilities: [
      'Smart Classrooms & Studios',
      'Admissions & Help Desk',
      'Brick-Column Welcome Porch',
      'Shaded Courtyard Lawn',
    ],
    transform: { x: 34, z: 16, width: 26, depth: 18, height: 11.5, rotationY: -0.45 },
    colors: {
      primary: '#f2efe9',
      secondary: '#3c434d',
      accent: '#9b4f34',
      glass: '#427691',
    },
    cameraOffset: { x: 26, y: 18, z: 26 },
    navNodeId: 'n_college_s',
    approximationNote: 'H-shaped footprint matches the masterplan scale model (Page 1).',
  },
  {
    id: 'tilted-glass-block',
    name: 'School of Management & Glass Wing',
    shortName: 'Glass Wing',
    zone: 'learn',
    category: 'academic',
    categoryLabel: 'Academic Block',
    style: 'eng-block-a',
    floors: 3,
    description:
      'Signature angled dark-blue reflective glass curtain-wall block with cantilevered corrugated roof supported by bold white V-shaped steel stilts, overlooking the ochre clay volleyball court beside AIC RAISE.',
    departments: [
      'Institute of Management',
      'Computer Science & AI',
      'Design & Media Studios',
    ],
    facilities: [
      'Angled Awning-Window Glass Facade',
      'V-Stilt Cantilevered Roof',
      'Adjacent Volleyball Clay Court',
      'Seminar & Lecture Halls',
    ],
    transform: { x: 64, z: -18, width: 20, depth: 11, height: 10.5, rotationY: -0.42 },
    colors: {
      primary: '#e8e6e1',
      secondary: '#39414a',
      accent: '#286488',
      glass: '#1f5373',
    },
    cameraOffset: { x: 16, y: 15, z: 24 },
    navNodeId: 'n_glass_s',
    approximationNote: 'Relocated to the east SEZ side swapping places with India Land Tower.',
  },
  {
    id: 'engineering-block',
    name: 'TOWER C',
    shortName: 'TOWER C',
    zone: 'learn',
    category: 'academic',
    categoryLabel: 'Academic Block',
    style: 'eng-block-b',
    floors: 4,
    description:
      'Modern four-story academic wing positioned near the central quad, featuring a recessed glass atrium, vertical sun-shading louver fins, a cantilevered arrival canopy, and rooftop pergola terrace.',
    departments: [
      'Computer Science & Engineering',
      'Electronics & Communication',
      'Artificial Intelligence & Data Science',
    ],
    facilities: [
      'Smart Classrooms & Seminar Halls',
      'Computing & Networking Labs',
      'Central Glass Atrium Stairwell',
      'Rooftop Pergola Terrace',
    ],
    transform: { x: -2, z: 4, width: 24, depth: 13, height: 12.5, rotationY: -0.42 },
    colors: {
      primary: '#f0ede7',
      secondary: '#343c47',
      accent: '#1f6c9a',
      glass: '#4384a8',
    },
    cameraOffset: { x: 8, y: 22, z: 25 },
    navNodeId: 'n_eng_e',
    approximationNote: 'Contemporary 4-story academic block facing the central courtyard.',
  },
  {
    id: 'grand-hall',
    name: 'Grand Hall & Ceremonial Pavilion',
    shortName: 'Grand Hall',
    zone: 'play',
    category: 'amenities',
    categoryLabel: 'Events & Gatherings',
    style: 'grand-hall',
    floors: 2,
    description:
      'Stately ceremonial hall directly opposite the Glass Wing across the campus avenue, distinguished by a classical six-column portico, triangular pediment, arched clerestory windows, and central cupola skylight dome.',
    facilities: [
      'Ceremonial Grand Banquet & Assembly Hall',
      'Six-Column Classical Entrance Portico',
      'VIP Lounge & Reception Foyer',
      'Landscaped Forecourt Steps',
    ],
    transform: { x: -21, z: 60, width: 22, depth: 12.5, height: 10.5, rotationY: 2.72 },
    colors: {
      primary: '#f3ede1',
      secondary: '#363c45',
      accent: '#b8732a',
      glass: '#346380',
    },
    cameraOffset: { x: 18, y: 15, z: -20 },
    navNodeId: 'n_grand_hall',
    approximationNote: 'Placed directly opposite the Glass Wing across the southern campus avenue.',
  },
  {
    id: 'auditorium',
    name: 'Main Auditorium & Convention Hall',
    shortName: 'Auditorium',
    zone: 'play',
    category: 'amenities',
    categoryLabel: 'Events & Culture',
    style: 'auditorium',
    floors: 2,
    description:
      'Large wide-span convention hall relocated along the northern campus edge right behind the Food Court, hosting convocations, technical conferences, and cultural fests.',
    facilities: [
      'Main Acoustic Auditorium Hall',
      'Stage & AV Projection Rig',
      'Pre-Function Foyer',
      'Backstage & Green Rooms',
    ],
    transform: { x: -9, z: -52, width: 22, depth: 12.5, height: 9.8, rotationY: 0 },
    colors: {
      primary: '#eceae4',
      secondary: '#4a525e',
      accent: '#6d2077',
      glass: '#477b96',
    },
    cameraOffset: { x: 18, y: 18, z: 24 },
    navNodeId: 'n_audi_n',
    image: CAMPUS_IMAGES.auditorium,
    imageCaption: 'Illustrative interior visualization · Main Auditorium stage',
    hasInteriorPreview: true,
    interiorLabel: 'Main Auditorium Interior',
    approximationNote: 'Relocated along the northern edge behind the Food Court beside the railway line.',
  },
  {
    id: 'central-library',
    name: 'Central Library (RFID Digital Centre)',
    shortName: 'Library',
    zone: 'learn',
    category: 'amenities',
    categoryLabel: 'Academic Resource',
    style: 'library',
    floors: 2,
    description:
      'Dedicated digital knowledge hub and RFID-automated library situated behind TOWER C right beside IDEA Lab, offering engineering references, quiet reading spaces, and high-speed e-journal terminals.',
    facilities: [
      'RFID Automated Circulation',
      'E-Journal & Digital Lab',
      'Quiet Reading Mezzanine',
      'Campus Wi-Fi Access',
    ],
    transform: { x: -4, z: -19, width: 13, depth: 11, height: 8.5, rotationY: -0.42 },
    colors: {
      primary: '#f4f0e8',
      secondary: '#3c434d',
      accent: '#3c7d2c',
      glass: '#5394ab',
    },
    cameraOffset: { x: 10, y: 14, z: 20 },
    navNodeId: 'n_lib_nw',
    image: CAMPUS_IMAGES.library,
    imageCaption: 'Illustrative interior visualization · Central Library atrium',
    hasInteriorPreview: true,
    interiorLabel: 'Central Library Atrium',
    approximationNote: 'Positioned behind TOWER C beside IDEA Lab.',
  },
  {
    id: 'nous-it-park',
    name: 'NOUS Infosystems · Rathinam Technopark',
    shortName: 'NOUS IT Park',
    zone: 'work',
    category: 'itpark',
    categoryLabel: 'IT Park & SEZ',
    style: 'nous',
    floors: 4,
    description:
      'Off-white 4-story IT park block featuring a dark charcoal ground plinth, recessed angled blue-glass central atrium, rooftop parapet fins, and a prominent vertical tenant monolith.',
    facilities: [
      'Corporate Engineering Floors',
      'Central Angled Glass Atrium',
      'Tenant Directory Monolith',
      'High-Speed Fiber Connectivity',
    ],
    transform: { x: 13, z: 22, width: 13, depth: 9, height: 12.5, rotationY: -0.42 },
    colors: {
      primary: '#f3f1ec',
      secondary: '#2b323b',
      accent: '#2c779e',
      glass: '#4794b8',
    },
    cameraOffset: { x: -6, y: 14, z: 22 },
    navNodeId: 'n_nous_s',
    approximationNote: 'Relocated to the former Library plaza beside College Wing.',
  },
  {
    id: 'augusta-it-block',
    name: 'Augusta & Pranas IT Block',
    shortName: 'Augusta IT',
    zone: 'work',
    category: 'itpark',
    categoryLabel: 'IT Park & SEZ',
    style: 'augusta',
    floors: 4,
    description:
      'Distinctive two-tone SEZ office building combining a tall sandstone-tiled service tower on the left with a dark-grey horizontal ribbon-glass corporate wing.',
    facilities: [
      'Software Development Suites',
      'Sandstone Core Stair/Lift Tower',
      'Ribbon-Window Workspace Floors',
      'Executive Conference Rooms',
    ],
    transform: { x: 60, z: 25, width: 13, depth: 9, height: 13.5, rotationY: 0.24 },
    colors: {
      primary: '#c9bba0',
      secondary: '#52565c',
      accent: '#d8d5cf',
      glass: '#598291',
    },
    cameraOffset: { x: 8, y: 15, z: 22 },
    navNodeId: 'n_augusta_s',
    approximationNote: 'Relocated into the east IT Park district beside College Wing.',
  },
  {
    id: 'bently-it-block',
    name: 'Bently & KGiSL Tech Block',
    shortName: 'Bently Tech',
    zone: 'work',
    category: 'itpark',
    categoryLabel: 'IT Park & SEZ',
    style: 'bently',
    floors: 4,
    description:
      'Modern white 4-story tech wing anchored by a tall flat metallic-grey blade wall and crowned by a bold burnt-orange architectural roof frame overlooking the campus lawn.',
    facilities: [
      'Multi-Tenant IT Suites',
      'Burnt-Orange Rooftop Frame',
      'Landscaped Front Lawn',
      'EV & Visitor Parking',
    ],
    transform: { x: 78, z: 29, width: 14, depth: 9, height: 13, rotationY: 0.24 },
    colors: {
      primary: '#eef0f2',
      secondary: '#7a8088',
      accent: '#c96f44',
      glass: '#4b7e96',
    },
    cameraOffset: { x: 10, y: 15, z: 22 },
    navNodeId: 'n_bently_s',
    approximationNote: 'Relocated into the east IT Park district near Main Gate.',
  },
  {
    id: 'cube-glass-it',
    name: 'Rathinam Tech Cube Tower',
    shortName: 'Tech Cube',
    zone: 'work',
    category: 'itpark',
    categoryLabel: 'IT Park & SEZ',
    style: 'cube-it',
    floors: 4,
    description:
      'Symmetrical precast light-grey 4-story corporate office building with three tall vertical blue-glass curtain bays and exterior structural fin accents.',
    facilities: [
      'IT & Consulting Floors',
      'Triple Vertical Glass Bays',
      'Lobby & Access Security',
      'Backup Power Systems',
    ],
    transform: { x: 84, z: 11, width: 13, depth: 9, height: 12.5, rotationY: -0.42 },
    colors: {
      primary: '#d8d9db',
      secondary: '#525860',
      accent: '#3e84a8',
      glass: '#4482a6',
    },
    cameraOffset: { x: 18, y: 15, z: 22 },
    navNodeId: 'n_cube_s',
    approximationNote: 'Relocated into the east IT Park & SEZ district south of India Land.',
  },
  {
    id: 'india-land-tower',
    name: 'India Land SEZ Tower',
    shortName: 'India Land',
    zone: 'work',
    category: 'itpark',
    categoryLabel: 'Industry & SEZ',
    style: 'india-land',
    floors: 6,
    description:
      'Landmark 6-story dark emerald-blue reflective glass SEZ tower split by a vertical pale textured stone facade core, paired with the iconic sweeping curved blue SEZ entrance canopy.',
    facilities: [
      'SEZ Corporate Office Floors',
      'Curved Blue SEZ Entry Gate',
      'High-Availability Data Fiber',
      'Executive Recruitment Lounge',
    ],
    transform: { x: -12, z: 22, width: 18, depth: 12, height: 18.5, rotationY: -0.42 },
    colors: {
      primary: '#dcdad4',
      secondary: '#1d363a',
      accent: '#276894',
      glass: '#1a474f',
    },
    cameraOffset: { x: -16, y: 20, z: 30 },
    navNodeId: 'n_india_s',
    approximationNote: 'Relocated opposite Grand Hall swapping places with Glass Wing.',
  },
  {
    id: 'aic-innovation-hub',
    name: 'AIC RAISE & Innovation Block',
    shortName: 'AIC RAISE',
    zone: 'work',
    category: 'labs',
    categoryLabel: 'Incubation & R&D',
    style: 'aic-raise',
    floors: 4,
    description:
      'Contemporary innovation and incubation centre combining a curved dark-glass corner atrium, sculpted charcoal stone relief wall, white colonnade terrace with terracotta deck, and colourful upper balcony accents.',
    facilities: [
      'Atal Incubation Centre (AIC RAISE)',
      'Startup Coworking Suites',
      'Terracotta Podium Terrace',
      'Mentorship & Pitch Halls',
    ],
    transform: { x: 46, z: -10, width: 16, depth: 11, height: 12.5, rotationY: -0.42 },
    colors: {
      primary: '#f2f3f5',
      secondary: '#3c424b',
      accent: '#d97834',
      glass: '#1c2f3c',
    },
    cameraOffset: { x: 20, y: 16, z: 22 },
    navNodeId: 'n_aic_s',
    image: CAMPUS_IMAGES.ideaLab,
    imageCaption: 'Illustrative interior visualization · Startup prototyping bay',
    hasInteriorPreview: true,
    interiorLabel: 'Innovation & Incubation Interior',
    approximationNote: 'Curved glass corner, stone relief wall, and terracotta deck modeled from Page 20.',
  },
  {
    id: 'idea-lab',
    name: 'AICTE IDEA Lab & Workshops',
    shortName: 'IDEA Lab',
    zone: 'work',
    category: 'labs',
    categoryLabel: 'Labs & Workshops',
    style: 'idea-lab',
    floors: 2,
    description:
      'Wide-span prototyping and engineering laboratory hall relocated to the left side of TOWER C, housing 3D printing, CNC machining, electronics, and civil/mechanical workshops.',
    facilities: [
      '3D Printing & Rapid Prototyping',
      'CNC & Laser Fabrication',
      'Mechanical & Civil Testing',
      'IoT & Robotics Workbenches',
    ],
    transform: { x: -17, z: -10, width: 12, depth: 9, height: 8.5, rotationY: -0.42 },
    colors: {
      primary: '#cfd5dc',
      secondary: '#39414a',
      accent: '#b85a10',
      glass: '#3b6d85',
    },
    cameraOffset: { x: -16, y: 15, z: 18 },
    navNodeId: 'n_idea_s',
    image: CAMPUS_IMAGES.ideaLab,
    imageCaption: 'Illustrative interior visualization · Prototyping & robotics bay',
    hasInteriorPreview: true,
    interiorLabel: 'IDEA Lab Prototyping Floor',
    approximationNote: 'Relocated directly to the left side of TOWER C.',
  },
  {
    id: 'hostel-north-l',
    name: 'TOWER A',
    shortName: 'TOWER A',
    zone: 'live',
    category: 'hostels',
    categoryLabel: 'Student Residence',
    style: 'hostel-boys',
    floors: 4,
    description:
      'Four-story L-shaped beige and dark-charcoal residential block adjacent to the northern railway line, crowned by a full rooftop solar PV array overlooking the ochre badminton court.',
    facilities: [
      'Furnished Multi-Sharing Rooms',
      'Full Rooftop Solar PV Array',
      'Ochre Badminton Courtyard',
      'Campus Wi-Fi & 24×7 Security',
    ],
    transform: { x: 30, z: -50, width: 22, depth: 16, height: 14.5 },
    colors: {
      primary: '#c9bc9f',
      secondary: '#3d3f44',
      accent: '#4a5d6e',
      glass: '#538aa6',
    },
    cameraOffset: { x: -16, y: 20, z: 32 },
    navNodeId: 'n_hostel_a',
    approximationNote: 'L-shaped massing, tan/charcoal walls, and full solar roof from Pages 2, 3, and 4.',
  },
  {
    id: 'hostel-west-l',
    name: 'TOWER B',
    shortName: 'TOWER B',
    zone: 'live',
    category: 'hostels',
    categoryLabel: 'Student Residence',
    style: 'hostel-girls',
    floors: 4,
    description:
      'Twin 4-story white and warm-beige residential wing bordering the central hostel courtyard and sports lane near the northern perimeter.',
    facilities: [
      'Gated Residential Wings',
      'Study Halls & Mess Access',
      'Open-Air Courtyard Space',
      'Solar Water Heating',
    ],
    transform: { x: 58, z: -50, width: 22, depth: 14, height: 14.5 },
    colors: {
      primary: '#e8e5df',
      secondary: '#43464d',
      accent: '#1c6fa8',
      glass: '#4b86a8',
    },
    cameraOffset: { x: 18, y: 20, z: 28 },
    navNodeId: 'n_hostel_b',
    approximationNote: 'Paired white/grey courtyard block modeled from Pages 2, 4, and 5.',
  },
  {
    id: 'canteen',
    name: 'Food Court & Campus Cafeteria',
    shortName: 'Food Court',
    zone: 'live',
    category: 'amenities',
    categoryLabel: 'Dining & Hangout',
    style: 'canteen',
    floors: 1,
    description:
      'Shaded dining pavilion serving students, hostel residents, and IT Park teams with multi-cuisine meals, snacks, beverages, and open-air patio umbrellas.',
    facilities: [
      'Multi-Cuisine Dining Counters',
      'Shaded Patio Seating',
      'Coffee & Bakery Kiosk',
      'RO Drinking Water Station',
    ],
    transform: { x: 14, z: -48, width: 12, depth: 9, height: 5.5 },
    colors: {
      primary: '#f4efe6',
      secondary: '#3c434d',
      accent: '#1c6fa8',
      glass: '#5c9bb5',
    },
    cameraOffset: { x: 14, y: 12, z: 18 },
    navNodeId: 'n_canteen',
    approximationNote: 'Dining pavilion serving the hostel and IT Park zones.',
  },
  {
    id: 'sports-ground',
    name: 'Campus Sports Court & Turf',
    shortName: 'Sports Court',
    zone: 'play',
    category: 'sports',
    categoryLabel: 'Sports & Athletics',
    style: 'sports',
    floors: 1,
    description:
      'Outdoor athletic zone with a floodlit football/cricket turf ground and painted court space at the eastern side of the north Techzone courtyard.',
    facilities: [
      'Turf Ground & Goalposts',
      'Basketball & Volleyball Court',
      'Floodlight Masts',
    ],
    transform: { x: 82, z: -42, width: 22, depth: 16, height: 4.5, rotationY: -0.42 },
    colors: {
      primary: '#267848',
      secondary: '#2f2438',
      accent: '#8c2f8f',
      glass: '#3b98c4',
    },
    cameraOffset: { x: 20, y: 20, z: 24 },
    navNodeId: 'n_sports',
    approximationNote: 'East campus court & athletics space.',
  },
];

export const GUIDED_TOUR_STOPS: TourStop[] = [
  {
    id: 'tour-main-gate',
    buildingId: 'main-gate',
    title: 'Rathinam Techzone Main Gate',
    narration:
      'Welcome to Rathinam Techzone Campus on Pollachi Main Road (NH-209), Eachanari. Recognized by its dark slate portal walls, sweeping louvered pergola, and orange, blue, and green pillars.',
    cameraPosition: { x: 105, y: 11, z: 81 },
    cameraTarget: { x: 90.8, y: 3.5, z: 57.2 },
    image: CAMPUS_IMAGES.aerial,
  },
  {
    id: 'tour-college-wing',
    buildingId: 'arts-science-block',
    title: 'Main College & Arts/Science Wing',
    narration:
      'Moving up the diagonal entry boulevard leads to the H-shaped college wing, housing Arts & Science, Architecture, and Administration.',
    cameraPosition: { x: 64, y: 20, z: 44 },
    cameraTarget: { x: 34, y: 5, z: 16 },
  },
  {
    id: 'tour-glass-wing',
    buildingId: 'tilted-glass-block',
    title: 'School of Management & Glass Wing',
    narration:
      'Now positioned on the eastern campus beside AIC RAISE and the Sports Court is the signature tilted blue curtain-wall wing with its white V-stilt overhang and clay volleyball court.',
    cameraPosition: { x: 84, y: 18, z: 12 },
    cameraTarget: { x: 64, y: 5, z: -18 },
  },
  {
    id: 'tour-grand-hall',
    buildingId: 'grand-hall',
    title: 'Grand Hall & Ceremonial Pavilion',
    narration:
      'Across the avenue opposite India Land Tower rises the Grand Hall, framed by classical columns, a pedimented entrance portico, and a central cupola skylight.',
    cameraPosition: { x: -2, y: 18, z: 38 },
    cameraTarget: { x: -21, y: 4.5, z: 60 },
  },
  {
    id: 'tour-engineering',
    buildingId: 'engineering-block',
    title: 'TOWER C',
    narration:
      'At the heart of campus stands TOWER C, joined on its left side by the AICTE IDEA Lab and behind by the domed Central Library.',
    cameraPosition: { x: 6, y: 22, z: 29 },
    cameraTarget: { x: -2, y: 5, z: 4 },
  },
  {
    id: 'tour-auditorium',
    buildingId: 'auditorium',
    title: 'Main Auditorium & Convention Hall',
    narration:
      'Tucked cleanly along the northern boundary behind the Food Court is the wide-span Main Auditorium serving convocations, conferences, and cultural events.',
    cameraPosition: { x: 4, y: 20, z: -20 },
    cameraTarget: { x: -9, y: 4.5, z: -52 },
    image: CAMPUS_IMAGES.auditorium,
  },
  {
    id: 'tour-it-spine',
    buildingId: 'nous-it-park',
    title: 'East IT Park & SEZ District',
    narration:
      'Clustered on the eastern side beside the College Wing and Main Gate are NOUS Infosystems, Augusta & Pranas Block, Bently Tech Block, and Tech Cube Tower.',
    cameraPosition: { x: 62, y: 28, z: 62 },
    cameraTarget: { x: 58, y: 6, z: 18 },
  },
  {
    id: 'tour-india-land',
    buildingId: 'india-land-tower',
    title: 'India Land SEZ Tower',
    narration:
      'Directly opposite the Grand Hall across the southern avenue rises the emerald-glass India Land SEZ Tower with its iconic curved blue entrance canopy.',
    cameraPosition: { x: -30, y: 22, z: 54 },
    cameraTarget: { x: -12, y: 7, z: 24 },
    image: CAMPUS_IMAGES.ideaLab,
  },
  {
    id: 'tour-hostels',
    buildingId: 'hostel-north-l',
    title: 'TOWER A & TOWER B · Railway Edge',
    narration:
      'Along the northern boundary beside the railway track sit TOWER A and TOWER B, the twin 4-story beige and white L-shaped residential wings enclosing an ochre badminton courtyard.',
    cameraPosition: { x: 46, y: 28, z: -14 },
    cameraTarget: { x: 44, y: 5, z: -50 },
  },
];

export const CAMPUS_EVENTS: CampusEvent[] = [
  {
    id: 'ev-hackathon',
    buildingId: 'aic-innovation-hub',
    title: 'Smart Campus Buildathon',
    category: 'Hackathon',
    schedule: 'Illustrative Event · AIC RAISE Hub',
    summary: '24-hour hardware and software student innovation sprint hosted inside the incubation centre.',
  },
  {
    id: 'ev-symposium',
    buildingId: 'auditorium',
    title: 'Annual Tech Symposium',
    category: 'Conference',
    schedule: 'Illustrative Event · Main Auditorium',
    summary: 'Keynote talks, technical paper presentations, and industry panels with guest speakers.',
  },
  {
    id: 'ev-placement',
    buildingId: 'india-land-tower',
    title: 'Industry Connect & Placements',
    category: 'Careers',
    schedule: 'Illustrative Event · SEZ Tower',
    summary: 'On-campus recruitment and internship showcase linking final-year students with IT Park firms.',
  },
  {
    id: 'ev-sports',
    buildingId: 'sports-ground',
    title: 'Inter-Dept Turf Cup',
    category: 'Sports',
    schedule: 'Illustrative Event · East Court',
    summary: 'Evening floodlit football, volleyball, and basketball knockout fixtures across departments.',
  },
];

export const CAMERA_PRESETS = {
  orbit: {
    position: { x: 36, y: 108, z: 146 },
    target: { x: 24, y: 0, z: -2 },
  },
  aerial: {
    position: { x: 26, y: 155, z: 22 },
    target: { x: 26, y: 0, z: -4 },
  },
  entrance: {
    position: { x: 105, y: 11, z: 81 },
    target: { x: 90.8, y: 3.5, z: 57.2 },
  },
  walk: {
    position: { x: 84, y: 2.6, z: 48 },
    target: { x: 40, y: 3.2, z: 38 },
  },
};
