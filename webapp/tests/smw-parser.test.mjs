import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXITS,
  GOOD_SAVE,
  SLOT_SIZE,
  PRIMARY_SLOTS,
  isEventCleared,
  computeSlotChecksum,
  validateSlotChecksum,
  analyzeSlot,
  parseSMWFile,
  scanForSaveOffsets,
  buildSyntheticSram,
  createDemoSram,
} from '../src/smw-parser.js';

test('EXITS contains exactly 96 unique exits matching every set bit in GOOD_SAVE', () => {
  assert.equal(EXITS.length, 96);

  const ids = new Set(EXITS.map((e) => e.eventId));
  assert.equal(ids.size, 96, 'All 96 eventIds must be unique');

  // Verify 1-to-1 match with GOOD_SAVE event bits (0x60..0x6E)
  const goodBits = new Set();
  for (let i = 0x60; i < 0x60 + 15; i++) {
    for (let j = 7; j >= 0; j--) {
      if ((GOOD_SAVE[i] & (1 << j)) !== 0) {
        goodBits.add((i - 0x60) * 8 + (7 - j));
      }
    }
  }
  assert.equal(goodBits.size, 96);
  for (const id of ids) {
    assert.ok(goodBits.has(id), `EXITS eventId 0x${id.toString(16)} is not set in GOOD_SAVE`);
  }
  for (const id of goodBits) {
    assert.ok(ids.has(id), `GOOD_SAVE bit 0x${id.toString(16)} is missing from EXITS`);
  }
});

test('createDemoSram produces valid checksummed 3-slot SRAM with exact missing exits', () => {
  const sram = createDemoSram();
  assert.equal(sram.length, 2048);

  const parsed = parseSMWFile(sram);
  assert.equal(parsed.mode, 'sram');
  assert.equal(parsed.slots.length, 3);

  const [slotA, slotB, slotC] = parsed.slots;

  // Slot A: 94/96 missing Forest Ghost House (secret) + Cheese Bridge Area (secret)
  assert.equal(slotA.checksum.valid, true);
  assert.equal(slotA.foundCount, 94);
  assert.equal(slotA.remainingCount, 2);
  assert.equal(slotA.isComplete, false);
  const missingNamesA = slotA.missingExits.map((e) => `${e.level} (${e.exit})`).sort();
  assert.deepEqual(missingNamesA, [
    'Cheese Bridge Area (secret)',
    'Forest Ghost House (secret)',
  ]);

  // Slot B: 85/96 missing Blue Switch + Special Zone + 2 Star World exits
  assert.equal(slotB.checksum.valid, true);
  assert.equal(slotB.foundCount, 85);
  assert.equal(slotB.switches.blue, false);
  assert.equal(slotB.switches.yellow, true);

  // Slot C: 96/96 ★ complete
  assert.equal(slotC.checksum.valid, true);
  assert.equal(slotC.foundCount, 96);
  assert.equal(slotC.isComplete, true);
  assert.equal(slotC.missingExits.length, 0);
});

test('parseSMWFile falls back to backup SRAM copy when primary slot checksum is corrupted', () => {
  const sram = buildSyntheticSram([{ missingEventIds: [0x3c] }]); // Valley Ghost House (secret)
  // Corrupt primary slot A
  sram[0x05] ^= 0xff;
  assert.equal(validateSlotChecksum(sram.subarray(0, SLOT_SIZE)).valid, false);

  const parsed = parseSMWFile(sram);
  const slotA = parsed.slots[0];
  assert.equal(slotA.source, 'backup');
  assert.equal(slotA.offset, PRIMARY_SLOTS[0].backupOffset);
  assert.equal(slotA.checksum.valid, true);
  assert.equal(slotA.foundCount, 95);
  assert.equal(slotA.missingExits[0].level, 'Valley Ghost House');
  assert.equal(slotA.missingExits[0].exit, 'secret');
});

test('scanForSaveOffsets auto-detects save inside a large simulated savestate (checksum & WRAM)', () => {
  const sram = buildSyntheticSram([{ missingEventIds: [0x0c] }]); // Donut Ghost House (secret)
  const slotBytes = sram.subarray(0, SLOT_SIZE);

  // Case 1: embedded with checksum at 0x12af0 (like Snes9x)
  const state1 = new Uint8Array(128 * 1024);
  state1.set(slotBytes, 0x12af0);
  const parsed1 = parseSMWFile(state1);
  assert.equal(parsed1.mode, 'savestate-auto');
  assert.equal(parsed1.slots.length, 1);
  assert.equal(parsed1.slots[0].offset, 0x12af0);
  assert.equal(parsed1.slots[0].foundCount, 95);
  assert.equal(parsed1.slots[0].missingExits[0].level, 'Donut Ghost House');

  // Case 2: embedded WRAM mirror without valid checksum bytes at 0x08400
  const state2 = new Uint8Array(128 * 1024);
  const ramOnly = slotBytes.slice(0, 0x8d);
  state2.set(ramOnly, 0x08400);
  state2[0x08400 + 0x8d] = 0xde;
  state2[0x08400 + 0x8e] = 0xad;
  const scanned2 = scanForSaveOffsets(state2);
  assert.equal(scanned2.length, 1);
  assert.equal(scanned2[0].offset, 0x08400);
  assert.equal(scanned2[0].analysis.foundCount, 95);
});

test('parseSMWFile supports explicit customOffset and rejects out-of-bounds offsets', () => {
  const sram = buildSyntheticSram([{ missingEventIds: [0x51] }]);
  const big = new Uint8Array(65536);
  big.set(sram.subarray(0, SLOT_SIZE), 0x4321);

  const parsed = parseSMWFile(big, { customOffset: 0x4321 });
  assert.equal(parsed.mode, 'custom-offset');
  assert.equal(parsed.slots[0].foundCount, 95);
  assert.equal(parsed.slots[0].missingExits[0].level, 'Star World 1');
  assert.equal(parsed.slots[0].missingExits[0].exit, 'normal');

  assert.throws(() => parseSMWFile(big, { customOffset: 70000 }), /exceeds file length/);
});
