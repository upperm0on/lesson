// Unit 1 · The machine speaks in bits: boot, bits, gates.

export const U1 = [
  // ───────────────────────── 1 · boot
  {
    id: 'boot', part: 'u1', minutes: 35,
    title: 'What happens when you press the power button',
    short: 'A start-up is a relay: each program prepares the machine for the next one, then hands over.',
    bigIdea: 'A computer starts as a ==relay of programs==. A small program already stored on the board starts first, and each one ==prepares the machine for the next== and hands over.',
    teach: {
      hook: {
        q: 'Your laptop is off. How does it know what to do when the operating system is not running yet?',
        story: [
          'You sit down in a lecture hall and open your laptop. To play music, you click the music player, and Windows starts it. That makes sense: Windows was already running, so it could respond to your click.',
          { t: 'Now go back one minute. The laptop was off. Windows is a program too, so something had to start it. But if every program is started by another program, what starts the first one?', fig: 'boot-question' },
          'By the end of step 2 you will know which program goes first. By the end of step 3 you will know how it leads to the login screen.',
        ],
        fig: 'm1-open-pc',
      },
      steps: [
        {
          h: 'A few parts, each with one job',
          t: [
            { t: 'Open a computer and you find one large board with everything else plugged into it. That is the **motherboard**. It joins the parts so that they can pass information to each other.', fig: 'm1-motherboard' },
            'The part that does the work is the **processor**, or **CPU**. It follows instructions one after another, very quickly. A **program** is just a long list of such instructions. The processor has no plan of its own: with no instructions, it has nothing to do.',
            'So the instructions must be kept somewhere. **Storage** (a disk or an SSD) is big and keeps your files and programs. **RAM** is the workspace: a program is copied from storage into RAM when you use it, because RAM hands instructions to the processor far faster. One more small chip on the board holds a single short program. It looks unimportant, but it is the answer to our question.',
          ],
          fig: 'boot-parts',
          ask: { q: 'You double-click a game. It sits in storage, but the processor needs its instructions quickly. What must happen before the game can run?', a: 'The game must be copied from storage into RAM. That copying is a large part of what you are waiting for on a “loading” screen. Remember it, because the operating system has to be copied in the same way.' },
        },
        {
          h: 'RAM forgets, storage remembers',
          t: [
            'RAM holds its contents only while it has electricity. Switch the computer off and everything in RAM is gone. Storage keeps what was written on it without power, which is why your saved essay survives and your unsaved one does not.',
            'This creates a puzzle at the moment you press the button. The operating system is safe in storage, but the RAM holds nothing useful. Somebody has to copy the operating system into RAM, and copying is itself a job for a program. The operating system cannot do it, because it is not running yet.',
            'The way out is the small chip from step 1. Like storage, it remembers without power, and the processor is built so that when power arrives it goes to that chip for its first instructions. The program in it is called **firmware**. So the first program is not started by another program at all. It is started by the wiring of the machine.',
          ],
          fig: 'boot-forget',
          ask: { q: 'A sleeping laptop wakes in about a second, but starting from fully off takes much longer. What is different about the RAM?', a: 'During sleep the RAM still gets a little power from the battery, so the operating system is still sitting in it. After a full shutdown the RAM has been emptied, and everything must be copied in again. (If the battery dies while it sleeps, unsaved work in RAM is lost.)' },
        },
        {
          h: 'Each program prepares the machine, then hands over',
          t: [
            'The firmware was written by the company that made the computer. It cannot know whether you use Windows or Linux, or where your files are. It knows only two jobs: get the RAM working, then look through the disks and USB sticks for something that can be started. What it looks for is another small program, the **bootloader**.',
            'The bootloader belongs to your operating system, so it knows what the firmware does not: where the main part of the system is stored. That main part is the **kernel**. The bootloader copies it into RAM and hands over. The kernel takes charge of the processor, the memory and the devices, opens the main folders on the disk, and starts the background programs called **services**. One of them shows the login screen.',
            'This chain is called **booting**. It works like a relay race: the baton is control of the processor. It also gives you a useful rule. If a start-up stops, the fault is something the runner holding the baton needed. Find out who was running, and you know where to look.',
          ],
          fig: 'boot-relay',
          ask: { q: 'A computer shows a message written by its bootloader. What do you already know is working?', a: 'The firmware ran, so the board and processor work. The RAM works, because the firmware prepares it first. The disk can be read, because the bootloader came from it. You have narrowed the fault to what the bootloader does next: finding and loading the kernel.' },
        },
      ],
      worked: {
        title: 'Follow one boot, from the button to the login screen',
        problem: 'Ama’s laptop runs Linux and takes 21 seconds to start. A tool on it reports: firmware 6.0 s, bootloader 2.5 s, kernel 3.5 s, services 9.0 s. Say what happens in each part and at what time each handover takes place. (The times are an example; every machine differs.)',
        fig: 'boot-timeline',
        steps: [
          { do: '0.0 s: the button is pressed. Running: nothing yet.', why: 'Power reaches the board and the processor wakes up. RAM holds nothing useful, so the processor goes to the firmware chip for its first instruction.' },
          { do: '0.0 to 2.0 s: firmware prepares the RAM.', why: 'This must come first. Every later program is too big to fit anywhere else, so without RAM the relay cannot continue.' },
          { do: '2.0 to 6.0 s: firmware finds a bootloader on the disk.', why: 'It goes through its list of devices, starting with the disk. It finds a bootloader there, copies it into RAM and hands over. The firmware used 2.0 + 4.0 = 6.0 s.' },
          { do: '6.0 to 8.5 s: bootloader loads the kernel.', why: '6.0 + 2.5 = 8.5. The bootloader knows where the kernel file is, copies it into RAM and hands over.' },
          { do: '8.5 to 12.0 s: kernel takes charge.', why: '8.5 + 3.5 = 12.0. The kernel sets up memory and devices, then opens the main folders on the disk. It needs them, because all the other programs live there.' },
          { do: '12.0 to 21.0 s: services start, then the login screen appears.', why: '12.0 + 9.0 = 21.0. The kernel starts the first ordinary program, which starts the rest. Now Ama can type her password.' },
          { do: 'Check: 6.0 + 2.5 + 3.5 + 9.0 = 21.0 s', why: 'The parts add up to the whole, because one program hands over before the next begins.' },
        ],
        answer: 'Handovers at 6.0 s (firmware to bootloader), 8.5 s (bootloader to kernel) and 12.0 s (kernel to services). Login at 21.0 s.',
      },
      remember: 'RAM starts empty, so the first program comes from a chip on the board. Then: firmware, bootloader, kernel, login. If it stops, ask who was holding the baton.',
    },
    lab: {
      component: 'boot', medium: '2d',
      title: 'The boot timeline',
      intro: 'This is Ama’s laptop from the worked example. Change **one part** at a time and notice **which program is in charge** when the start-up stops.',
      task: 'Walk through a normal start-up, then break it and predict where it stops.',
      goal: 'Complete all four missions.',
      data: { times: { memory: [0, 2], device: [2, 6], loader: [6, 8.5], kernel: [8.5, 12], login: [12, 21] } },
    },
    name: {
      misconception: { think: 'the computer is Windows, so without Windows it is dead.', fact: 'Windows is one program stored on the disk. Take it away and the computer still switches on, runs its firmware and tells you that it found nothing to start. The same machine can run Linux instead.' },
      terms: [
        { term: 'CPU (processor)', kid: 'The part that follows instructions, one after another.', pro: 'The hardware that fetches and executes machine instructions. After reset it begins at a fixed address that leads to the firmware.' },
        { term: 'RAM', kid: 'The fast workspace. It is empty after the power goes.', pro: 'Volatile main memory holding the code and data in use. The firmware must initialise it before larger programs can be loaded.' },
        { term: 'Storage', kid: 'The disk or SSD, which remembers without power.', pro: 'Non-volatile secondary storage. Programs are loaded from it into RAM before they run.' },
        { term: 'Firmware (UEFI)', kid: 'The first program, kept in a chip on the board.', pro: 'Code in non-volatile memory that initialises hardware and selects a boot device. Modern PCs use the UEFI standard, which replaced the older BIOS.' },
        { term: 'Bootloader', kid: 'The small program that finds the kernel and copies it into RAM.', pro: 'Software that loads a kernel (on Linux, usually also an initial RAM disk) and transfers control to it. GRUB and Windows Boot Manager are examples.' },
        { term: 'Kernel', kid: 'The heart of the operating system, in charge of all the parts.', pro: 'The privileged core of an operating system, managing processes, memory, devices and files.' },
        { term: 'Root filesystem', kid: 'The main folders the system needs to carry on starting.', pro: 'The filesystem mounted at `/`. It holds the first user program and the files that services need.' },
        { term: 'Boot order', kid: 'The list of places the firmware looks, in turn.', pro: 'A stored, ordered list of boot options. The firmware starts the first one that works.' },
      ],
      body: [
        { t: '**Where Windows fits.** Think of the computer as layers. Hardware is at the bottom, then firmware, then the operating system, then your apps. Each layer uses the one below it and does not need the one above it. That is why a new laptop with an empty disk still lights up and shows a message: the bottom two layers are complete.', fig: 'boot-layers' },
        { t: '**Reading a failed start-up.** The message on the screen was written by whichever program was in charge. A maker’s logo or “no bootable device” comes from the firmware. A bootloader prompt means the firmware did its job. A kernel panic means the bootloader did too. Two different faults can look the same: a missing disk and a disk with no bootloader both leave the firmware with nothing to start.', fig: 'boot-stops' },
        { t: '**You can visit the firmware.** Most computers let you press a key such as F2 or Delete just after the button, before the operating system loads. You then see a menu that belongs to the firmware itself. The picture shows an old one; new ones look different and do the same job. This is where the boot order is set.', fig: 'm1-firmware-screen' },
        { t: '**Boot order.** The firmware tries each device in its list and stops at the first one with a bootloader. After that it has handed over and will not come back to try the next device. So a rescue USB stick helps only if the firmware reaches it: either the disk has no bootloader at all, or you put the USB stick first.', fig: 'boot-order' },
        { t: '**See it on a real machine.** On most Linux systems one command prints the time spent in each part of the relay. The numbers below are the ones from the worked example. Some details vary: UEFI firmware can also start a Linux kernel directly, with no separate bootloader, and Windows uses its own names (Boot Manager, OS Loader, kernel).', code: { any: '$ systemd-analyze\n>> Startup finished in 6.000s (firmware) + 2.500s (loader)\n>>     + 3.500s (kernel) + 9.000s (userspace) = 21.000s', label: 'Shell', note: 'The command prints this on one line. “Userspace” is its word for the services.' } },
      ],
      takeaway: 'Booting is a chain of handovers: firmware prepares RAM and finds a bootloader, the bootloader loads the kernel, and the kernel starts everything else.',
    },
    check: [
      { q: 'A shop sells you a new laptop with a working but completely empty disk. What happens when you switch it on?', options: ['The firmware runs and reports that there is nothing to boot', 'Nothing at all, because there is no Windows', 'The bootloader shows an error', 'The kernel starts, then stops'], answer: 0, why: 'The firmware is in a chip on the motherboard, so an empty disk does not stop it. It looks for a bootloader, finds none and says so. “Nothing at all” is tempting only if you think the computer is Windows. The bootloader and kernel cannot show errors, because they would have come from the disk.', back: 2 },
      { q: 'After Kojo fits new RAM, his PC shows only a black screen and beeps. A friend says he should reinstall the operating system. What is the best reply?', options: ['Yes, the kernel must be damaged', 'Yes, the bootloader must be gone', 'No, it stopped before the disk was used, so refit the RAM first', 'No, he should replace the disk'], answer: 2, why: 'Preparing the RAM is the firmware’s first job, before it looks at any disk. A stop this early cannot be caused by anything stored on the disk, so a new operating system would change nothing. The RAM is also the part that was just touched.', back: 3 },
      { q: 'A disk still has its bootloader, but the kernel file was deleted. A bootable USB stick is plugged in and is **second** in the boot order. What happens?', options: ['The firmware notices the fault and moves on to the USB stick', 'The bootloader starts, then stops with an error', 'The firmware says nothing is bootable', 'The login screen appears'], answer: 1, why: 'The firmware checks only for a bootloader. It finds one on the disk and hands over, so its job is finished and it never reaches the USB stick. The bootloader then fails to find the kernel. To use the stick, put it first.', back: 3 },
    ],
    sources: ['bootMan', 'bootup', 'x86BootDoc', 'vonneumann1993', 'uefiMemsafety2025', 'silberschatz2018', 'bryant2015'],
    live: { query: 'UEFI firmware secure boot', label: 'firmware and secure boot' },
    proposal: { field: 'boot', prompt: 'Start your **mini computer**. Write a function `boot(parts)` that takes the parts that are present and returns who is in charge when the start-up ends. Test it: all parts present returns `login`; no RAM or no disk returns `firmware`; no kernel file returns `bootloader`; no root filesystem returns `kernel`.' },
  },

  // ───────────────────────── 2 · bits
  {
    id: 'bits', part: 'u1', minutes: 45,
    title: 'Bits: numbers, text and overflow',
    short: 'Everything is stored as a fixed number of on/off switches, so numbers can run out of room.',
    bigIdea: 'A computer stores everything in ==switches that are 0 or 1==. Each number gets a ==fixed number of them==, so some answers do not fit.',
    teach: {
      recall: 'the boot relay copied programs from storage into RAM. This time we look at what is actually being copied.',
      hook: {
        q: 'A car’s odometer reads 99999. It drives one more kilometre and reads 00000. Can the same thing happen inside a computer?',
        story: [
          'The car in the photo has six places for its distance. Some older cars have only five. Think of an old taxi with five number wheels, all showing 9. One more kilometre turns every wheel, and it reads 00000, as if the car were new.',
          { t: 'The true answer is 100000, which needs six wheels, and there are only five.', fig: 'bits-odometer' },
          'Computers do not have wheels, so perhaps they are safe. To find out, we need to see how a computer holds a number at all. Step 3 comes back to the taxi.',
        ],
        fig: 'm2-odometer',
      },
      steps: [
        {
          h: 'A bit is a switch, and a pattern means what we agree it means',
          t: [
            { t: 'Inside a chip, information is held by tiny parts that are either on or off. We write on as 1 and off as 0, and call one such switch a **bit**. Why only two states? Because they are easy to tell apart. Electrical signals are never perfectly clean, and “on or off” survives small disturbances that would blur ten different levels.', fig: 'm2-dip-switches' },
            { t: 'One switch can show 2 patterns. Add a second and each old pattern can come with a 0 or a 1, so there are 4. Every extra switch doubles the count: 2, 4, 8, 16, and so on. Eight switches give 256 patterns. A group of eight bits is called a **byte**.', fig: 'bits-patterns' },
            'A pattern has no meaning by itself. People agreed on codes, just as we agreed that a red light means stop. In one code the byte `01100100` is the number 100, in another it is the letter `d`, and in a third it is a dark shade of grey. The program that reads the byte chooses the code.',
          ],
          fig: 'bits-readings',
          ask: { q: 'You want a separate code for each of 26 small letters. Are 4 bits enough? Are 5?', a: 'Doubling four times gives 2, 4, 8, 16 patterns. That is fewer than 26, so 4 bits are too few. A fifth bit gives 32, which is enough, with 6 patterns left over.' },
        },
        {
          h: 'Each place is worth double the one to its right',
          t: [
            { t: 'You already read numbers by place. In 352 the places are worth 100, 10 and 1, each ten times the next, because a digit has ten values. A bit has two values, so in **binary** each place is worth *twice* the next. For a byte the places are 128, 64, 32, 16, 8, 4, 2 and 1. To read a byte, add up the places that hold a 1.', fig: 'bits-places' },
            'Long rows of bits are hard for people to copy. So we split a byte into two groups of four and write one symbol for each: 0 to 9, then A to F for ten to fifteen. This is **hexadecimal**. `0110 0100` becomes `64`, usually written `0x64`.',
            'What about negative numbers? There is no minus sign to store, only bits. The trick is to make the leftmost place worth **−128** instead of 128 and leave the rest alone. This reading is called **signed** (its full name is **two’s complement**), and the plain reading is **unsigned**. A signed byte is negative exactly when its first bit is 1, because the other places add up to only 127.',
          ],
          fig: 'bits-signed-places',
          ask: { q: 'What is `10000011` as an unsigned byte, and as a signed byte?', a: 'The places holding a 1 are the first, the 2 and the 1. Unsigned: 128 + 2 + 1 = 131. Signed: −128 + 2 + 1 = −125. The bits are identical.' },
        },
        {
          h: 'A fixed number of bits must run out',
          t: [
            { t: 'Back to the taxi. A byte has eight places, and the biggest unsigned value is all ones: 255. Add 1 and every place carries, just like the wheels. The answer, 256, needs a ninth place that does not exist, so the byte is left holding 0. So yes, a computer’s number can roll over like an odometer. When the true answer does not fit, we call it **overflow**.', fig: 'bits-roll-unsigned' },
            { t: 'Signed bytes run out at a different point. Their biggest value is 127, `01111111`. Add 1 and the carries stop at `10000000`. This time nothing falls off the end, but the 1 has landed on the place worth −128. So 127 + 1 gives −128.', fig: 'bits-roll-signed' },
            { t: 'It helps to picture the 256 patterns in a circle. Adding 1 moves one step clockwise. Each reading has one seam, where the largest value meets the smallest, and overflow is what happens when you cross it.', fig: 'bits-wheel' },
            'Fractions run out too. To the right of the point, binary places are worth a half, a quarter, an eighth and so on. One tenth cannot be made from any finite set of these, just as one third never ends in decimal (0.333…). The computer keeps the nearest value it can, so `0.1` is stored slightly wrong and `0.1 + 0.2` misses `0.3` by a tiny amount. Fractions built from halves, such as 0.5 or 0.625, are exact.',
          ],
          fig: 'bits-tenth',
          ask: { q: 'A game stores a player’s lives in one unsigned byte. The player has 0 lives and a bug subtracts 1. What might the screen show?', a: 'It can show 255. Subtracting 1 turns the circle the other way, from 0 back to 255. The odometer does the same if you wind it back from 00000: it shows 99999.' },
        },
      ],
      worked: {
        title: 'Write 100 in bits, then push a byte past its limit',
        problem: 'Write 100 as a byte and in hexadecimal. Then find what a byte holds after 255 + 1 (unsigned) and after 127 + 1 (signed).',
        steps: [
          { do: '128 is too big: 0. 64 fits: 1, leaving 36. 32 fits: 1, leaving 4.', why: 'Go through the places from the left and take each one if it still fits. 100 − 64 = 36, and 36 − 32 = 4.' },
          { do: '16 no: 0. 8 no: 0. 4 fits: 1, leaving 0. 2 and 1: 0, 0.', why: '4 − 4 = 0, so nothing is left and the last places are 0. Reading the bits in order gives `01100100`.' },
          { do: 'Check: 64 + 32 + 4 = 100. Hex: 0110 | 0100 = 6 | 4 = 0x64', why: 'Always read your answer back. For hexadecimal, take four bits at a time with places 8, 4, 2, 1: 4 + 2 = 6, and 4.' },
          { do: '11111111 + 00000001 → (1) 00000000', why: 'In the ones place, 1 + 1 = 2, which is `10` in binary: write 0, carry 1. The carry makes the next place 1 + 1 again, and so on through all eight places. The last carry needs a ninth place.' },
          { do: 'Unsigned: 255 + 1 is stored as 0.', why: 'The true answer is 256. The byte dropped the 256 and kept 256 − 256 = 0. This is the odometer.' },
          { do: '01111111 + 00000001 → 10000000', why: 'The same carrying, but the first place held a 0, so the last carry has somewhere to go. Nothing is lost this time.' },
          { do: 'Signed: 127 + 1 is stored as −128.', why: 'In a signed byte the first place is worth −128, and the rest are 0. Read as unsigned, the same bits are 128, which is correct. So the bits are not “wrong”; the answer 128 does not fit in the signed reading.' },
        ],
        fig: 'bits-blank',
        answer: '100 is 01100100, or 0x64. 255 + 1 rolls to 0 in an unsigned byte. 127 + 1 becomes −128 in a signed byte.',
      },
      remember: 'Bits have no meaning until a program chooses how to read them. Places double from right to left. When the places run out, the answer is wrong.',
    },
    lab: {
      component: 'bits', medium: '2d',
      title: 'The byte bench',
      intro: 'The byte starts at 100, as in the worked example. Click bits and notice how the **same pattern** changes meaning when you change the **reading**.',
      task: 'Build a number, push a byte past its limit, then try fractions.',
      goal: 'Complete all four missions.',
      data: { a: '01100100', b: '00000001', fractions: [0.1, 0.125, 0.2, 0.25, 0.4, 0.5, 0.7] },
    },
    name: {
      misconception: { think: 'computers store numbers exactly as I type them.', fact: 'a number is stored in a fixed number of bits. Whole numbers are exact until they run out of places. Many decimals, such as 0.1, are rounded the moment you type them.' },
      terms: [
        { term: 'Bit', kid: 'One switch: 0 or 1.', pro: 'A binary digit, the smallest unit of information in a digital computer.' },
        { term: 'Byte', kid: 'Eight bits side by side.', pro: 'A group of 8 bits, giving 256 patterns. It is the smallest unit most computers can address in memory.' },
        { term: 'Binary', kid: 'Writing numbers with places worth 1, 2, 4, 8…', pro: 'Base-2 positional notation. Bit i, counted from 0 at the right, has weight 2^i.' },
        { term: 'Hexadecimal', kid: 'A short way to write bits: one symbol for every four.', pro: 'Base-16 notation with digits 0–9 and A–F, often prefixed `0x`. Each digit is 4 bits.' },
        { term: 'Two’s complement', kid: 'The usual way to store negative numbers: the first place counts as minus.', pro: 'Signed encoding in which the top bit of n bits has weight −2^(n−1). The range is −2^(n−1) to 2^(n−1) − 1.' },
        { term: 'Overflow', kid: 'The answer needs more places than there are.', pro: 'A result outside the representable range. An unsigned addition overflows when there is a carry out; a signed one when two inputs of one sign give a result of the other.' },
        { term: 'Floating point', kid: 'How computers store fractions: digits plus the position of the point.', pro: 'IEEE 754 format of sign, exponent and fraction. A 64-bit double has 53 bits of precision and rounds to the nearest representable value.' },
        { term: 'UTF-8', kid: 'The common code that turns letters into bytes.', pro: 'A Unicode encoding of one to four bytes per character. ASCII characters keep their single-byte codes.' },
      ],
      body: [
        { t: '**Changing the sign.** To negate a two’s complement number, flip every bit and add 1. It works because a byte plus its flipped copy is always `11111111`, which is −1. So the flipped copy is −1 minus the number, and adding 1 leaves minus the number. The same adding circuit can then subtract: 7 − 5 is just 7 + (−5). One value has no partner: −128 negated gives −128 again, because +128 does not fit.', fig: 'bits-negate' },
        { t: '**Hexadecimal in daily use.** Memory addresses, colour codes and file contents are usually shown in hexadecimal, because each digit matches four bits exactly. The colour `#646464` is three bytes of `0x64`: equal amounts of red, green and blue, which makes the grey you saw in step 1.', fig: 'bits-hex' },
        { t: '**Text is numbers too.** In ASCII, an old code of 128 characters, `A` is 65 and `a` is 97. They are 32 apart, so one bit separates capital from small letters. ASCII has no `ɛ` or `ɔ`. Unicode gives a number to the characters of the world’s writing systems, and UTF-8 stores them in one to four bytes.', fig: 'bits-text' },
        { t: '**What happens on overflow depends on the language.** Real programs mostly use 32 or 64 bits, but the limits work the same way. In Java, `int` wraps round silently. In C, unsigned numbers wrap, but signed overflow is undefined, so you may not rely on any result. Python’s whole numbers simply grow. For fractions, all three normally use the same 64-bit format, so they share this surprise. Never compare such results with `==`; check that the difference is small.', code: { any: '>>> 0.1 + 0.2 == 0.3\nFalse\n>>> 0.1 + 0.2\n0.30000000000000004\n>>> abs((0.1 + 0.2) - 0.3) < 1e-9\nTrue\n>>> 0.25 + 0.5 == 0.75\nTrue', label: 'Python' } },
      ],
      takeaway: 'Bits are patterns, a code gives them meaning, and a fixed width sets a limit. Overflow and rounding are what happens at that limit.',
    },
    check: [
      { q: 'A program keeps a score in an 8-bit **signed** counter, which wraps on overflow. The counter holds 100, and 50 points are added. What does it hold now?', options: ['150', '127', '0', '−106'], answer: 3, why: '150 needs the pattern 10010110. In a signed byte the first place is worth −128, so it reads −128 + 16 + 4 + 2 = −106. 127 is tempting, but the byte does not stop at its largest value; and 0 is what 255 + 1 gives, not this sum.', back: 3 },
      { q: 'The byte `11111110` is read by two programs, one as unsigned and one as signed. What do they see?', options: ['254 and −126', '254 and −2', '126 and −2', '254 and 254'], answer: 1, why: 'Unsigned, only the 1s place is missing, so it is 255 − 1 = 254. Signed, the first place is worth −128 and the rest add up to 126: −128 + 126 = −2. The answer −126 comes from treating the first bit as a plain minus sign in front of 126, which is not how two’s complement works.', back: 2 },
      { q: 'All numbers here are 64-bit floating-point values. Which comparison is true?', options: ['0.1 + 0.7 == 0.8', '0.3 + 0.6 == 0.9', '0.5 + 0.125 == 0.625', '0.2 + 0.7 == 0.9'], answer: 2, why: 'A half and an eighth are binary places, so both are stored exactly, and so is their sum. The other sums use tenths, which are all rounded when stored, and here the small errors do not cancel.', back: 3 },
    ],
    sources: ['goldberg1991', 'ieee754', 'dietz2012', 'unicode', 'rlibm2025', 'bryant2015', 'patterson2020'],
    live: { query: 'integer overflow detection', label: 'integer overflow' },
    proposal: { field: 'bits', prompt: 'Give your mini computer its **numbers**. Write `add8(a, b)` that adds two values from 0 to 255 and returns the stored byte read as unsigned, the same byte read as signed, and whether a ninth bit was lost. Test it: `add8(255, 1)` gives 0, 0, lost; `add8(127, 1)` gives 128, −128, not lost; `add8(100, 50)` gives 150, −106, not lost.' },
  },

  // ───────────────────────── 3 · gates
  {
    id: 'gates', part: 'u1', minutes: 50,
    title: 'Logic gates to an adder',
    short: 'A few simple switch rules, wired together, can add numbers and remember a bit.',
    bigIdea: 'Switches follow simple rules called ==gates==. Wire a few together and they ==add==. Wire one back to itself and it ==remembers==.',
    teach: {
      recall: 'numbers are stored as bits, and adding them means carrying from place to place. But what does the adding?',
      hook: {
        q: 'A switch only knows on and off. How can switches add 3 + 1?',
        story: [
          'Many houses have a staircase light with two switches, one at the bottom and one at the top. You turn it on downstairs, climb, and turn it off upstairs. Next time either switch turns it on again.',
          'Look at when the light is on: exactly when the two switches are in *different* positions. If both are up, or both are down, it is off. Nobody taught the switches this rule. It comes from how they are wired.',
          'That little rule turns out to be half of an adding machine. We will use it in step 2.',
        ],
        fig: 'gates-stairs',
      },
      steps: [
        {
          h: 'Three rules: AND, OR, XOR',
          t: [
            'Call on 1 and off 0. A cash machine gives money only if the card is right **and** the PIN is right: both must be 1. A car’s inside light comes on if the front **or** the back door is open: at least one must be 1. The stair light is on when exactly one switch is up. That last rule is called **XOR**, short for “exclusive or”.',
            { t: 'Each rule takes in bits and gives out one bit. A small circuit that follows such a rule is a **gate**. Because the inputs can only be 0 or 1, we can list every possible case in a short table, called a **truth table**. Nothing about a gate is hidden: its table is the whole story.', fig: 'gates-rules' },
            { t: 'How is a gate built? From switches that are worked by electricity instead of a finger. Such a switch is a **transistor**.', fig: 'm3-transistor' },
            'Two switches one after the other let current through only if both are closed, which behaves like AND. Side by side, either will do, which behaves like OR. Real gates use several transistors each, and a modern chip holds billions.',
          ],
          fig: 'gates-transistors',
          ask: { q: 'A and B are both 1. What do AND, OR and XOR give? In which rows of the tables do OR and XOR differ?', a: 'AND gives 1 and OR gives 1. XOR gives 0, because it wants *exactly* one input to be 1. This row, 1 and 1, is the only one where OR and XOR disagree. It matters in the next step.' },
        },
        {
          h: 'Adding bits gives a sum and a carry',
          t: [
            'Add two bits by hand. 0 + 0 = 0. 0 + 1 = 1, and 1 + 0 = 1. But 1 + 1 = 2, and 2 in binary is `10`, so we write 0 and carry 1. Every answer therefore has two parts: the **sum** bit that we write down and the **carry** that moves left.',
            { t: 'Now read the columns of the table below. The sum is 1 when exactly one input is 1: that is XOR, the stair light. The carry is 1 only when both are 1: that is AND. So two gates, given the same two bits, add them. This circuit is a **half adder**. It does not understand numbers. Its table happens to match the table for adding, because we chose the gates that way.', fig: 'gates-half' },
            'One thing is missing. In any column but the first, a third bit may arrive: the carry from the right. So we add in two moves: first A + B, then that sum + the carry in. That takes two half adders. Either one may produce a carry (never both), so an OR joins them. The result is a **full adder**. With 1 + 1 + 1 it gives `11`, which is 3.',
          ],
          fig: 'gates-full',
          ask: { q: 'Someone builds a half adder with OR in place of XOR. For which inputs does it give the wrong answer?', a: 'Only for 1 and 1. OR gives a sum of 1 there, so with the carry the circuit says `11`, which is 3 instead of 2. The other three rows look fine, which is why every row must be tested.' },
        },
        {
          h: 'Chain the columns, then loop back to remember',
          t: [
            { t: 'One full adder handles one column. For bigger numbers, place several side by side and connect each carry out to the carry in on its left. That is exactly how you add on paper. So this is how switches add 3 + 1: three columns, each a handful of gates, passing a carry along. The carry takes a little time at each column, so the answer must be left to settle before anyone reads it.', fig: 'gates-chain' },
            { t: 'An adder forgets at once: change the inputs and the answer changes. To keep an answer we need memory, and it comes from one new idea: **connect an output back to an input**. In the circuit below, when *open* is 1 the output Q follows the new bit D. When *open* goes to 0, D is shut out and Q is fed back into its own circuit. A 1 keeps producing a 1, and a 0 keeps producing a 0. The loop holds one bit for as long as the power stays on.', fig: 'gates-latch' },
            'There must also be a single moment at which every loop takes its new bit. That moment comes from the **clock**, a signal that goes 0, 1, 0, 1 at a steady beat. Two such loops, one after the other and open at opposite times, make a **flip-flop**: it copies D at the instant the clock goes from 0 to 1 and ignores D at all other times. So the adders work between beats, and the flip-flops store the settled answer on the beat.',
          ],
          fig: 'gates-clock',
          ask: { q: 'A flip-flop holds 0. D becomes 1 while the clock is already at 1. The clock then falls to 0 and rises to 1 again, with D still 1. When does Q become 1?', a: 'Only at the last moment, when the clock rises. While the clock stayed at 1, and when it fell, D was ignored. The flip-flop looks at D only at the change from 0 to 1.' },
        },
      ],
      worked: {
        title: 'Add 3 + 1 one column at a time',
        problem: 'Add 3 + 1 with three columns, reading the bits as unsigned. In bits: `011` + `001`. For each column, use the full adder’s rule: count the ones among A, B and the carry in, then write that count in binary as carry and sum.',
        fig: 'gates-columns',
        steps: [
          { do: '3 = 2 + 1 = 011.  1 = 001.', why: 'The places are 4, 2 and 1. We use three columns because the answer, 4, needs the 4s place.' },
          { do: 'Ones: 1 + 1 + carry in 0 = 2 = 10. Sum 0, carry 1.', why: 'Nothing arrives from the right in the first column, so the carry in is 0. XOR of 1 and 1 is 0; AND of 1 and 1 is 1.' },
          { do: 'Twos: 1 + 0 + carry in 1 = 2 = 10. Sum 0, carry 1.', why: 'First half adder: 1 + 0 gives sum 1, carry 0. Second: 1 + the carry in 1 gives sum 0, carry 1. The OR passes that carry on.' },
          { do: 'Fours: 0 + 0 + carry in 1 = 1 = 01. Sum 1, carry 0.', why: 'There was nothing in this column until the carry arrived. That carry began in the ones column and travelled two places.' },
          { do: 'Read the sums from the left: 1, 0, 0 → 100', why: 'The 4s place holds a 1 and the others hold 0, so the value is 4. The last carry is 0, so the answer fits in three bits.' },
        ],
        answer: '011 + 001 = 100, and 3 + 1 = 4. Two carries were made, and nobody in the circuit knew what a number was.',
      },
      remember: 'XOR gives the sum, AND gives the carry. Chain full adders to add whole numbers. Loop an output back to store a bit, and use the clock to say when.',
    },
    lab: {
      component: 'gates', medium: '2d',
      title: 'The circuit board',
      intro: 'The top strip shows 3 + 1 from the worked example, but its ones column is empty. Wire gates to fill it, and notice that the board only follows your **wiring**.',
      task: 'Build an adder, chain three of them, then store a bit. To make a wire, click where it starts, then where it ends.',
      goal: 'Complete all four missions.',
      data: { a: 3, b: 1, width: 3 },
    },
    name: {
      misconception: { think: 'the CPU understands maths.', fact: 'the CPU contains gates wired so that their outputs match the rules of arithmetic. Swap one XOR for an OR and it gives wrong answers just as confidently.' },
      terms: [
        { term: 'Transistor', kid: 'A tiny switch worked by electricity.', pro: 'A semiconductor device used in digital circuits as a voltage-controlled switch. A gate uses several.' },
        { term: 'Logic gate', kid: 'A small circuit that follows one rule about 0s and 1s.', pro: 'A circuit that computes a Boolean function, such as AND, OR, XOR, NOT, NAND or NOR.' },
        { term: 'Truth table', kid: 'A list of every input and what comes out.', pro: 'A full specification of a combinational circuit. With n inputs it has 2^n rows.' },
        { term: 'Half adder', kid: 'Two gates that add two bits.', pro: 'sum = A XOR B, carry = A AND B.' },
        { term: 'Full adder', kid: 'Adds two bits and the carry from the right.', pro: 'sum = A XOR B XOR Cin; Cout = (A AND B) OR (Cin AND (A XOR B)).' },
        { term: 'Ripple-carry adder', kid: 'Full adders in a row, passing the carry along.', pro: 'An n-bit adder of n chained full adders. Its delay grows in proportion to n.' },
        { term: 'Latch', kid: 'A loop that holds a bit while it is shut.', pro: 'A level-sensitive storage element: transparent while enabled, holding while disabled.' },
        { term: 'Flip-flop', kid: 'Stores one bit, and changes only on the clock’s beat.', pro: 'An edge-triggered storage element. A D flip-flop copies D to Q on the rising clock edge.' },
        { term: 'Clock', kid: 'A steady beat that tells every flip-flop when to copy.', pro: 'A periodic signal that synchronises state changes. Its period must be longer than the slowest path between flip-flops.' },
      ],
      body: [
        { t: '**Why the clock waits.** Each gate needs a moment to react. If every gate takes one step, 3 + 1 shows 0, then 2, then 0 before it settles on 4. Those wrong values are real, so nobody may read the answer early. The clock’s beat must be slower than the longest wait. This is one reason a processor cannot simply be run at any speed you like.', fig: 'gates-settle' },
        { t: '**Two kinds of circuit.** An adder is **combinational**: its output depends only on its inputs now. A flip-flop is **sequential**: its output also depends on what happened before. A processor is built from both. A row of flip-flops that stores one number is a **register**, and the next module is about what the processor does with its registers.' },
        { t: '**From the bench to the chip.** Engineers and students still wire small circuits by hand on a board like this one. The chip in the picture holds only a few transistors, and the wires around it decide which gate they become. Inside a processor the idea is the same, but billions of transistors and their wires are made together on one piece of silicon.', fig: 'm3-chip-breadboard' },
        { t: '**The same adder in code.** In Python `^` is XOR, `&` is AND and `|` is OR. The highlighted lines are the five gates of a full adder. The loop is the chain: the carry from one column becomes the carry in of the next. Real processors usually use faster designs that work out carries ahead of time, but they give the same answers.', code: { any: 'def full_adder(a, b, cin):\n>>     x = a ^ b\n>>     total = x ^ cin\n>>     carry = (a & b) | (x & cin)\n    return total, carry\n\ncarry, bits = 0, []\nfor a, b in [(1, 1), (1, 0), (0, 0)]:   # 3 + 1, ones column first\n    s, carry = full_adder(a, b, carry)\n    bits.insert(0, s)\nprint(bits)                             # [1, 0, 0]', label: 'Python' } },
      ],
      takeaway: 'Gates are rules made of switches. Wired forwards they calculate; wired in a loop they remember. A processor is a very large arrangement of both.',
    },
    check: [
      { q: 'A full adder receives 1 and 1, with a carry in of 1. What are its outputs?', options: ['sum 0, carry 1', 'sum 1, carry 0', 'sum 1, carry 1', 'sum 3, carry 0'], answer: 2, why: 'Three ones make 3, which is `11` in binary: sum 1, carry 1. “Sum 0, carry 1” is the answer to 1 + 1 with no carry in. A sum of 3 is impossible, because one wire can hold only 0 or 1.', back: 2 },
      { q: 'Three chained full adders add 5 + 3. What do the three sum lights and the last carry show?', options: ['000, carry 1', '111, carry 0', '1000, carry 0', '100, carry 1'], answer: 0, why: '101 + 011 carries in every column: ones 1 + 1 = 10, twos 0 + 1 + 1 = 10, fours 1 + 0 + 1 = 10. Every sum is 0 and a carry leaves the last column. The full answer is 1000 (8), but there are only three sum lights, so the fourth bit is that last carry.', back: 'worked' },
      { q: 'A flip-flop holds 1. While its clock stays at 1, D changes from 1 to 0. What is Q now?', options: ['0, because Q follows D', '1, because D is copied only when the clock rises', '0, because the clock is 1 and so the circuit is open', 'It has no value until the next beat'], answer: 1, why: 'A flip-flop copies D at the instant the clock goes from 0 to 1. The clock is staying at 1, so there is no such instant and Q keeps its 1. “The circuit is open” would describe a single loop (a latch), not a flip-flop.', back: 3 },
    ],
    sources: ['shannon1938', 'bardeen1948', 'kogge1973', 'nand2tetris', 'riscv2d2025', 'patterson2020'],
    live: { query: 'low power full adder circuit', label: 'adder circuits' },
    proposal: { field: 'gates', prompt: 'Give your mini computer an **adder made of gates**. Using only AND, OR and XOR on single bits (no `+`), write `full_adder(a, b, cin)` and chain it into `add(a, b, width)`. Test it: `add(3, 1, 4)` gives bits 0100 and last carry 0; `add(5, 3, 3)` gives 000 and last carry 1. Then use it inside `add8` from module 2 and check that 255 + 1 still gives 0.' },
  },
];
