// LAMPBLACK - every number the game is tuned by, in one place. Distances are world pixels, times are seconds.

export const LANTERN = {
  range: 440,
  halfAngle: 0.56,
  spill: 80,
  shutteredSpill: 36,
  burnSeconds: 150, // a full lantern, held open
  flaskRefill: 0.4,
  startMatches: 2,
};

export const ROOM_LAMP = {
  radius: 250,
  burnSeconds: 26,
  reach: 50,
  snuffAfter: 1.4, // once it has learned to snuff, a lure only lasts until it arrives plus this
};

export const GUEST = {
  radius: 15,
  driftSpeed: 46,
  drawnSpeed: 86,
  huntSpeed: 108,
  speedPerLesson: 6,
  seesLanternAt: 560,
  feelsLampAt: 780,
  bumpsIntoYouAt: 56,
  catchAt: 25,
  lingerSeconds: 3.5,
  recoilSeconds: 5,
};

export const PLAYER = {
  radius: 11,
  walkSpeed: 118,
  creepSpeed: 54,
  walkNoiseRadius: 210, // a walking step is heard this far once the Guest has learned your step
  stepEvery: 0.38,
  startPulse: 3,
  mercySeconds: 2.6,
};

/** The whole palette: black, greys that only show where light falls, and one colour (lamp amber). */
export const PALETTE = {
  amber: '#f4a73c',
  amberSoft: '#c98a3a',
  amberDim: '#7a4d1c',
  bone: '#efe6d6',
  ink: '#050506',
};

export const CELL = 40;
export const COLS = 44;
export const ROWS = 28;
export const VIEW_W = 1280;
export const VIEW_H = 800;
export const ZOOM = 1.6; // screen pixels per world pixel: close enough that the dark fills most of the frame
