// NULLWAKE: THE LOST CORRIDOR — world constants, site catalogue and log copy.
// One clear job: every number and name the world is built from lives here, so a
// balance change never touches physics or drawing code.
export const GAME_NAME = 'NULLWAKE';
export const GAME_SUBTITLE = 'THE LOST CORRIDOR';
export const GAME_TAGLINE = 'Every trail leaves a world behind.';

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 3600, height: 2400 };
export const STEP = 1 / 60;

export const SHIP = {
  radius: 14,
  thrust: 260, // px/s^2 while the main engine burns
  boostThrust: 460, // px/s^2 while Shift boosts
  turnRate: 3.4, // rad/s
  brake: 200, // px/s^2 while S brakes
  maxSpeed: 420,
  fuelBurn: 2, // per second of main-engine thrust
  boostBurn: 5, // per second of boost
  brakeBurn: 2, // per second of braking
  scanTimeCost: 5, // seconds of mission time per scan pulse
  scanRadius: 850,
  scanCooldown: 3,
};

export const MISSION = {
  startFuel: 100,
  startHull: 100,
  timeLimit: 720, // 12:00 mission clock
  stationRefuel: 40,
  minDiscoveriesToWin: 3,
  collisionDamage: 12,
  strandedSpeed: 6, // below this, out of fuel and adrift counts as stranded
  strandedGrace: 5, // seconds of warning before the stranded ending
};

// Sites of the Veil Reach. `visible` sites show on the map from the start;
// `hidden` ones appear only when a scan pulse touches them or a clue reveals them.
// `reveals` names the hidden sites a survey of this site puts on the map.
export const SITES = [
  {
    id: 'dusk-relay', name: 'DUSK RELAY', kind: 'station',
    x: 420, y: 1200, radius: 46, color: '#8fd8ff',
    visible: true, home: true,
    blurb: 'A broken ring station, still holding fuel and an old nav database.',
    survey: { title: 'STATION DOCKED', effect: 'FUEL +40 · NAV DATA SYNCED', fuel: 40 },
  },
  {
    id: 'thren', name: 'THREN', kind: 'planet',
    x: 1080, y: 640, radius: 74, color: '#d98a4a',
    visible: true, reveals: ['iskara', 'myrix'],
    blurb: 'Copper-orange sands over black monoliths of an old civilisation.',
    survey: { title: 'THE CARVED HORIZON', effect: 'HIDDEN COORDS REVEALED', log: 'Monoliths on THREN point at two worlds the charts forgot.' },
  },
  {
    id: 'varkhos', name: 'VARKHOS', kind: 'giant',
    x: 2350, y: 780, radius: 150, color: '#c94f3d', gravity: 900000, gravityRadius: 560,
    visible: true,
    blurb: 'A deep-red gas giant. Its pull is the Reach’s best slingshot.',
    survey: { title: 'THE BENT HORIZON', effect: 'SLINGSHOT ROUTE CHARTED', log: 'VARKHOS bends every path. Ride it and the Gate costs half the fuel.' },
  },
  {
    id: 'iskara', name: 'ISKARA', kind: 'moon',
    x: 1750, y: 1560, radius: 58, color: '#7fe0d4',
    visible: false,
    blurb: 'Blue-green ice canyons over an ancient fuel seam.',
    survey: { title: 'THE SLEEPING RESERVOIR', effect: 'FUEL RECOVERED +35', fuel: 35, log: 'An old expedition fuel cache under ISKARA ice, reactivated.' },
  },
  {
    id: 'myrix', name: 'MYRIX', kind: 'planet',
    x: 2950, y: 1750, radius: 88, color: '#a06ee8',
    visible: false, reveals: ['hollow-gate'],
    blurb: 'A violet ocean world with glowing floating isles and rare bio-signals.',
    survey: { title: 'THE SINGING TIDE', effect: 'BIO-SIGNAL LOGGED · GATE LOCATED', log: 'MYRIX life sings in patterns. The pattern is a map to the Gate.' },
  },
  {
    id: 'hollow-gate', name: 'THE HOLLOW GATE', kind: 'gate',
    x: 3300, y: 420, radius: 110, color: '#ffd97a',
    visible: false, core: true,
    blurb: 'An ancient ring construct adrift in the deep Reach. The Corridor Core sleeps inside.',
    survey: { title: 'THE CORRIDOR AWAKENS', effect: 'CORRIDOR CORE RECOVERED', log: 'The Gate wakes. The lost corridor network lights up — the way home is open.' },
  },
];

export const SUN = { x: 1800, y: 260, radius: 120, color: '#ff9a3d', dangerRadius: 220 };

// Log lines the game writes as the run unfolds (title, place, effect, body).
export const LOG_COPY = {
  launch: { title: 'LAUNCH', place: 'DUSK RELAY', effect: 'MISSION START', body: 'Relay lost contact 41 days ago. Find the Corridor Core and come home.' },
  scanned: { title: 'SCAN PULSE', place: 'DEEP FIELD', effect: 'NEW CONTACTS', body: 'The pulse comes back with shapes the charts never held.' },
  stranded: { title: 'ADRIFT', place: 'THE VEIL REACH', effect: 'FUEL EMPTY', body: 'Engines cold. No station in reach. The Reach keeps the ship.' },
  hull: { title: 'HULL BREACH', place: 'IMPACT', effect: 'HULL -12', body: 'Something hard, something fast. Patch it and keep flying.' },
  win: { title: 'MISSION COMPLETE', place: 'DUSK RELAY', effect: 'CORE DELIVERED', body: 'The corridor is open again. The universe remembers every path.' },
  timeout: { title: 'STORMFRONT', place: 'THE VEIL REACH', effect: 'TIME LOST', body: 'The stellar storm swallows the Reach. The window is gone.' },
};

export const CONTROLS = 'W thrust · S brake · A/D turn · SHIFT boost · SPACE scan · E survey/dock · TAB star chart · R restart';
