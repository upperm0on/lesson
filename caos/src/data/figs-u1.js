// Drawings for unit 1 (boot, bits, gates). Drawing functions are in src/figures/u1.js.
const d = (draw, alt, caption, args) => ({ kind: 'svg', draw, alt, caption, ...(args ? { args } : {}) });

export const FIGS = {
  // ── Module 1
  'boot-question': d('bootQuestion', 'A music player is started by the operating system, which is started by a box with a question mark.', 'Programs are started by other programs. So what starts the first one?'),
  'boot-parts': d('bootParts', 'A motherboard joining the processor, RAM, storage and a firmware chip, with the power button outside sending only electricity.', 'Four parts matter for starting up. The processor does the work; the other three hold programs, each in a different way.'),
  'boot-forget': d('bootForget', 'Two rows compare RAM, storage and the firmware chip. After switching off and on, RAM holds nothing useful while the other two are unchanged.', 'After a power cut the RAM has nothing useful in it. Storage and the firmware chip still hold what they held.'),
  'boot-relay': d('bootRelay', 'Firmware, bootloader, kernel and services in a row, joined by arrows, with the job of each written below.', 'Four programs, three handovers. Each one gets the machine ready for the next.'),
  'boot-timeline': d('bootTimeline', 'A bar chart of one start-up: firmware 0 to 6 seconds, bootloader to 8.5, kernel to 12, services to 21.', 'One start-up, second by second. Each program begins where the last one ends.'),
  'boot-layers': d('bootLayers', 'Four stacked layers: hardware, firmware, operating system, apps.', 'Windows is one layer of the stack. The hardware and firmware are there with or without it.'),
  'boot-stops': d('bootStops', 'A table: missing RAM stops the firmware early, a missing disk or bootloader stops it later, a missing kernel file stops the bootloader, missing main folders stop the kernel.', 'The program that is talking to you on the screen tells you how far the start-up got.'),
  'boot-order': d('bootOrder', 'Two boot orders. With the disk first, the start-up ends in a bootloader error. With the USB stick first, it reaches the login screen.', 'Same faulty disk, same USB stick. Only the order differs, and only one order reaches the login screen.'),

  // ── Module 2
  'bits-odometer': d('bitsOdometer', 'An odometer with five wheels goes from 99999 to 00000. The 1 that should appear in front has no wheel.', 'Five wheels cannot show 100000. The leading 1 is lost and the zeros remain.'),
  'bits-patterns': d('bitsPatterns', 'One switch gives 2 patterns, two switches give 4, three switches give 8.', 'Each extra switch doubles the number of patterns, because every old pattern can now come with a 0 or a 1.'),
  'bits-readings': d('bitsReadings', 'The byte 01100100 with arrows to the number 100, the letter d and a patch of grey.', 'One byte, three readings. The bits do not say which is right; the program that reads them decides.'),
  'bits-places': d('bitsPlaces', 'Decimal 100 with places 100, 10 and 1, above binary 01100100 with places 128 down to 1.', 'Both systems work the same way. Only the step between places differs: ten times or two times.'),
  'bits-signed-places': d('bitsSignedPlaces', 'The byte 11111110 read as unsigned gives 254, and read as signed gives minus 2, because its first place is worth minus 128.', 'Same bits, two readings. Only the value of the leftmost place has changed.'),
  'bits-wheel': d('bitsWheel', 'Two number circles. The unsigned circle has its seam between 255 and 0; the signed circle has its seam between 127 and minus 128.', 'A byte counts round in a circle. The red seam, where + 1 gives a wrong answer, sits in a different spot for each reading.'),
  'bits-tenth': d('bitsTenth', 'Three rulers from 0 to a quarter, marked in eighths, thirty-seconds and hundred-and-twenty-eighths. No mark lands on 0.1.', 'Binary fractions are marks on a ruler that keeps halving. The marks get nearer to 0.1 but always miss it.'),
  'bits-roll-unsigned': d('bitsRollover', '11111111 plus 00000001 in columns. Every place carries, the byte holds 00000000 and a ninth bit is lost.', 'The odometer in binary: every place carries, and the last carry has no place to go.', { only: 'unsigned' }),
  'bits-roll-signed': d('bitsRollover', '01111111 plus 00000001 in columns gives 10000000, with a 1 in the place worth minus 128.', 'Nothing is lost this time. The last carry lands on the −128 place.', { only: 'signed' }),
  'bits-blank': d('bitsBlank', 'Eight empty places worth 128 down to 1, to be filled in so that they make 100.', 'The empty byte. Try to fill it in before you read on.'),
  'bits-negate': d('bitsNegate', 'The byte for 100 is flipped to 10011011 and then 1 is added to give 10011100, which reads as minus 100.', 'Flip every bit, add 1, and 100 becomes −100. The place values confirm it.'),
  'bits-hex': d('bitsHex', 'The byte 01100100 split into 0110 and 0100, which become the hexadecimal digits 6 and 4.', 'One hexadecimal digit stands for exactly four bits, so a byte is always two digits.'),
  'bits-text': d('bitsText', 'A is 01000001, a is 01100001, and the letter ɛ is stored as two bytes.', '`A` and `a` differ in one bit, the 32s place. The Twi letter `ɛ` needs two bytes in UTF-8.'),

  // ── Module 3
  'gates-stairs': d('gatesStairs', 'Four pictures of a staircase light with a switch at the bottom and one at the top. The light is on only when the switches differ.', 'The light is on only when the two switches are in different positions.'),
  'gates-rules': d('gatesRules', 'The AND, OR and XOR gate symbols, each with its rule, an everyday example and its truth table.', 'Three rules, each written out in full. The only row where OR and XOR differ is the last one: 1 and 1.'),
  'gates-transistors': d('gatesTransistors', 'Two switches one after the other light a lamp only if both close. Two switches side by side light it if either closes.', 'How the switches are joined decides the rule. In a chip, each switch is a transistor.'),
  'gates-half': d('gatesHalf', 'The table for adding two bits beside a circuit where A and B both feed an XOR gate and an AND gate. With 1 and 1 the sum is 0 and the carry is 1.', 'The sum column is XOR and the carry column is AND. Two gates have added two bits.'),
  'gates-full': d('gatesFull', 'Two half adders and an OR gate joined into a full adder, shown adding 1, 1 and carry in 1.', 'A full adder is two half adders and an OR. Here it adds 1 + 1 + 1.'),
  'gates-chain': d('gatesChain', 'Three full adders in a row add 011 and 001. A carry passes from the ones to the twos to the fours.', 'Follow the gold carry from right to left: the ones pass it to the twos, and the twos to the fours.'),
  'gates-latch': d('gatesLatch', 'A circuit of two AND gates, a NOT gate and an OR gate, whose output is wired back to one of its own inputs.', 'The orange wire is the memory. It feeds the stored bit back into the circuit that produces it.'),
  'gates-clock': d('gatesClock', 'Three lines over time: a clock, the input D and the stored bit Q. Q changes only at the clock’s rising edges.', 'Q copies D at the three rising edges and ignores it everywhere else.'),
  'gates-columns': d('gatesColumns', '011 plus 001 written in columns, with question marks for the sums and carries.', 'The sum before we start. Each column gives a sum below and passes a carry to the column on its left.'),
  'gates-settle': d('gatesSettle', 'Six snapshots of the sum lights for 3 + 1: 000, 000, 010, 000, 000 and finally 100.', 'On the way to 100 the lights are wrong. The clock waits until they have settled.'),
};
