// The music: five original pieces, written as notes and played by audio.js. Numbers are MIDI notes, 0 is a rest.
// bar: eighths in a bar, tempo: quarters per minute, chords: one per bar, arp: which note of the chord falls on each eighth (-1: none),
// tune: the melody, one row per bar; rest: how many times in `of` rounds the melody is silent, to let the piece breathe
const O = 0;
export const TRACKS = {
  // Aurel Isle by day: broken harp chords, low strings and a sparse flute
  island: {
    name: 'The Wind Remembers', bar: 8, tempo: 76, arp: [0, 1, 2, 3, 4, 3, 2, 1], pluck: ['triangle', 0.075, 1.7, 2200], strings: 0.022, voice: ['sine', 0.052, 2.7], of: 3, rest: 1,
    chords: [[50, 57, 62, 66, 69], [47, 54, 59, 62, 66], [43, 50, 59, 62, 67], [45, 52, 57, 61, 64], [50, 57, 62, 66, 69], [42, 49, 57, 61, 66], [43, 50, 59, 62, 69], [45, 52, 59, 62, 64]],
    tune: [[78, O, O, 81, O, O, 83, O], [81, O, 78, O, 74, O, O, O], [76, O, O, 79, O, 78, 76, O], [73, O, O, O, 76, O, O, O], [78, O, O, 81, O, 86, 85, O], [81, O, O, 78, O, O, O, O], [83, O, 81, O, 79, O, 78, O], [76, O, O, O, O, O, O, O]],
  },
  // Weathervale and Saltmere: a waltz for whistle and lute in G
  town: {
    name: 'Eight Doors and a Mill', bar: 6, tempo: 126, arp: [0, -1, 2, 3, 2, 4], pluck: ['triangle', 0.085, 0.7, 2600], strings: 0.012, voice: ['triangle', 0.05, 1.3], of: 4, rest: 1, skip: true,
    chords: [[43, 50, 59, 62, 67], [42, 50, 57, 62, 66], [40, 52, 59, 64, 67], [48, 52, 60, 64, 67], [47, 50, 59, 62, 67], [45, 52, 60, 64, 69], [50, 54, 60, 62, 66], [43, 50, 59, 62, 67], [48, 52, 60, 64, 67], [47, 50, 59, 62, 67], [45, 52, 57, 60, 64], [47, 54, 57, 62, 66], [48, 52, 60, 64, 67], [43, 50, 59, 62, 67], [50, 54, 60, 62, 69], [43, 50, 59, 62, 67]],
    tune: [[74, O, 79, O, 78, 79], [81, O, 78, O, 74, O], [76, O, 79, O, 83, O], [81, 79, 76, O, O, O], [74, O, 79, O, 83, O], [84, O, 83, 81, 79, O], [78, O, 81, O, 78, O], [79, O, O, O, O, O], [84, O, 88, O, 86, 84], [83, O, 86, O, 83, O], [81, 83, 84, O, 81, O], [83, O, 78, O, O, O], [79, 81, 84, O, 83, 81], [83, O, 79, O, 74, O], [81, O, 78, O, 76, 78], [79, O, O, O, O, O]],
  },
  // After dark on the island: a music box over long strings
  night: {
    name: 'What the Fireflies Know', bar: 8, tempo: 54, arp: [0, -1, 2, -1, 4, -1, 3, -1], pluck: ['sine', 0.07, 2.6, 3200], strings: 0.026, voice: ['sine', 0.045, 1.9], box: true, of: 3, rest: 1,
    chords: [[40, 52, 59, 66, 67], [48, 55, 60, 64, 71], [43, 55, 59, 62, 69], [42, 50, 57, 62, 66], [45, 52, 60, 64, 71], [40, 52, 59, 64, 67], [48, 55, 60, 64, 69], [47, 54, 59, 64, 66]],
    tune: [[83, O, O, 79, O, 78, O, O], [76, O, O, O, 79, O, O, O], [81, O, O, 79, O, 74, O, O], [78, O, O, O, O, O, O, O], [84, O, 83, O, 79, O, 76, O], [78, O, 79, O, 71, O, O, O], [76, O, O, 72, O, 74, 76, O], [75, O, O, O, O, O, O, O]],
  },
  // Caldmere, where it snows in summer: open fifths and slow bells in B minor
  coast: {
    name: 'Snow in the Wrong Month', bar: 8, tempo: 62, arp: [0, 1, 2, -1, 3, 2, 1, -1], pluck: ['triangle', 0.06, 2.4, 1700], strings: 0.03, voice: ['sine', 0.055, 3.4], bells: true, of: 3, rest: 1,
    chords: [[47, 54, 59, 66, 71], [43, 50, 59, 66, 71], [50, 57, 62, 64, 69], [45, 52, 57, 64, 71], [40, 52, 59, 62, 67], [47, 54, 61, 62, 66], [43, 50, 57, 62, 66], [42, 54, 59, 61, 66]],
    tune: [[78, O, O, O, 74, O, 73, O], [71, O, O, O, O, O, 74, O], [76, O, O, 78, O, O, 81, O], [76, O, O, O, O, O, O, O], [79, O, O, 78, O, O, 76, O], [78, O, O, O, 73, O, 74, O], [69, O, O, 71, O, O, 74, O], [73, O, O, O, O, O, O, O]],
  },
  // Any fight: a galloping bass, drums and horns in D minor
  battle: {
    name: 'Stand in the Draught', bar: 8, tempo: 144, arp: [0, 2, 1, 2, 0, 2, 3, 2], pluck: ['sawtooth', 0.045, 0.28, 1500], strings: 0.02, voice: ['sawtooth', 0.042, 1.5], drums: true, of: 4, rest: 1,
    chords: [[38, 50, 57, 62, 65], [38, 50, 57, 62, 65], [46, 50, 58, 62, 65], [48, 52, 55, 60, 64], [43, 50, 58, 62, 67], [41, 53, 57, 60, 65], [40, 52, 55, 58, 67], [45, 49, 57, 61, 64]],
    tune: [[74, O, O, 77, O, O, 76, O], [74, O, 69, O, O, O, 72, O], [74, O, O, 77, O, O, 82, O], [79, O, 76, O, 72, O, O, O], [82, O, O, 81, O, 79, O, O], [81, O, 77, O, 72, O, O, O], [79, O, O, 77, O, 76, O, 74], [73, O, O, O, 76, O, 81, O]],
  },
};
// Which piece fits: a fight comes first, then a town, then the land, then the hour
export const pieceFor = ({ fight, town, isle, night }) => (fight ? 'battle' : town ? 'town' : !isle ? 'coast' : night ? 'night' : 'island');
