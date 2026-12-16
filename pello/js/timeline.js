// All timing and placement in one place. S = one window height of scroll; every track is a list of [scroll position in S, value].
// l = laptop layout (numbers are px in a 1440 x 900 window), p = phone layout (px in a 390 x 844 window).

// Pictures per set, by picture shape: l = wide, p = portrait, s = square with a clear background.
const COUNT = {
  light: { l: 13, p: 7 }, drop: { l: 45, p: 23 }, dish: { s: 150 }, desk: { l: 48, p: 24 },
  flipdown: { l: 40, p: 20 }, flip: { l: 24, p: 24 }, rim: { l: 48, p: 24 }, grain: { l: 12, p: 12 }, micro: { s: 12 },
  'model-1': { s: 20 }, 'model-2': { s: 20 }, 'model-3': { s: 20 }
};

const END = 32;                     // the film ends here, then the page scrolls normally

const FRAME = {                     // which picture of a set shows at which scroll position
  drop: [[.25, 0], [2.2, 44]],
  dish: [[.25, 0], [2.2, 44], [4, 134], [7.05, 134], [7.55, 110], [8.05, 134]],
  desk: [[13, 0], [14.6, 47]],
  flipdown: [[22.3, 0], [23.8, 39]],
  rim: [[25.4, 0], [26.8, 47]]
};

const AT = {                        // when things happen
  wordmark: [.12, .85],             // big wordmark flies to the small one
  dishOn: [.5, .88],                // the cut-out dish takes over from the same dish in the desk picture
  plateOff: [.9, 1.9],              // the desk goes dark
  handUp: [4.2, 5], handDown: [6.8, 7.3],
  aura: [5.4, 5.7, 6.55, 6.9],      // edge light: in, full, full, out
  boxDraw: [7, 7.7], circleOff: [8.2, 8.5], label: [7.05, 7.4], labelUp: [7.5, 8],
  phraseIn: [7.5, 8.15], phraseSmall: [8.5, 9.15], phraseOff: [13.15, 13.5],
  boxGrow: [8.3, 9], picture: [8.35, 8.75],
  reel: [9.35, 12.85], thumbs: [9.2, 9.5, 12.9, 13.2],
  coverType: [13, 13.75], open: [13.35, 14.35],
  column: [14.4, 14.8, 19.95, 20.4],
  heat: [16.2, 17.2], deskOff: [18, 18.55],
  sketches: [18.25, 20.75], circles: [18.2, 18.8], round: [18.6, 19.8], circleHome: [19.95, 20.5], circleGrow: [20.6, 21.25], word: [20.7, 21.2],
  circleDrop: [21.4, 21.85], windowFill: [21.7, 21.88], windowOpen: [21.9, 22.3],
  forcedFlip: [24.85, 25.2], grain: [26.8, 27.15],
  clayIn: [28.6, 29.5], clayOut: [29.7, 30.9], light: [29.95, 30.8],
  paper: 31.45, cream: [31.75, 32]  // past 31.45 the page turns cream by itself in half a second, so nobody can stop halfway; the second pair is the safety net for a fast scroll
};

const VALUE = {
  l: {
    zoom: [[.25, 1], [2.2, 1.01]],                                                              // push in on desk and dish together
    dish: [[2.2, 560], [2.9, 560], [3.9, 378], [4.5, 265], [6.9, 265], [7.6, 256]],             // dish width
    dishY: [[0, 450]], boxY: 450, box: [445, 445, 570, 734], gap: 6, ring: 202,
    thumb: [195, 250, 323, 15],                                                                 // width, height, top, gap
    label: [45, 450, 307, 259], phrase: [45, 1350, 512, 304, 36], labelSize: 22,               // label: x, start, up, final; on phones the second one follows from the size of the phrase; phrase: x, full width, baseline big, baseline small, small size
    deskFocus: [.64, .56], circle: [947, 447, 90, 72], circleHome: [720, 450], word: 1350
  },
  p: {
    zoom: [[.25, 1], [2.2, 1.18]],
    dish: [[2.2, 440], [2.9, 430], [3.9, 300], [4.5, 258], [6.9, 258], [7.6, 188]],
    dishY: [[2.2, 422], [3.9, 461]], boxY: 461, box: [324, 324, 326, 417], gap: 6, ring: 147,
    thumb: null, label: [39, 277, 0, 192], phrase: [18, 354, 246, 233, 30], labelSize: 18,
    deskFocus: [.5, .52], circle: [195, 420, 85, 68], circleHome: [195, 422], word: 354
  }
};

const SHADE = {                     // quiet darkening over the pictures so text on them reads
  top: [[0, .45], [.9, .4], [1.5, 0], [13.6, 0], [14.2, .5], [18, .5], [18.5, 0], [22, 0], [22.3, .5], [23.5, .5], [23.8, .86], [25, .86], [25.3, .5], [26.8, .5], [27.1, .25], [29.5, .25]],
  topReach: [[0, .3], [23.5, .3], [23.8, .62], [25, .62], [25.3, .3]],
  bottom: [[0, .3], [.9, .3], [1.5, 0], [13.9, 0], [14.6, .75], [18, .75], [18.5, 0]],
  dish: [[2.6, 0], [4.4, .32], [6.9, .32], [7.4, .12]]
};

// Where the hand pictures sit, measured in dish widths: size of the picture, and where the dish centre is inside it (0 to 1).
const HAND = { w: 2.545, x: .5, y: .264 };

// When each block of text on the film is on screen.
const TEXT = {
  'hero-tag': [[-9, .26]], 'hero-text': [[-9, .38]], 'hero-panel': [[-9, .32]], 'hero-play': [[-9, .44]], 'hero-hint': [[-9, .3]],
  's2-title': [[1.55, 3.4]], 's2-text': [[1.7, 3.45]], 's2-note': [[2, 3.9]],
  's3-title': [[4.05, 6.75]], 's3-model': [[4.6, 6.7]], 's3-text': [[4.9, 6.7]], 's3-five': [[5.1, 6.7]], 's3-note': [[4.3, 6.85]], 'five': [[4.95, 6.8]],
  'f1': [[14.65, 16.25]], 'f2': [[16.25, 18.1]], 'f3': [[18.1, 19.9]],
  's8': [[23.65, 24.98]], 's9': [[27, 28.65]], 's10-top': [[30.3, 99]], 's10-label': [[30.1, 99]], 's10-text': [[30.5, 99]],
  'hint': [[7.1, 13.9], [20.9, 23.5], [26, 28.5], [30.6, 31.7]]
};

// Line drawings: [name in SKETCHES, centre x, centre y, width, from, to]. Same units as above.
const SKETCH = {
  film: {
    l: [['round', 1215, 330, 300, 0, .5], ['section', 700, 600, 280, .1, .6], ['vitruvian', 640, 350, 130, .2, .6], ['turn', 420, 330, 400, .4, .9], ['kiln', 1010, 620, 210, .5, 1]],
    p: [['round', 310, 330, 190, 0, .5], ['section', 70, 540, 170, .1, .6], ['turn', 90, 250, 240, .4, .9], ['kiln', 320, 560, 130, .5, 1]]
  },
  finale: {
    l: [['turn', 270, 440, 420, 0, .6], ['vitruvian', 340, 180, 130, .15, .7], ['round', 720, 190, 420, .2, .8], ['kiln', 1020, 250, 200, .3, .9], ['section', 1190, 450, 390, .35, 1]],
    p: [['turn', 60, 380, 240, 0, .6], ['round', 200, 120, 260, .2, .8], ['kiln', 320, 190, 130, .3, .9], ['section', 330, 400, 200, .35, 1]]
  }
};

const MODEL_COLOUR = ['#FF4A1C', '#58B368', '#FFEDD7'];
