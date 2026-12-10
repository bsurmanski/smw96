/**
 * Super Mario World (SNES) SRAM & Savestate 96-Exit Analyzer.
 * Pure ES module with zero external dependencies.
 *
 * SRAM Layout ($70:0000):
 *  - Slot A: 0x000..0x08E (143 bytes), backup copy at 0x1AD..0x23B
 *  - Slot B: 0x08F..0x11D (143 bytes), backup copy at 0x23C..0x2CA
 *  - Slot C: 0x11E..0x1AC (143 bytes), backup copy at 0x2CB..0x359
 *
 * Inside each 143-byte slot:
 *  - 0x00..0x5F (96 bytes): Overworld level flags (b m _ _ u d l r)
 *  - 0x60..0x6E (15 bytes): Overworld event flags (1 bit per event, MSB-first)
 *  - 0x85..0x88 (4 bytes):  Switch palace flags (Green, Yellow, Blue, Red)
 *  - 0x8C       (1 byte):   Recorded exit counter (0..96)
 *  - 0x8D..0x8E (2 bytes):  16-bit checksum complement: (0x5A5A - sum(bytes[0..0x8C])) & 0xFFFF
 */

export const SLOT_SIZE = 0x8f; // 143 bytes
export const PRIMARY_SLOTS = [
  { id: 'A', label: 'Mario A', offset: 0x000, backupOffset: 0x1ad },
  { id: 'B', label: 'Mario B', offset: 0x08f, backupOffset: 0x23c },
  { id: 'C', label: 'Mario C', offset: 0x11e, backupOffset: 0x2cb },
];

/**
 * Reference 96★ save bytes (from a 100% Super Mario World USA save).
 */
export const GOOD_SAVE_HEX =
  '008383048F87898A818E8D8383C38787' +
  '868C048D84CE08008A008E85898A0183' +
  '85858A8F8E898C8503898A85018E8C85' +
  '0506048D8E8C00898B8B83838DCC8788' +
  '8C878B8D8F838C870183838383018383' +
  '838303058A04890686858B090A000000' +
  '7FFFFFFFFFFFFDFFC3FF6DB6F7F80000' +
  '00020002005800A8005800A80005000A' +
  '0005000A000101010100000060B224';

export const GOOD_SAVE = hexToBytes(GOOD_SAVE_HEX);

export function hexToBytes(hex) {
  const clean = hex.replace(/[^0-9a-fA-F]/g, '');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export const WORLDS = [
  { id: 'yoshis-island', name: "Yoshi's Island", short: 'W1' },
  { id: 'donut-plains', name: 'Donut Plains', short: 'W2' },
  { id: 'vanilla-dome', name: 'Vanilla Dome', short: 'W3' },
  { id: 'twin-bridges', name: 'Twin Bridges', short: 'W4' },
  { id: 'forest-of-illusion', name: 'Forest of Illusion', short: 'W5' },
  { id: 'chocolate-island', name: 'Chocolate Island', short: 'W6' },
  { id: 'valley-of-bowser', name: 'Valley of Bowser', short: 'W7' },
  { id: 'star-world', name: 'Star World', short: '★' },
  { id: 'special-zone', name: 'Special Zone', short: 'SP' },
];

/**
 * Complete table of all 96 Super Mario World exits that count toward ★96.
 * eventId maps to SRAM byte (0x60 + (eventId >> 3)), bit (7 - (eventId & 7)).
 */
export const EXITS = [
  // World 1: Yoshi's Island (6 exits)
  { eventId: 0x01, world: 'yoshis-island', level: "Yoshi's Island 1", exit: 'normal', hasSecret: false },
  { eventId: 0x02, world: 'yoshis-island', level: 'Yellow Switch Palace', exit: 'normal', hasSecret: false, switchColor: 'yellow' },
  { eventId: 0x03, world: 'yoshis-island', level: "Yoshi's Island 2", exit: 'normal', hasSecret: false },
  { eventId: 0x04, world: 'yoshis-island', level: "Yoshi's Island 3", exit: 'normal', hasSecret: false },
  { eventId: 0x05, world: 'yoshis-island', level: "Yoshi's Island 4", exit: 'normal', hasSecret: false },
  { eventId: 0x06, world: 'yoshis-island', level: "#1 Iggy's Castle", exit: 'normal', hasSecret: false },

  // World 2: Donut Plains (15 exits)
  { eventId: 0x07, world: 'donut-plains', level: 'Donut Plains 1', exit: 'normal', hasSecret: true },
  { eventId: 0x08, world: 'donut-plains', level: 'Donut Plains 1', exit: 'secret', hasSecret: true, tip: 'Fly up to the high ledge near the end with Cape (or climb the Yellow ! blocks) to reach the keyhole.' },
  { eventId: 0x09, world: 'donut-plains', level: 'Donut Plains 2', exit: 'normal', hasSecret: true },
  { eventId: 0x0a, world: 'donut-plains', level: 'Donut Plains 2', exit: 'secret', hasSecret: true, tip: 'Enter the green pipe on the ceiling during the autoscroll and hit the Shell into the blocks to reveal a vine to the keyhole.' },
  { eventId: 0x28, world: 'donut-plains', level: 'Green Switch Palace', exit: 'normal', hasSecret: false, switchColor: 'green' },
  { eventId: 0x0b, world: 'donut-plains', level: 'Donut Ghost House', exit: 'normal', hasSecret: true },
  { eventId: 0x0c, world: 'donut-plains', level: 'Donut Ghost House', exit: 'secret', hasSecret: true, tip: 'Fly up at the start (or ride the vine from the P-Switch room) onto the rafters above the ceiling to reach the upper exit door to Top Secret Area.' },
  { eventId: 0x0d, world: 'donut-plains', level: 'Donut Plains 3', exit: 'normal', hasSecret: false },
  { eventId: 0x0e, world: 'donut-plains', level: 'Donut Plains 4', exit: 'normal', hasSecret: false },
  { eventId: 0x0f, world: 'donut-plains', level: "#2 Morton's Castle", exit: 'normal', hasSecret: false },
  { eventId: 0x10, world: 'donut-plains', level: 'Donut Secret 1', exit: 'normal', hasSecret: true },
  { eventId: 0x11, world: 'donut-plains', level: 'Donut Secret 1', exit: 'secret', hasSecret: true, tip: 'Carry the P-Switch to the right end of the underwater cave and swim up through the coin wall to grab the key.' },
  { eventId: 0x12, world: 'donut-plains', level: 'Donut Secret House', exit: 'normal', hasSecret: true },
  { eventId: 0x13, world: 'donut-plains', level: 'Donut Secret House', exit: 'secret', hasSecret: true, tip: 'Bring the P-Switch back to the first room and enter the blue door in the upper-right to fight the Big Boo for the Star Road exit.' },
  { eventId: 0x14, world: 'donut-plains', level: 'Donut Secret 2', exit: 'normal', hasSecret: false },

  // World 3: Vanilla Dome (14 exits)
  { eventId: 0x15, world: 'vanilla-dome', level: 'Vanilla Dome 1', exit: 'normal', hasSecret: true },
  { eventId: 0x16, world: 'vanilla-dome', level: 'Vanilla Dome 1', exit: 'secret', hasSecret: true, tip: 'Climb the Red ! block staircase near the start (requires Red Switch Palace) to reach the keyhole.' },
  { eventId: 0x17, world: 'vanilla-dome', level: 'Vanilla Dome 2', exit: 'normal', hasSecret: true },
  { eventId: 0x18, world: 'vanilla-dome', level: 'Vanilla Dome 2', exit: 'secret', hasSecret: true, tip: 'Instead of dropping down after the P-Switch, climb up and head left across the gray blocks above the water to find the key and keyhole.' },
  { eventId: 0x29, world: 'vanilla-dome', level: 'Red Switch Palace', exit: 'normal', hasSecret: false, switchColor: 'red' },
  { eventId: 0x19, world: 'vanilla-dome', level: 'Vanilla Ghost House', exit: 'normal', hasSecret: false },
  { eventId: 0x1a, world: 'vanilla-dome', level: 'Vanilla Dome 3', exit: 'normal', hasSecret: false },
  { eventId: 0x1b, world: 'vanilla-dome', level: 'Vanilla Dome 4', exit: 'normal', hasSecret: false },
  { eventId: 0x1c, world: 'vanilla-dome', level: "#3 Lemmy's Castle", exit: 'normal', hasSecret: false },
  { eventId: 0x1d, world: 'vanilla-dome', level: 'Vanilla Secret 1', exit: 'normal', hasSecret: true },
  { eventId: 0x1e, world: 'vanilla-dome', level: 'Vanilla Secret 1', exit: 'secret', hasSecret: true, tip: 'Fly up or climb the Blue ! blocks near the upper-right pipe to reach the secret pipe to Star Road.' },
  { eventId: 0x1f, world: 'vanilla-dome', level: 'Vanilla Secret 2', exit: 'normal', hasSecret: false },
  { eventId: 0x20, world: 'vanilla-dome', level: 'Vanilla Secret 3', exit: 'normal', hasSecret: false },
  { eventId: 0x21, world: 'vanilla-dome', level: 'Vanilla Fortress', exit: 'normal', hasSecret: false },

  // World 4: Twin Bridges (7 exits)
  { eventId: 0x22, world: 'twin-bridges', level: 'Butter Bridge 1', exit: 'normal', hasSecret: false },
  { eventId: 0x23, world: 'twin-bridges', level: 'Butter Bridge 2', exit: 'normal', hasSecret: false },
  { eventId: 0x25, world: 'twin-bridges', level: 'Cheese Bridge Area', exit: 'normal', hasSecret: true },
  { eventId: 0x26, world: 'twin-bridges', level: 'Cheese Bridge Area', exit: 'secret', hasSecret: true, tip: 'Classic 95/96 miss! Fly underneath the normal goal gate with a Cape (or dismount Yoshi mid-air) to reach a second goal gate beyond it.' },
  { eventId: 0x27, world: 'twin-bridges', level: 'Cookie Mountain', exit: 'normal', hasSecret: false },
  { eventId: 0x60, world: 'twin-bridges', level: 'Soda Lake', exit: 'normal', hasSecret: false, tip: 'Unlocked via the Cheese Bridge Area secret exit.' },
  { eventId: 0x24, world: 'twin-bridges', level: "#4 Ludwig's Castle", exit: 'normal', hasSecret: false },

  // World 5: Forest of Illusion (14 exits)
  { eventId: 0x2a, world: 'forest-of-illusion', level: 'Forest of Illusion 1', exit: 'normal', hasSecret: true },
  { eventId: 0x2b, world: 'forest-of-illusion', level: 'Forest of Illusion 1', exit: 'secret', hasSecret: true, tip: 'Jump into the balloon/P-Balloon right before the normal goal to float up to the hidden keyhole.' },
  { eventId: 0x2c, world: 'forest-of-illusion', level: 'Forest of Illusion 2', exit: 'normal', hasSecret: true },
  { eventId: 0x2d, world: 'forest-of-illusion', level: 'Forest of Illusion 2', exit: 'secret', hasSecret: true, tip: 'Swim through the false yellow wall near the bottom-left before the pipe to reach the key to Blue Switch Palace.' },
  { eventId: 0x37, world: 'forest-of-illusion', level: 'Blue Switch Palace', exit: 'normal', hasSecret: false, switchColor: 'blue' },
  { eventId: 0x2e, world: 'forest-of-illusion', level: 'Forest of Illusion 3', exit: 'normal', hasSecret: true },
  { eventId: 0x2f, world: 'forest-of-illusion', level: 'Forest of Illusion 3', exit: 'secret', hasSecret: true, tip: 'Enter the green pipe near the end (just before the giant goal pipe) and spin-jump through the yellow blocks to find the keyhole.' },
  { eventId: 0x30, world: 'forest-of-illusion', level: 'Forest Ghost House', exit: 'normal', hasSecret: true },
  { eventId: 0x31, world: 'forest-of-illusion', level: 'Forest Ghost House', exit: 'secret', hasSecret: true, tip: 'Notorious 95/96 miss! Both exits look identical on the map once paths are open — take the upper-right P-Switch door to get the other exit.' },
  { eventId: 0x32, world: 'forest-of-illusion', level: 'Forest of Illusion 4', exit: 'normal', hasSecret: true },
  { eventId: 0x33, world: 'forest-of-illusion', level: 'Forest of Illusion 4', exit: 'secret', hasSecret: true, tip: 'Enter the Lakitu sky pipe partway through the level to find the key and keyhole to Forest Secret Area.' },
  { eventId: 0x34, world: 'forest-of-illusion', level: 'Forest Secret Area', exit: 'normal', hasSecret: false },
  { eventId: 0x35, world: 'forest-of-illusion', level: 'Forest Fortress', exit: 'normal', hasSecret: false },
  { eventId: 0x61, world: 'forest-of-illusion', level: "#5 Roy's Castle", exit: 'normal', hasSecret: false },

  // World 6: Chocolate Island (11 exits)
  { eventId: 0x62, world: 'chocolate-island', level: 'Chocolate Island 1', exit: 'normal', hasSecret: false },
  { eventId: 0x63, world: 'chocolate-island', level: 'Choco-Ghost House', exit: 'normal', hasSecret: false },
  { eventId: 0x46, world: 'chocolate-island', level: 'Chocolate Island 2', exit: 'normal', hasSecret: true, tip: 'Room sequence changes based on coins/time/Dragon Coins — reach the standard goal tape for the normal exit.' },
  { eventId: 0x47, world: 'chocolate-island', level: 'Chocolate Island 2', exit: 'secret', hasSecret: true, tip: 'Finish the first two sections quickly with >= 250 seconds remaining to enter the Rex room with the secret keyhole.' },
  { eventId: 0x48, world: 'chocolate-island', level: 'Chocolate Island 3', exit: 'normal', hasSecret: true, tip: 'The first goal gate loops back around the island — you still need it for 96!' },
  { eventId: 0x49, world: 'chocolate-island', level: 'Chocolate Island 3', exit: 'secret', hasSecret: true, tip: 'Fly underneath the first goal gate with a Cape to reach the second goal gate further right.' },
  { eventId: 0x4a, world: 'chocolate-island', level: 'Chocolate Fortress', exit: 'normal', hasSecret: false },
  { eventId: 0x4b, world: 'chocolate-island', level: 'Chocolate Island 4', exit: 'normal', hasSecret: false },
  { eventId: 0x4c, world: 'chocolate-island', level: 'Chocolate Island 5', exit: 'normal', hasSecret: false },
  { eventId: 0x4d, world: 'chocolate-island', level: "#6 Wendy's Castle", exit: 'normal', hasSecret: false },
  { eventId: 0x4f, world: 'chocolate-island', level: 'Chocolate Secret', exit: 'normal', hasSecret: false, tip: 'Unlocked via the Chocolate Island 2 secret exit.' },

  // World 7: Valley of Bowser (11 exits)
  { eventId: 0x4e, world: 'valley-of-bowser', level: 'Sunken Ghost Ship', exit: 'normal', hasSecret: false },
  { eventId: 0x38, world: 'valley-of-bowser', level: 'Valley of Bowser 1', exit: 'normal', hasSecret: false },
  { eventId: 0x39, world: 'valley-of-bowser', level: 'Valley of Bowser 2', exit: 'normal', hasSecret: true },
  { eventId: 0x3a, world: 'valley-of-bowser', level: 'Valley of Bowser 2', exit: 'secret', hasSecret: true, tip: 'In the third section, ride the rising yellow sand column up to the ceiling and run left above the roof to reach the keyhole.' },
  { eventId: 0x3b, world: 'valley-of-bowser', level: 'Valley Ghost House', exit: 'normal', hasSecret: true },
  { eventId: 0x3c, world: 'valley-of-bowser', level: 'Valley Ghost House', exit: 'secret', hasSecret: true, tip: 'Notorious 95/96 miss! Steer the directional coin snake up to the high doorway in the corner to reach the hidden keyhole.' },
  { eventId: 0x3d, world: 'valley-of-bowser', level: 'Valley of Bowser 3', exit: 'normal', hasSecret: false },
  { eventId: 0x3e, world: 'valley-of-bowser', level: 'Valley of Bowser 4', exit: 'normal', hasSecret: true },
  { eventId: 0x3f, world: 'valley-of-bowser', level: 'Valley of Bowser 4', exit: 'secret', hasSecret: true, tip: 'Bring Yoshi to the end and eat the key through the wall below the goal gate to unlock the Star Road keyhole.' },
  { eventId: 0x41, world: 'valley-of-bowser', level: 'Valley Fortress', exit: 'normal', hasSecret: false },
  { eventId: 0x40, world: 'valley-of-bowser', level: "#7 Larry's Castle", exit: 'normal', hasSecret: false },

  // Star World (10 exits — BOTH normal and secret exits count!)
  { eventId: 0x51, world: 'star-world', level: 'Star World 1', exit: 'normal', hasSecret: true, tip: 'Common 95/96 miss! Players often only take the keyhole — beat the normal goal gate too.' },
  { eventId: 0x52, world: 'star-world', level: 'Star World 1', exit: 'secret', hasSecret: true, tip: 'Spin-jump down through the yellow turn blocks on the right side to drop straight to the key and keyhole.' },
  { eventId: 0x54, world: 'star-world', level: 'Star World 2', exit: 'normal', hasSecret: true, tip: 'Common 95/96 miss! Swim past the keyhole to the normal pipe & goal gate.' },
  { eventId: 0x55, world: 'star-world', level: 'Star World 2', exit: 'secret', hasSecret: true, tip: 'Swim underneath the final pipe to reach the hidden key and keyhole.' },
  { eventId: 0x57, world: 'star-world', level: 'Star World 3', exit: 'normal', hasSecret: true, tip: 'Common 95/96 miss! Take the regular goal gate in addition to the keyhole.' },
  { eventId: 0x58, world: 'star-world', level: 'Star World 3', exit: 'secret', hasSecret: true, tip: 'Steal Lakitu\'s cloud and fly up to the top-right ledge where the key and keyhole sit.' },
  { eventId: 0x5a, world: 'star-world', level: 'Star World 4', exit: 'normal', hasSecret: true, tip: 'Common 95/96 miss! Beat the normal goal gate in addition to the keyhole.' },
  { eventId: 0x5b, world: 'star-world', level: 'Star World 4', exit: 'secret', hasSecret: true, tip: 'Requires Red & Green Switch Palaces (or Cape/Blue Yoshi) to cross the ! blocks at the end to the keyhole.' },
  { eventId: 0x5d, world: 'star-world', level: 'Star World 5', exit: 'normal', hasSecret: true, tip: 'Common 95/96 miss! Beat the normal goal gate in addition to the keyhole to Special Zone.' },
  { eventId: 0x5e, world: 'star-world', level: 'Star World 5', exit: 'secret', hasSecret: true, tip: 'Hit the P-Switch and run across the red/yellow/blue/green ! blocks up to the ceiling vine leading to the keyhole.' },

  // Special Zone (8 exits)
  { eventId: 0x65, world: 'special-zone', level: 'Gnarly', exit: 'normal', hasSecret: false },
  { eventId: 0x66, world: 'special-zone', level: 'Tubular', exit: 'normal', hasSecret: false },
  { eventId: 0x67, world: 'special-zone', level: 'Way Cool', exit: 'normal', hasSecret: false },
  { eventId: 0x68, world: 'special-zone', level: 'Awesome', exit: 'normal', hasSecret: false },
  { eventId: 0x69, world: 'special-zone', level: 'Groovy', exit: 'normal', hasSecret: false },
  { eventId: 0x6a, world: 'special-zone', level: 'Mondo', exit: 'normal', hasSecret: false },
  { eventId: 0x6b, world: 'special-zone', level: 'Outrageous', exit: 'normal', hasSecret: false },
  { eventId: 0x6c, world: 'special-zone', level: 'Funky', exit: 'normal', hasSecret: false },
];

/**
 * Overworld level tile names (index 0x00..0x5F in SRAM save slot).
 */
export const OVERWORLD_LEVEL_NAMES = [
  'Bonus Room', 'Vanilla Secret 2', 'Vanilla Secret 3', 'Top Secret Area',
  'Donut Ghost House', 'Donut Plains 3', 'Donut Plains 4', "#2 Morton's Castle",
  'Green Switch Palace', 'Donut Plains 2', 'Donut Secret 1', 'Vanilla Fortress',
  'Butter Bridge 1', 'Butter Bridge 2', "#4 Ludwig's Castle", 'Cheese Bridge Area',
  'Cookie Mountain', 'Soda Lake', 'Star Road Warp (Donut)', 'Donut Secret House',
  'Yellow Switch Palace', 'Donut Plains 1', 'Star Road Warp (Vanilla)', 'Tile 0x17',
  'Sunken Ghost Ship', 'Tile 0x19', "#6 Wendy's Castle", 'Chocolate Fortress',
  'Chocolate Island 5', 'Chocolate Island 4', 'Star Road Warp (Forest)', 'Forest Fortress',
  "#5 Roy's Castle", 'Choco-Ghost House', 'Chocolate Island 1', 'Chocolate Island 3',
  'Chocolate Island 2', "#1 Iggy's Castle", "Yoshi's Island 4", "Yoshi's Island 3",
  "Yoshi's House", "Yoshi's Island 1", "Yoshi's Island 2", 'Vanilla Ghost House',
  'Star Road Warp (Valley)', 'Vanilla Secret 1', 'Vanilla Dome 3', 'Donut Secret 2',
  'Star Road Warp (Yoshi)', "Bowser's Castle (Front Door)", "Bowser's Castle (Back Door)", 'Valley of Bowser 4',
  "#7 Larry's Castle", 'Valley Fortress', 'Tile 0x36', 'Valley of Bowser 3',
  'Valley Ghost House', 'Valley of Bowser 2', 'Valley of Bowser 1', 'Chocolate Secret',
  'Vanilla Dome 2', 'Vanilla Dome 4', 'Vanilla Dome 1', 'Red Switch Palace',
  "#3 Lemmy's Castle", 'Forest Ghost House', 'Forest of Illusion 1', 'Forest of Illusion 4',
  'Forest of Illusion 2', 'Blue Switch Palace', 'Forest Secret Area', 'Forest of Illusion 3',
  'Star Road Warp (Special Zone)', 'Funky', 'Outrageous', 'Mondo',
  'Groovy', 'Star Road Warp (SW 5)', 'Gnarly', 'Tubular',
  'Way Cool', 'Awesome', 'Star Road Warp (SW 1)', 'Star Road Warp (SW 2)',
  'Star World 2', 'Star Road Warp (SW 3)', 'Star World 3', 'Star Road Warp (SW 4)',
  'Star World 1', 'Star World 4', 'Star World 5', 'Star Road Warp (Exit A)',
  'Star Road Warp (Exit B)', 'Unused 0x5D', 'Unused 0x5E', 'Unused 0x5F',
];

/**
 * Compute SMW SRAM 16-bit checksum complement for a 143-byte slot slice.
 * Real SNES routine ($009BC9): checksum = (0x5A5A - sum(slot[0..0x8C])) & 0xFFFF.
 */
export function computeSlotChecksum(slotBytes) {
  let sum = 0;
  for (let i = 0; i < 0x8d; i++) {
    sum = (sum + slotBytes[i]) & 0xffff;
  }
  return (0x5a5a - sum) & 0xffff;
}

/**
 * Check whether a 143-byte slot has a valid SMW checksum and non-empty data.
 */
export function validateSlotChecksum(slotBytes) {
  if (!slotBytes || slotBytes.length < SLOT_SIZE) {
    return { valid: false, empty: true, expected: 0, stored: 0 };
  }
  let allZero = true;
  let allFF = true;
  for (let i = 0; i < SLOT_SIZE; i++) {
    if (slotBytes[i] !== 0x00) allZero = false;
    if (slotBytes[i] !== 0xff) allFF = false;
  }
  if (allZero || allFF) {
    return { valid: false, empty: true, expected: 0x5a5a, stored: allFF ? 0xffff : 0 };
  }
  const stored = slotBytes[0x8d] | (slotBytes[0x8e] << 8);
  const expected = computeSlotChecksum(slotBytes);
  return { valid: stored === expected, empty: false, expected, stored };
}

/**
 * Test whether a given eventId is cleared in a 143-byte slot slice.
 */
export function isEventCleared(slotBytes, eventId) {
  const byteIndex = 0x60 + (eventId >> 3);
  const bitMask = 1 << (7 - (eventId & 7));
  return (slotBytes[byteIndex] & bitMask) !== 0;
}

/**
 * Set or clear an eventId bit in a mutable slot buffer (useful for sample generation and tests).
 */
export function setEventBit(slotBytes, eventId, cleared) {
  const byteIndex = 0x60 + (eventId >> 3);
  const bitMask = 1 << (7 - (eventId & 7));
  if (cleared) {
    slotBytes[byteIndex] |= bitMask;
  } else {
    slotBytes[byteIndex] &= (~bitMask) & 0xff;
  }
}

/**
 * Analyze a single 143-byte SMW save slot slice.
 * @param {Uint8Array} slotBytes - At least 143 bytes (or 141 bytes for RAM dumps without checksum)
 * @param {{ id?: string, label?: string, offset?: number, source?: string }} [meta]
 */
export function analyzeSlot(slotBytes, meta = {}) {
  const hasChecksumBytes = slotBytes.length >= SLOT_SIZE;
  const checksum = hasChecksumBytes
    ? validateSlotChecksum(slotBytes)
    : { valid: false, empty: false, expected: 0, stored: 0 };

  const recordedCount = slotBytes[0x8c] ?? 0;

  // Evaluate all 96 exits
  const exits = EXITS.map((ex) => ({
    ...ex,
    cleared: isEventCleared(slotBytes, ex.eventId),
  }));

  const clearedExits = exits.filter((e) => e.cleared);
  const missingExits = exits.filter((e) => !e.cleared);
  const foundCount = clearedExits.length;

  // Check if slot looks truly unused (all event bits 0 and Yoshi's House/YI1/YI2 untouched)
  const isEmpty = checksum.empty || (
    foundCount === 0 &&
    recordedCount === 0 &&
    slotBytes[0x28] === 0 &&
    slotBytes[0x29] === 0 &&
    slotBytes[0x2a] === 0
  );

  // Switch palace activation flags ($7E:1F27..1F2A -> slot 0x85..0x88: Green, Yellow, Blue, Red)
  const switches = {
    yellow: Boolean(slotBytes[0x86] || isEventCleared(slotBytes, 0x02)),
    green: Boolean(slotBytes[0x85] || isEventCleared(slotBytes, 0x28)),
    red: Boolean(slotBytes[0x88] || isEventCleared(slotBytes, 0x29)),
    blue: Boolean(slotBytes[0x87] || isEventCleared(slotBytes, 0x37)),
  };

  // Group progress by World
  const worlds = WORLDS.map((w) => {
    const wExits = exits.filter((e) => e.world === w.id);
    const wCleared = wExits.filter((e) => e.cleared).length;
    return {
      ...w,
      total: wExits.length,
      cleared: wCleared,
      missing: wExits.length - wCleared,
      exits: wExits,
    };
  });

  // Overworld level flag comparison against GOOD_SAVE (missing paths / unbeaten tiles)
  const missingPaths = [];
  for (let i = 0; i < 96; i++) {
    const g = GOOD_SAVE[i];
    const b = slotBytes[i];
    // Compare beaten (0x80) and UDLR (0x0F); ignore midway bit (0x40)
    const gMask = g & 0x8f;
    const bMask = b & 0x8f;
    if (gMask !== bMask) {
      const reasons = [];
      if ((g & 0x80) && !(b & 0x80)) reasons.push('unbeaten');
      const dirs = [];
      if ((g & 0x08) && !(b & 0x08)) dirs.push('up');
      if ((g & 0x04) && !(b & 0x04)) dirs.push('down');
      if ((g & 0x02) && !(b & 0x02)) dirs.push('left');
      if ((g & 0x01) && !(b & 0x01)) dirs.push('right');
      if (dirs.length) reasons.push(`locked path: ${dirs.join(', ')}`);
      if (reasons.length) {
        missingPaths.push({
          tileIndex: i,
          name: OVERWORLD_LEVEL_NAMES[i] || `Tile 0x${i.toString(16).toUpperCase()}`,
          reasons,
          expectedByte: g,
          actualByte: b,
        });
      }
    }
  }

  return {
    id: meta.id || 'A',
    label: meta.label || 'Save Slot',
    offset: meta.offset ?? 0,
    source: meta.source || 'primary',
    isEmpty,
    checksum,
    foundCount,
    recordedCount,
    countMismatch: !isEmpty && recordedCount !== foundCount,
    remainingCount: 96 - foundCount,
    isComplete: foundCount === 96,
    switches,
    exits,
    clearedExits,
    missingExits,
    worlds,
    missingPaths,
  };
}

/**
 * Scan an arbitrary binary buffer (e.g., uncompressed savestate or WRAM dump)
 * for candidate SMW save structures.
 */
export function scanForSaveOffsets(bytes) {
  const candidates = [];
  if (!bytes || bytes.length < 0x8d) return candidates;

  // 1. Check exact 0x5A5A SRAM checksum matches first (very low false-positive rate!)
  const maxChecksumOff = bytes.length - SLOT_SIZE;
  for (let off = 0; off <= maxChecksumOff; off++) {
    const recCount = bytes[off + 0x8c];
    if (recCount > 96) continue;
    // Fast pre-check: unused bytes 0x89..0x8B are always 0 in SMW SRAM
    if (bytes[off + 0x89] !== 0 || bytes[off + 0x8a] !== 0 || bytes[off + 0x8b] !== 0) continue;
    // Fast pre-check: unused event byte 0x6E is 0
    if (bytes[off + 0x6e] !== 0) continue;

    const slice = bytes.subarray(off, off + SLOT_SIZE);
    const chk = validateSlotChecksum(slice);
    if (chk.valid && !chk.empty) {
      const analysis = analyzeSlot(slice, { id: `0x${off.toString(16).toUpperCase()}`, label: `Detected @ 0x${off.toString(16).toUpperCase()}`, offset: off, source: 'scanned-checksum' });
      if (analysis.foundCount > 0 && analysis.foundCount === analysis.recordedCount) {
        candidates.push({ offset: off, confidence: 'checksum', analysis });
        off += SLOT_SIZE - 1;
      }
    }
  }

  if (candidates.length > 0) return candidates;

  // 2. Fallback: scan for live WRAM mirror ($7E:1EA2..$7E:1F2E, 141 bytes without checksum)
  // Characteristic markers: bytes 0x89..0x8B == 0, 0x8C in 1..96, popcount(0x60..0x6D) == byte[0x8C],
  // and switch flags 0x85..0x88 each in {0, 1}.
  const maxRamOff = bytes.length - 0x8d;
  for (let off = 0; off <= maxRamOff; off++) {
    const recCount = bytes[off + 0x8c];
    if (recCount < 1 || recCount > 96) continue;
    if (bytes[off + 0x89] !== 0 || bytes[off + 0x8a] !== 0 || bytes[off + 0x8b] !== 0) continue;
    if (bytes[off + 0x6e] !== 0) continue;
    if (
      bytes[off + 0x85] > 1 || bytes[off + 0x86] > 1 ||
      bytes[off + 0x87] > 1 || bytes[off + 0x88] > 1
    ) continue;

    // Verify popcount of known 96 exit bits equals recordedCount
    let bits = 0;
    for (let k = 0; k < EXITS.length; k++) {
      const ev = EXITS[k].eventId;
      if ((bytes[off + 0x60 + (ev >> 3)] & (1 << (7 - (ev & 7)))) !== 0) bits++;
    }
    if (bits !== recCount) continue;

    // Also verify Yoshi's Island 1 or 2 tile flags look plausible (nonzero when exits > 0)
    if (bytes[off + 0x28] === 0 && bytes[off + 0x29] === 0 && bytes[off + 0x2a] === 0) continue;

    const slice = bytes.subarray(off, Math.min(bytes.length, off + SLOT_SIZE));
    const analysis = analyzeSlot(slice, {
      id: `RAM`,
      label: `Savestate RAM @ 0x${off.toString(16).toUpperCase()}`,
      offset: off,
      source: 'scanned-wram',
    });
    candidates.push({ offset: off, confidence: 'wram', analysis });
    if (candidates.length >= 6) break;
    off += 0x8c;
  }

  return candidates;
}

/**
 * Parse a Super Mario World .srm file (or savestate with optional custom hex offset).
 * Automatically checks primary and backup SRAM copies for Mario A, B, and C.
 *
 * @param {Uint8Array} bytes
 * @param {{ customOffset?: number | null }} [options]
 */
export function parseSMWFile(bytes, options = {}) {
  const { customOffset = null } = options;

  if (customOffset !== null && customOffset !== undefined && Number.isFinite(customOffset)) {
    const off = Math.max(0, Math.floor(customOffset));
    if (off + 0x8d > bytes.length) {
      throw new Error(`Offset 0x${off.toString(16).toUpperCase()} exceeds file length (${bytes.length} bytes).`);
    }
    const slice = bytes.subarray(off, Math.min(bytes.length, off + SLOT_SIZE));
    return {
      mode: 'custom-offset',
      fileSize: bytes.length,
      slots: [
        analyzeSlot(slice, {
          id: 'Custom',
          label: `Offset 0x${off.toString(16).toUpperCase()}`,
          offset: off,
          source: 'custom',
        }),
      ],
    };
  }

  // Standard SNES SRAM files are 2048 bytes (2 KB) or 8192 bytes (8 KB), or raw single-slot dumps (>= 143 bytes)
  const looksLikeSram = bytes.length >= SLOT_SIZE && bytes.length <= 16384;

  if (looksLikeSram) {
    const slots = [];
    for (const def of PRIMARY_SLOTS) {
      if (def.offset + SLOT_SIZE > bytes.length) break;
      const primaryBytes = bytes.subarray(def.offset, def.offset + SLOT_SIZE);
      const primaryChk = validateSlotChecksum(primaryBytes);

      if (primaryChk.valid || def.backupOffset + SLOT_SIZE > bytes.length) {
        slots.push(analyzeSlot(primaryBytes, { id: def.id, label: def.label, offset: def.offset, source: 'primary' }));
      } else {
        const backupBytes = bytes.subarray(def.backupOffset, def.backupOffset + SLOT_SIZE);
        const backupChk = validateSlotChecksum(backupBytes);
        if (backupChk.valid) {
          slots.push(analyzeSlot(backupBytes, { id: def.id, label: def.label, offset: def.backupOffset, source: 'backup' }));
        } else {
          slots.push(analyzeSlot(primaryBytes, { id: def.id, label: def.label, offset: def.offset, source: 'primary' }));
        }
      }
    }

    const anyValidOrNonEmpty = slots.some((s) => s.checksum.valid || !s.isEmpty);
    if (anyValidOrNonEmpty || bytes.length === 2048 || bytes.length === 8192) {
      return {
        mode: 'sram',
        fileSize: bytes.length,
        slots,
      };
    }
  }

  // Larger file (likely savestate or emulator dump) — auto-scan!
  const scanned = scanForSaveOffsets(bytes);
  if (scanned.length > 0) {
    return {
      mode: 'savestate-auto',
      fileSize: bytes.length,
      slots: scanned.map((c) => c.analysis),
    };
  }

  // Last resort: parse from offset 0 so the user can adjust custom offset
  if (bytes.length >= 0x8d) {
    return {
      mode: 'unrecognized',
      fileSize: bytes.length,
      slots: [
        analyzeSlot(bytes.subarray(0, Math.min(bytes.length, SLOT_SIZE)), {
          id: 'A',
          label: 'Offset 0x00',
          offset: 0,
          source: 'fallback',
        }),
      ],
    };
  }

  throw new Error(`File is too small (${bytes.length} bytes) to contain a Super Mario World save.`);
}

/**
 * Build a valid 2048-byte SNES .srm buffer from 3 slot specs (for built-in demos and tests).
 * Each spec is either null (empty) or { missingEventIds: number[] }.
 */
export function buildSyntheticSram(slotSpecs = []) {
  const sram = new Uint8Array(2048);

  function writeSlot(slotDef, spec) {
    if (!spec) return;
    const buf = new Uint8Array(SLOT_SIZE);
    buf.set(GOOD_SAVE.subarray(0, SLOT_SIZE));

    const missingSet = new Set(spec.missingEventIds || []);
    for (const evId of missingSet) {
      setEventBit(buf, evId, false);
    }

    // Recompute exact exit counter
    let count = 0;
    for (const ex of EXITS) {
      if (isEventCleared(buf, ex.eventId)) count++;
    }
    buf[0x8c] = count;

    // Update switch flags to match switch palace events
    buf[0x85] = isEventCleared(buf, 0x28) ? 1 : 0; // Green
    buf[0x86] = isEventCleared(buf, 0x02) ? 1 : 0; // Yellow
    buf[0x87] = isEventCleared(buf, 0x37) ? 1 : 0; // Blue
    buf[0x88] = isEventCleared(buf, 0x29) ? 1 : 0; // Red

    // Write valid 0x5A5A checksum complement
    const chk = computeSlotChecksum(buf);
    buf[0x8d] = chk & 0xff;
    buf[0x8e] = (chk >> 8) & 0xff;

    // Write both primary and backup copies like the real SNES
    sram.set(buf, slotDef.offset);
    sram.set(buf, slotDef.backupOffset);
  }

  PRIMARY_SLOTS.forEach((def, idx) => writeSlot(def, slotSpecs[idx] || null));
  return sram;
}

/**
 * Create a realistic multi-slot demo .srm:
 *  - Mario A: 94/96 (missing Forest Ghost House secret + Cheese Bridge Area secret)
 *  - Mario B: 88/96 (missing all 8 Special Zone exits + Blue Switch) -> actually 87/96
 *  - Mario C: 96/96 (★96 complete!)
 */
export function createDemoSram() {
  return buildSyntheticSram([
    { missingEventIds: [0x31, 0x26] }, // 94/96: Forest Ghost House (secret), Cheese Bridge Area (secret)
    { missingEventIds: [0x65, 0x66, 0x67, 0x68, 0x69, 0x6a, 0x6b, 0x6c, 0x37, 0x51, 0x58] }, // 85/96
    { missingEventIds: [] }, // 96/96 ★
  ]);
}
