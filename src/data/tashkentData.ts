export interface Point {
  x: number;
  y: number;
}

export interface MapNode {
  id: string;
  name: string;
  shortName?: string;
  x: number;
  y: number;
  isLandmark?: boolean;
  district?: string;
  kind?: 'hub' | 'metro' | 'park' | 'square' | 'culture' | 'junction';
}

export interface RoadEdge {
  id: string;
  from: string;
  to: string;
  streetName: string;
  width: number; // visual width in map units
  kind: 'boulevard' | 'avenue' | 'street' | 'walkway';
  /** Base canopy / awning shade even at solar noon (0..0.95) */
  baseShade: number;
  /** Offset factor when representing a shaded tree-lined sidewalk */
  note?: string;
}

export interface Building {
  id: string;
  name?: string;
  /** Height in meters (determines cast shadow length) */
  heightM: number;
  points: Point[];
  tone?: 'tower' | 'civic' | 'block' | 'heritage';
}

export interface ParkZone {
  id: string;
  name: string;
  points: Point[];
  canopyDensity: number; // 0..1
  labelPos?: Point;
}

export interface TreeCluster {
  x: number;
  y: number;
  r: number;
  tone?: 'deep' | 'mid' | 'soft';
}

export type CoolingSpotType = 'park' | 'fountain' | 'cafe' | 'metro';

export interface CoolingSpot {
  id: string;
  name: string;
  type: CoolingSpotType;
  nodeId: string;
  x: number;
  y: number;
  tempDropC: number;
  shadePercent: number;
  description: string;
  hours: string;
}

export interface DemoPreset {
  id: string;
  label: string;
  fromId: string;
  toId: string;
  suggestedTimeMin: number;
}

/** Map logical dimensions: 1200 x 800 (~3.0 km x 2.0 km, so 1 map unit = 2.5 m) */
export const MAP_WIDTH = 1200;
export const MAP_HEIGHT = 800;
export const METERS_PER_UNIT = 2.5;

export const NODES: MapNode[] = [
  // West: Tashkent City & Beshog'och
  { id: 'tashkent_city', name: 'Tashkent City bog‘i', shortName: 'Tashkent City', x: 190, y: 365, isLandmark: true, district: 'Shayxontohur', kind: 'park' },
  { id: 'tc_north', name: 'Islom Karimov / O‘zbekiston', x: 190, y: 235, kind: 'junction' },
  { id: 'tc_south', name: 'Beshog‘och ko‘chasi', x: 195, y: 515, kind: 'junction' },
  { id: 'humo_arena', name: 'Humo Arena', shortName: 'Humo Arena', x: 245, y: 650, isLandmark: true, district: 'Yakkasaroy', kind: 'culture' },

  // Anhor Canal Corridor
  { id: 'paxtakor', name: 'Paxtakor metro', shortName: 'Paxtakor', x: 355, y: 215, isLandmark: true, district: 'Shayxontohur', kind: 'metro' },
  { id: 'anhor_north', name: 'Anhor sohil yo‘li (Shimol)', x: 335, y: 330, kind: 'junction' },
  { id: 'anhor_mid', name: 'Anhor bog‘i ko‘prigi', shortName: 'Anhor ko‘prigi', x: 350, y: 455, isLandmark: true, district: 'Markaz', kind: 'park' },
  { id: 'anhor_south', name: 'Beshog‘och ko‘prigi', x: 380, y: 585, kind: 'junction' },
  { id: 'kosmonavtlar', name: 'Kosmonavtlar metro', shortName: 'Kosmonavtlar', x: 430, y: 690, isLandmark: true, district: 'Yakkasaroy', kind: 'metro' },

  // Central Spine: Mustaqillik - Navoiy Theatre - SUM
  { id: 'navoiy_avenue', name: 'Alisher Navoiy shoh ko‘chasi', x: 505, y: 205, kind: 'junction' },
  { id: 'mustaqillik', name: 'Mustaqillik maydoni', shortName: 'Mustaqillik', x: 505, y: 315, isLandmark: true, district: 'Yunusobod', kind: 'square' },
  { id: 'mustaqillik_east', name: 'Sailgoh boshlanishi', x: 605, y: 330, kind: 'junction' },
  { id: 'navoiy_theatre', name: 'Alisher Navoiy teatri', shortName: 'Navoiy teatri', x: 530, y: 475, isLandmark: true, district: 'Mirobod', kind: 'culture' },
  { id: 'karimov_mid', name: 'Islom Karimov / Buyuk Turon', x: 515, y: 590, kind: 'junction' },
  { id: 'sum', name: 'Markaziy univermag (SUM)', shortName: 'SUM', x: 635, y: 535, isLandmark: true, district: 'Mirobod', kind: 'hub' },

  // Sailgoh (Brodvey) & Central Blocks
  { id: 'kashgar_west', name: 'Shahrisabz / Navoiy', x: 675, y: 200, kind: 'junction' },
  { id: 'brodvey_mid', name: 'Sailgoh xiyoboni (Brodvey)', shortName: 'Brodvey', x: 705, y: 330, isLandmark: true, district: 'Markaz', kind: 'walkway' as MapNode['kind'] },
  { id: 'matbuotchilar', name: 'Matbuotchilar chorrahasi', x: 675, y: 435, kind: 'junction' },
  { id: 'mirobod_west', name: 'Shahrisabz / Nukus', x: 645, y: 655, kind: 'junction' },

  // Amir Temur Xiyoboni & East Side
  { id: 'amir_temur', name: 'Amir Temur xiyoboni', shortName: 'Amir Temur', x: 830, y: 335, isLandmark: true, district: 'Markaz', kind: 'square' },
  { id: 'uzb_ovozi', name: 'O‘zbekiston ovozi ko‘chasi', x: 845, y: 205, kind: 'junction' },
  { id: 'westminster', name: 'Istiqlol / Shahrisabz', x: 815, y: 475, kind: 'junction' },
  { id: 'ming_orik', name: 'Ming O‘rik metro', shortName: 'Ming O‘rik', x: 810, y: 595, isLandmark: true, district: 'Mirobod', kind: 'metro' },
  { id: 'oybek', name: 'Oybek metro', shortName: 'Oybek', x: 755, y: 710, isLandmark: true, district: 'Mirobod', kind: 'metro' },

  // Far East: Hamid Olimjon & Hyatt / Palace of Forums
  { id: 'hamid_olimjon', name: 'Hamid Olimjon metro', shortName: 'Hamid Olimjon', x: 1020, y: 200, isLandmark: true, district: 'Mirzo Ulug‘bek', kind: 'metro' },
  { id: 'sodiq_azimov', name: 'Sodiq Azimov / Taraqqiyot', x: 1015, y: 365, kind: 'junction' },
  { id: 'forum_east', name: 'Taraqqiyot / Istiqlol', x: 985, y: 510, kind: 'junction' },
  { id: 'toshkent_metro', name: 'Toshkent vokzali yo‘li', shortName: 'Mirobod bozori', x: 970, y: 660, isLandmark: true, district: 'Mirobod', kind: 'hub' },
];

export const LANDMARK_NODES = NODES.filter((n) => n.isLandmark);

export const ROADS: RoadEdge[] = [
  // West & Tashkent City loop
  { id: 'r1', from: 'tc_north', to: 'tashkent_city', streetName: 'Tashkent City xiyoboni', width: 6, kind: 'walkway', baseShade: 0.45 },
  { id: 'r2', from: 'tashkent_city', to: 'tc_south', streetName: 'Furqat bog‘ yo‘lagi', width: 6, kind: 'walkway', baseShade: 0.52 },
  { id: 'r3', from: 'tc_south', to: 'humo_arena', streetName: 'Afrosiyob ko‘chasi', width: 10, kind: 'avenue', baseShade: 0.14 },
  { id: 'r4', from: 'tc_north', to: 'paxtakor', streetName: 'Alisher Navoiy shoh ko‘chasi', width: 12, kind: 'boulevard', baseShade: 0.12 },
  { id: 'r5', from: 'tashkent_city', to: 'anhor_north', streetName: 'Tashkent City sharqiy yo‘li', width: 7, kind: 'street', baseShade: 0.34 },
  { id: 'r6', from: 'tashkent_city', to: 'anhor_mid', streetName: 'Olmazor bog‘ o‘tish yo‘li', width: 6, kind: 'walkway', baseShade: 0.62 },
  { id: 'r7', from: 'tc_south', to: 'anhor_south', streetName: 'Beshog‘och ko‘chasi', width: 9, kind: 'avenue', baseShade: 0.18 },
  { id: 'r8', from: 'humo_arena', to: 'anhor_south', streetName: 'Beshog‘och sohil yo‘li', width: 7, kind: 'street', baseShade: 0.44 },
  { id: 'r9', from: 'humo_arena', to: 'kosmonavtlar', streetName: 'Afrosiyob shoh ko‘chasi', width: 11, kind: 'boulevard', baseShade: 0.12 },

  // Anhor Canal shaded promenade (very cool!)
  { id: 'r10', from: 'paxtakor', to: 'anhor_north', streetName: 'Anhor bo‘yi soyali yo‘lagi', width: 6, kind: 'walkway', baseShade: 0.72 },
  { id: 'r11', from: 'anhor_north', to: 'anhor_mid', streetName: 'Anhor kanali sohil yo‘lagi', width: 6, kind: 'walkway', baseShade: 0.76 },
  { id: 'r12', from: 'anhor_mid', to: 'anhor_south', streetName: 'Anhor daraxtzor xiyoboni', width: 6, kind: 'walkway', baseShade: 0.70 },
  { id: 'r13', from: 'anhor_south', to: 'kosmonavtlar', streetName: 'Sharof Rashidov xiyoboni', width: 8, kind: 'street', baseShade: 0.36 },

  // Northern corridor (Navoiy -> O'zbekiston ovozi -> Hamid Olimjon)
  { id: 'r14', from: 'paxtakor', to: 'navoiy_avenue', streetName: 'Alisher Navoiy shoh ko‘chasi', width: 12, kind: 'boulevard', baseShade: 0.10 },
  { id: 'r15', from: 'navoiy_avenue', to: 'kashgar_west', streetName: 'Navoiy ko‘chasi', width: 11, kind: 'boulevard', baseShade: 0.16 },
  { id: 'r16', from: 'kashgar_west', to: 'uzb_ovozi', streetName: 'O‘zbekiston ovozi ko‘chasi', width: 8, kind: 'street', baseShade: 0.42 },
  { id: 'r17', from: 'uzb_ovozi', to: 'hamid_olimjon', streetName: 'Mustaqillik shoh ko‘chasi', width: 12, kind: 'boulevard', baseShade: 0.15 },
  { id: 'r18', from: 'paxtakor', to: 'mustaqillik', streetName: 'Paxtakor / Mustaqillik yerosti o‘tish', width: 6, kind: 'walkway', baseShade: 0.68 },

  // Central East-West: Mustaqillik -> Brodvey (Sailgoh) -> Amir Temur
  { id: 'r19', from: 'anhor_north', to: 'mustaqillik', streetName: 'Mustaqillik bog‘ yo‘lagi', width: 7, kind: 'walkway', baseShade: 0.66 },
  { id: 'r20', from: 'navoiy_avenue', to: 'mustaqillik', streetName: 'Mustaqillik maydoni kirish', width: 8, kind: 'walkway', baseShade: 0.56 },
  { id: 'r21', from: 'mustaqillik', to: 'mustaqillik_east', streetName: 'Sharof Rashidov xiyoboni', width: 9, kind: 'street', baseShade: 0.48 },
  { id: 'r22', from: 'mustaqillik_east', to: 'brodvey_mid', streetName: 'Sailgoh (Brodvey) soyali ko‘chasi', width: 7, kind: 'walkway', baseShade: 0.78 },
  { id: 'r23', from: 'brodvey_mid', to: 'amir_temur', streetName: 'Sailgoh (Brodvey) sharqiy qism', width: 7, kind: 'walkway', baseShade: 0.75 },

  // Vertical central corridors
  { id: 'r24', from: 'mustaqillik', to: 'navoiy_theatre', streetName: 'Buyuk Turon ko‘chasi', width: 8, kind: 'street', baseShade: 0.30 },
  { id: 'r25', from: 'anhor_mid', to: 'navoiy_theatre', streetName: 'Islom Karimov shoh ko‘chasi', width: 12, kind: 'boulevard', baseShade: 0.08 },
  { id: 'r26', from: 'mustaqillik_east', to: 'matbuotchilar', streetName: 'Matbuotchilar ko‘chasi', width: 7, kind: 'street', baseShade: 0.46 },
  { id: 'r27', from: 'kashgar_west', to: 'brodvey_mid', streetName: 'Shahrisabz shimoliy ko‘chasi', width: 9, kind: 'avenue', baseShade: 0.22 },
  { id: 'r28', from: 'brodvey_mid', to: 'matbuotchilar', streetName: 'Zarafshon ko‘chasi', width: 7, kind: 'street', baseShade: 0.48 },
  { id: 'r29', from: 'navoiy_theatre', to: 'matbuotchilar', streetName: 'Buxoro ko‘chasi', width: 7, kind: 'street', baseShade: 0.38 },

  // Southern sunny avenue vs shaded side streets
  { id: 'r30', from: 'navoiy_theatre', to: 'karimov_mid', streetName: 'Islom Karimov shoh ko‘chasi', width: 12, kind: 'boulevard', baseShade: 0.08 },
  { id: 'r31', from: 'navoiy_theatre', to: 'sum', streetName: 'Navoiy teatri xiyoboni', width: 7, kind: 'walkway', baseShade: 0.56 },
  { id: 'r32', from: 'matbuotchilar', to: 'sum', streetName: 'Buyuk Turon soyali yo‘lagi', width: 7, kind: 'street', baseShade: 0.40 },
  { id: 'r33', from: 'anhor_south', to: 'karimov_mid', streetName: 'O‘zbekiston shoh ko‘chasi', width: 11, kind: 'boulevard', baseShade: 0.12 },
  { id: 'r34', from: 'karimov_mid', to: 'sum', streetName: 'Islom Karimov / SUM chorrahasi', width: 10, kind: 'avenue', baseShade: 0.14 },
  { id: 'r35', from: 'karimov_mid', to: 'kosmonavtlar', streetName: 'Afrosiyob ko‘chasi', width: 10, kind: 'avenue', baseShade: 0.16 },
  { id: 'r36', from: 'kosmonavtlar', to: 'mirobod_west', streetName: 'Shahrisabz shoh ko‘chasi', width: 12, kind: 'boulevard', baseShade: 0.10 },
  { id: 'r37', from: 'sum', to: 'mirobod_west', streetName: 'Shevchenko ko‘chasi', width: 7, kind: 'street', baseShade: 0.38 },

  // Amir Temur xiyoboni & East connections
  { id: 'r38', from: 'uzb_ovozi', to: 'amir_temur', streetName: 'Amir Temur shoh ko‘chasi', width: 12, kind: 'boulevard', baseShade: 0.18 },
  { id: 'r39', from: 'amir_temur', to: 'westminster', streetName: 'Amir Temur xiyoboni yo‘lagi', width: 7, kind: 'walkway', baseShade: 0.72 },
  { id: 'r40', from: 'matbuotchilar', to: 'westminster', streetName: 'Istiqlol ko‘chasi', width: 9, kind: 'avenue', baseShade: 0.28 },
  { id: 'r41', from: 'sum', to: 'westminster', streetName: 'Shahrisabz ko‘chasi', width: 11, kind: 'boulevard', baseShade: 0.12 },
  { id: 'r42', from: 'westminster', to: 'ming_orik', streetName: 'Amir Temur shoh ko‘chasi', width: 12, kind: 'boulevard', baseShade: 0.15 },
  { id: 'r43', from: 'sum', to: 'ming_orik', streetName: 'Taras Shevchenko soyali ko‘chasi', width: 7, kind: 'street', baseShade: 0.50 },
  { id: 'r44', from: 'mirobod_west', to: 'oybek', streetName: 'Afrosiyob / Oybek ko‘chasi', width: 11, kind: 'boulevard', baseShade: 0.14 },
  { id: 'r45', from: 'ming_orik', to: 'oybek', streetName: 'Oybek metro xiyoboni', width: 8, kind: 'street', baseShade: 0.42 },

  // Far East Hamid Olimjon -> Mirobod
  { id: 'r46', from: 'amir_temur', to: 'sodiq_azimov', streetName: 'Mahtumquli ko‘chasi', width: 11, kind: 'boulevard', baseShade: 0.14 },
  { id: 'r47', from: 'hamid_olimjon', to: 'sodiq_azimov', streetName: 'Hamid Olimjon soyali xiyoboni', width: 8, kind: 'walkway', baseShade: 0.58 },
  { id: 'r48', from: 'uzb_ovozi', to: 'sodiq_azimov', streetName: 'O‘zbekiston ovozi bog‘ yo‘lagi', width: 7, kind: 'walkway', baseShade: 0.62 },
  { id: 'r49', from: 'sodiq_azimov', to: 'forum_east', streetName: 'Sodiq Azimov ko‘chasi', width: 8, kind: 'street', baseShade: 0.40 },
  { id: 'r50', from: 'westminster', to: 'forum_east', streetName: 'Istiqlol / Forumlar saroyi yo‘li', width: 10, kind: 'avenue', baseShade: 0.22 },
  { id: 'r51', from: 'ming_orik', to: 'forum_east', streetName: 'Yakkachinor ko‘chasi', width: 7, kind: 'street', baseShade: 0.48 },
  { id: 'r52', from: 'forum_east', to: 'toshkent_metro', streetName: 'Kichik halqa / Mirobod ko‘chasi', width: 10, kind: 'avenue', baseShade: 0.20 },
  { id: 'r53', from: 'ming_orik', to: 'toshkent_metro', streetName: 'Mirobod ko‘chasi', width: 8, kind: 'street', baseShade: 0.34 },
  { id: 'r54', from: 'oybek', to: 'toshkent_metro', streetName: 'Avliyoota ko‘chasi', width: 9, kind: 'avenue', baseShade: 0.26 },
];

/** Anhor canal polyline (flowing north-west to south) */
export const ANHOR_CANAL_POINTS: Point[] = [
  { x: 315, y: 0 },
  { x: 325, y: 120 },
  { x: 310, y: 240 },
  { x: 300, y: 360 },
  { x: 318, y: 470 },
  { x: 345, y: 600 },
  { x: 360, y: 800 },
];

export const PARK_ZONES: ParkZone[] = [
  {
    id: 'park_tashkent_city',
    name: 'Tashkent City bog‘i',
    canopyDensity: 0.65,
    labelPos: { x: 200, y: 410 },
    points: [
      { x: 118, y: 300 },
      { x: 275, y: 300 },
      { x: 280, y: 485 },
      { x: 120, y: 485 },
    ],
  },
  {
    id: 'park_anhor',
    name: 'Anhor sohil bog‘i',
    canopyDensity: 0.78,
    labelPos: { x: 335, y: 395 },
    points: [
      { x: 288, y: 250 },
      { x: 366, y: 250 },
      { x: 378, y: 550 },
      { x: 305, y: 550 },
    ],
  },
  {
    id: 'park_mustaqillik',
    name: 'Mustaqillik xiyoboni',
    canopyDensity: 0.68,
    labelPos: { x: 485, y: 310 },
    points: [
      { x: 425, y: 250 },
      { x: 575, y: 250 },
      { x: 580, y: 390 },
      { x: 425, y: 390 },
    ],
  },
  {
    id: 'park_broadway',
    name: 'Sailgoh xiyoboni',
    canopyDensity: 0.80,
    labelPos: { x: 705, y: 318 },
    points: [
      { x: 615, y: 305 },
      { x: 770, y: 305 },
      { x: 770, y: 360 },
      { x: 615, y: 360 },
    ],
  },
  {
    id: 'park_amir_temur',
    name: 'Amir Temur xiyoboni',
    canopyDensity: 0.82,
    labelPos: { x: 830, y: 350 },
    points: [
      { x: 775, y: 270 },
      { x: 890, y: 270 },
      { x: 905, y: 335 },
      { x: 890, y: 405 },
      { x: 775, y: 405 },
      { x: 758, y: 335 },
    ],
  },
  {
    id: 'park_navoiy',
    name: 'Navoiy teatri bog‘i',
    canopyDensity: 0.58,
    labelPos: { x: 525, y: 500 },
    points: [
      { x: 472, y: 432 },
      { x: 590, y: 432 },
      { x: 590, y: 530 },
      { x: 472, y: 530 },
    ],
  },
];

/** Visual tree canopy clusters across parks and shaded boulevards */
export const TREE_CLUSTERS: TreeCluster[] = [
  // Tashkent City
  { x: 145, y: 325, r: 22, tone: 'mid' },
  { x: 175, y: 345, r: 26, tone: 'deep' },
  { x: 245, y: 335, r: 24, tone: 'mid' },
  { x: 255, y: 445, r: 28, tone: 'deep' },
  { x: 145, y: 445, r: 25, tone: 'soft' },
  { x: 195, y: 465, r: 22, tone: 'mid' },

  // Anhor Canal trees
  { x: 332, y: 265, r: 20, tone: 'deep' },
  { x: 325, y: 300, r: 22, tone: 'mid' },
  { x: 336, y: 345, r: 24, tone: 'deep' },
  { x: 338, y: 392, r: 23, tone: 'mid' },
  { x: 346, y: 438, r: 25, tone: 'deep' },
  { x: 356, y: 486, r: 23, tone: 'mid' },
  { x: 368, y: 532, r: 22, tone: 'deep' },
  { x: 382, y: 568, r: 19, tone: 'soft' },

  // Mustaqillik xiyoboni
  { x: 450, y: 272, r: 22, tone: 'mid' },
  { x: 476, y: 280, r: 25, tone: 'deep' },
  { x: 540, y: 274, r: 24, tone: 'mid' },
  { x: 558, y: 345, r: 22, tone: 'deep' },
  { x: 448, y: 352, r: 26, tone: 'deep' },
  { x: 480, y: 368, r: 21, tone: 'mid' },

  // Brodvey (Sailgoh) double tree alley
  { x: 632, y: 320, r: 18, tone: 'deep' },
  { x: 656, y: 344, r: 19, tone: 'mid' },
  { x: 682, y: 320, r: 20, tone: 'deep' },
  { x: 710, y: 344, r: 19, tone: 'deep' },
  { x: 738, y: 320, r: 19, tone: 'mid' },
  { x: 760, y: 342, r: 18, tone: 'deep' },

  // Amir Temur xiyoboni iconic green ring
  { x: 792, y: 296, r: 26, tone: 'deep' },
  { x: 830, y: 284, r: 24, tone: 'mid' },
  { x: 872, y: 298, r: 26, tone: 'deep' },
  { x: 888, y: 336, r: 24, tone: 'mid' },
  { x: 872, y: 378, r: 26, tone: 'deep' },
  { x: 830, y: 388, r: 24, tone: 'deep' },
  { x: 792, y: 374, r: 24, tone: 'mid' },
  { x: 774, y: 336, r: 22, tone: 'deep' },

  // Navoiy Theatre park
  { x: 492, y: 452, r: 18, tone: 'mid' },
  { x: 568, y: 452, r: 18, tone: 'mid' },
  { x: 490, y: 508, r: 20, tone: 'deep' },
  { x: 572, y: 510, r: 19, tone: 'mid' },

  // East boulevards / Hamid Olimjon
  { x: 965, y: 252, r: 18, tone: 'mid' },
  { x: 988, y: 290, r: 19, tone: 'deep' },
  { x: 912, y: 240, r: 17, tone: 'mid' },
  { x: 865, y: 545, r: 18, tone: 'mid' },
  { x: 722, y: 605, r: 18, tone: 'soft' },
  { x: 785, y: 660, r: 17, tone: 'mid' },
];

/** Realistic central Tashkent buildings with heights (meters) that cast dynamic solar shadows */
export const BUILDINGS: Building[] = [
  // Tashkent City skyscrapers (dramatic long shadows!)
  { id: 'b_nest_one', name: 'Nest One', heightM: 76, tone: 'tower', points: [{ x: 64, y: 268 }, { x: 108, y: 268 }, { x: 108, y: 338 }, { x: 64, y: 338 }] },
  { id: 'b_tc_hilton', name: 'Hilton Tashkent', heightM: 58, tone: 'tower', points: [{ x: 66, y: 356 }, { x: 112, y: 356 }, { x: 112, y: 440 }, { x: 66, y: 440 }] },
  { id: 'b_tc_boulevard', heightM: 34, tone: 'block', points: [{ x: 130, y: 120 }, { x: 248, y: 120 }, { x: 248, y: 188 }, { x: 130, y: 188 }] },
  { id: 'b_tc_south_1', heightM: 42, tone: 'block', points: [{ x: 92, y: 548 }, { x: 176, y: 548 }, { x: 176, y: 632 }, { x: 92, y: 632 }] },
  { id: 'b_humo', name: 'Humo Arena', heightM: 28, tone: 'civic', points: [{ x: 176, y: 678 }, { x: 300, y: 678 }, { x: 300, y: 742 }, { x: 176, y: 742 }] },

  // Paxtakor & North Navoiy blocks
  { id: 'b_paxtakor_st', name: 'Paxtakor majmuasi', heightM: 24, tone: 'civic', points: [{ x: 368, y: 92 }, { x: 478, y: 92 }, { x: 478, y: 168 }, { x: 368, y: 168 }] },
  { id: 'b_navoiy_n1', heightM: 38, tone: 'block', points: [{ x: 518, y: 88 }, { x: 628, y: 88 }, { x: 628, y: 168 }, { x: 518, y: 168 }] },
  { id: 'b_navoiy_n2', heightM: 48, tone: 'tower', points: [{ x: 672, y: 82 }, { x: 790, y: 82 }, { x: 790, y: 168 }, { x: 672, y: 168 }] },
  { id: 'b_uzb_n3', heightM: 36, tone: 'block', points: [{ x: 840, y: 92 }, { x: 942, y: 92 }, { x: 942, y: 170 }, { x: 840, y: 170 }] },

  // Around Mustaqillik & Sailgoh (Brodvey)
  { id: 'b_senate', name: 'Senat binosi', heightM: 26, tone: 'heritage', points: [{ x: 392, y: 274 }, { x: 422, y: 274 }, { x: 422, y: 368 }, { x: 392, y: 368 }] },
  { id: 'b_cabinet', heightM: 44, tone: 'civic', points: [{ x: 618, y: 228 }, { x: 734, y: 228 }, { x: 734, y: 286 }, { x: 618, y: 286 }] },
  { id: 'b_finance', heightM: 38, tone: 'block', points: [{ x: 576, y: 366 }, { x: 650, y: 366 }, { x: 650, y: 416 }, { x: 576, y: 416 }] },
  { id: 'b_hyatt_mid', heightM: 46, tone: 'tower', points: [{ x: 696, y: 374 }, { x: 758, y: 374 }, { x: 758, y: 446 }, { x: 696, y: 446 }] },
  { id: 'b_kashgar_block', heightM: 32, tone: 'block', points: [{ x: 778, y: 222 }, { x: 822, y: 222 }, { x: 822, y: 260 }, { x: 778, y: 260 }] },

  // Hotel Uzbekistan & Palace of Forums
  { id: 'b_hotel_uzb', name: 'O‘zbekiston mehmonxonasi', heightM: 64, tone: 'tower', points: [{ x: 916, y: 262 }, { x: 974, y: 262 }, { x: 974, y: 344 }, { x: 916, y: 344 }] },
  { id: 'b_forum_palace', name: 'Forumlar saroyi', heightM: 32, tone: 'heritage', points: [{ x: 896, y: 388 }, { x: 988, y: 388 }, { x: 988, y: 468 }, { x: 896, y: 468 }] },
  { id: 'b_hamid_towers', name: 'Hamid Olimjon minoralari', heightM: 62, tone: 'tower', points: [{ x: 1052, y: 112 }, { x: 1118, y: 112 }, { x: 1118, y: 218 }, { x: 1052, y: 218 }] },
  { id: 'b_east_block_1', heightM: 40, tone: 'block', points: [{ x: 1046, y: 268 }, { x: 1132, y: 268 }, { x: 1132, y: 356 }, { x: 1046, y: 356 }] },
  { id: 'b_east_block_2', heightM: 44, tone: 'block', points: [{ x: 1030, y: 406 }, { x: 1120, y: 406 }, { x: 1120, y: 500 }, { x: 1030, y: 500 }] },

  // Navoiy Theatre & SUM corridor
  { id: 'b_opera', name: 'Navoiy teatri', heightM: 22, tone: 'heritage', points: [{ x: 502, y: 444 }, { x: 562, y: 444 }, { x: 562, y: 498 }, { x: 502, y: 498 }] },
  { id: 'b_poytaxt', heightM: 52, tone: 'tower', points: [{ x: 404, y: 498 }, { x: 462, y: 498 }, { x: 462, y: 568 }, { x: 404, y: 568 }] },
  { id: 'b_sum_building', name: 'SUM binosi', heightM: 36, tone: 'civic', points: [{ x: 598, y: 472 }, { x: 668, y: 472 }, { x: 668, y: 520 }, { x: 598, y: 520 }] },
  { id: 'b_westminster_b', name: 'Westminster binosi', heightM: 30, tone: 'heritage', points: [{ x: 702, y: 474 }, { x: 786, y: 474 }, { x: 786, y: 542 }, { x: 702, y: 542 }] },
  { id: 'b_central_b2', heightM: 42, tone: 'block', points: [{ x: 842, y: 504 }, { x: 944, y: 504 }, { x: 944, y: 568 }, { x: 842, y: 568 }] },

  // Southern blocks (Kosmonavtlar / Oybek / Mirobod)
  { id: 'b_south_1', heightM: 36, tone: 'block', points: [{ x: 432, y: 612 }, { x: 500, y: 612 }, { x: 500, y: 666 }, { x: 432, y: 666 }] },
  { id: 'b_south_2', heightM: 48, tone: 'tower', points: [{ x: 548, y: 568 }, { x: 618, y: 568 }, { x: 618, y: 632 }, { x: 548, y: 632 }] },
  { id: 'b_south_3', heightM: 34, tone: 'block', points: [{ x: 678, y: 576 }, { x: 768, y: 576 }, { x: 768, y: 642 }, { x: 678, y: 642 }] },
  { id: 'b_south_4', heightM: 46, tone: 'block', points: [{ x: 846, y: 624 }, { x: 938, y: 624 }, { x: 938, y: 696 }, { x: 846, y: 696 }] },
  { id: 'b_south_5', heightM: 40, tone: 'block', points: [{ x: 1004, y: 552 }, { x: 1106, y: 552 }, { x: 1106, y: 648 }, { x: 1004, y: 648 }] },
  { id: 'b_south_6', heightM: 30, tone: 'block', points: [{ x: 502, y: 698 }, { x: 612, y: 698 }, { x: 612, y: 760 }, { x: 502, y: 760 }] },
];

export const COOLING_SPOTS: CoolingSpot[] = [
  {
    id: 'cs_tashkent_city_fountain',
    name: 'Musiqali favvora',
    type: 'fountain',
    nodeId: 'tashkent_city',
    x: 205,
    y: 392,
    tempDropC: 5,
    shadePercent: 72,
    description: 'Katta favvora atrofidagi salqin suv bug‘i va daraxtli o‘rindiqlar.',
    hours: '08:00 – 23:00',
  },
  {
    id: 'cs_anhor_promenade',
    name: 'Anhor sohil soyasi',
    type: 'park',
    nodeId: 'anhor_mid',
    x: 332,
    y: 446,
    tempDropC: 6,
    shadePercent: 86,
    description: 'Kanal ustidan esadigan shabada va qalin chinor soyalari.',
    hours: '24 soat ochiq',
  },
  {
    id: 'cs_mustaqillik_park',
    name: 'Mustaqillik xiyoboni',
    type: 'park',
    nodeId: 'mustaqillik',
    x: 492,
    y: 325,
    tempDropC: 5,
    shadePercent: 76,
    description: 'Keng archazor va favvora yo‘lagi — tush paytida ham salqin.',
    hours: '06:00 – 23:00',
  },
  {
    id: 'cs_brodvey_cafe',
    name: 'Sailgoh salqin kafesi',
    type: 'cafe',
    nodeId: 'brodvey_mid',
    x: 698,
    y: 332,
    tempDropC: 4,
    shadePercent: 84,
    description: 'Soyabonli terassa, bepul ichimlik suvi to‘ldirish va sovuq ichimliklar.',
    hours: '09:00 – 23:00',
  },
  {
    id: 'cs_amir_temur_trees',
    name: 'Amir Temur daraxtzori',
    type: 'park',
    nodeId: 'amir_temur',
    x: 842,
    y: 318,
    tempDropC: 6,
    shadePercent: 88,
    description: 'Markazdagi eng zich chinor soyasi — issiq kunda tabiiy salqinlik.',
    hours: '24 soat ochiq',
  },
  {
    id: 'cs_navoiy_fountain',
    name: 'Navoiy teatri favvorasi',
    type: 'fountain',
    nodeId: 'navoiy_theatre',
    x: 544,
    y: 472,
    tempDropC: 5,
    shadePercent: 68,
    description: 'Keng favvora maydoni, dam olish uchun soya o‘rindiqlar.',
    hours: '08:00 – 22:30',
  },
  {
    id: 'cs_paxtakor_metro',
    name: 'Paxtakor metro bekati',
    type: 'metro',
    nodeId: 'paxtakor',
    x: 356,
    y: 214,
    tempDropC: 8,
    shadePercent: 100,
    description: 'Konditsionerli yerosti o‘tish va salqin metro kirish zali.',
    hours: '05:00 – 00:00',
  },
  {
    id: 'cs_oybek_metro',
    name: 'Oybek metro bekati',
    type: 'metro',
    nodeId: 'oybek',
    x: 755,
    y: 708,
    tempDropC: 8,
    shadePercent: 100,
    description: 'Soyali yerosti yo‘lagi va salqin chiqish darvozasi.',
    hours: '05:00 – 00:00',
  },
  {
    id: 'cs_ming_orik_cafe',
    name: 'Shevchenko muzqaymoq bar',
    type: 'cafe',
    nodeId: 'ming_orik',
    x: 794,
    y: 590,
    tempDropC: 5,
    shadePercent: 74,
    description: 'Daraxt soyasidagi kichik dam olish nuqtasi va sovuq suv.',
    hours: '10:00 – 22:00',
  },
  {
    id: 'cs_hamid_olimjon_metro',
    name: 'Hamid Olimjon bekati',
    type: 'metro',
    nodeId: 'hamid_olimjon',
    x: 1020,
    y: 202,
    tempDropC: 7,
    shadePercent: 95,
    description: 'Baland binolar soyasidagi metro bekati va daraxtli maydon.',
    hours: '05:00 – 00:00',
  },
];

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: 'p1',
    label: 'Tashkent City → Amir Temur',
    fromId: 'tashkent_city',
    toId: 'amir_temur',
    suggestedTimeMin: 16 * 60, // 16:00 dramatic afternoon sun!
  },
  {
    id: 'p2',
    label: 'Paxtakor → Oybek',
    fromId: 'paxtakor',
    toId: 'oybek',
    suggestedTimeMin: 14 * 60 + 30,
  },
  {
    id: 'p3',
    label: 'Humo Arena → Hamid Olimjon',
    fromId: 'humo_arena',
    toId: 'hamid_olimjon',
    suggestedTimeMin: 17 * 60 + 15,
  },
];

export const COOLING_SPOT_META: Record<
  CoolingSpotType,
  { label: string; color: string; bg: string }
> = {
  park: { label: 'Bog‘ va soya', color: '#0d6e52', bg: '#e6f4ef' },
  fountain: { label: 'Favvora', color: '#0369a1', bg: '#e0f2fe' },
  cafe: { label: 'Suv va kafe', color: '#b45309', bg: '#fef3c7' },
  metro: { label: 'Salqin bekat', color: '#4338ca', bg: '#e0e7ff' },
};
