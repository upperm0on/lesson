# Fact check and lab specs, modules 1 to 7

Checked 2026-12-27. The numbers below came from running the `src/sim` code. Every mission result and every check-question number is also asserted in `tools/sim-1-7.test.mjs` (`node --test tools/sim-1-7.test.mjs`); a few extra table cells are not.
Labs import the matching `src/sim/mN.js`; those files have no DOM code. The tests cover the model only, not any lab UI.

Labels: **WRONG** = change it. **NARROW** = true only with the condition given. **OK** = keep.
Where no source is given for a statement, it is marked *(model choice)* or *(reasoning)*.

UI rule for all labs: format numbers before showing them. `amdahl(0.8, 16)` prints as `4.000000000000001` raw.

---

## Module 1: the power button

### Corrections to the plan

1. **WRONG: "remove the RAM, disk or bootloader → boot stops at a different stage each time."** Removing the disk and removing the bootloader stop at the *same* stage: the firmware is running, has gone through its boot options, and found nothing to start. Only the reason differs. To get different stages, use different faults: no RAM (firmware, early), nothing bootable (firmware, late), kernel file missing (bootloader), root filesystem missing (kernel). The lab below does this.
2. **WRONG if read literally: "each small program starts a bigger one."** The size does not have to grow. What grows is what each program can do. Say "each program prepares the machine for the next one, then hands over". *(reasoning)*
3. **NARROW: "nothing is running yet."** The operating system is not running. The first code, the firmware, is already stored in a chip on the motherboard. Teach it that way.
4. **NARROW: "firmware → bootloader → kernel → login."** This is the usual path. UEFI firmware can also start a Linux kernel directly, with no separate bootloader. Windows has its own names for the steps (Boot Manager, then OS Loader, then kernel).
5. **NARROW: no RAM.** Do not say "nothing happens" or promise a beep. Early firmware code can run without RAM by using the processor's cache as temporary memory, so on many PCs the firmware can notice the fault and signal it. On recent AMD chips a separate security processor sets up the RAM before the main cores run at all. Signals differ by maker; some machines just stay black.
6. **OK:** "the computer *is* Windows" as the misconception; "RAM forgets, storage remembers".

### Verified facts

- The first firmware stage sets up the cache as RAM, and a later one starts the real RAM: https://doc.coreboot.org/getting_started/architecture.html
- AMD Family 17h: RAM is ready before the x86 core leaves reset: https://doc.coreboot.org/_sources/soc/amd/family17h.md.txt
- In the open-source reference firmware, each boot option is tried; if all fail there is a recovery or default-path attempt, then "Unable to boot!": https://raw.githubusercontent.com/tianocore/edk2/master/MdeModulePkg/Universal/BdsDxe/BdsEntry.c
- With no boot entries, firmware tries the standard fallback file `EFI/BOOT/BOOTX64.efi`, which is how a USB stick can boot: https://pve.proxmox.com/wiki/OVMF/UEFI_Boot_Entries
- Boot order on Linux, firmware to login: https://www.freedesktop.org/software/systemd/man/latest/bootup.html
- Booting a kernel with no separate bootloader: https://docs.kernel.org/admin-guide/efi-stub.html
- Bootloader running but unable to find its own files gives a rescue prompt: https://www.gnu.org/software/grub/manual/grub/html_node/GRUB-only-offers-a-rescue-shell.html
- Kernel running but unable to mount the root filesystem: https://docs.kernel.org/admin-guide/init.html
- Windows phases and the messages each one gives: https://learn.microsoft.com/en-us/troubleshoot/windows-client/performance/windows-boot-issues-troubleshooting
- A maker's memory error that is signalled by beeps (ThinkPad T480, code 0282): https://download.lenovo.com/pccbbs/pubs/t480/html_en/html/Beep_errors_%28topic%29_T0000574776.html
- **Not opened:** the UEFI specification site and Dell's support site refuse automated reading (403). Dell's "no memory detected" codes were seen only in search results. Do not cite either without opening it by hand.

### Lab spec (`m1.js`)

**State:** `{ ram, disk, loader, kernel, root, usb, bootOrder }`. Start: `DEFAULTS`, everything present, no USB, order disk then USB.
**Rules:** `boot(state)` returns `{ events, stoppedAt, code, screen, bootedFrom, tried }`. Six stages, in `STAGES`. Firmware tries each device in order and starts the first one that has a bootloader. After that it has handed over: a missing kernel does not send it back to try the USB. The USB stick is a complete system of its own.
**Controls:** a switch per part, a USB switch, a boot-order swap, "Press power" (plays `events` one by one) and Step. Before each run the student predicts the stage.

| Change from the start | Stops at | Who is in charge |
|---|---|---|
| none | does not stop, login | operating system |
| no RAM (with or without USB) | `memory` | firmware |
| no disk | `device` | firmware |
| no bootloader | `device` | firmware |
| no kernel | `loader` | bootloader |
| no root filesystem | `kernel` | kernel |
| no disk, USB in | login, from USB | the USB's system |
| no kernel, USB in, disk first | `loader` | bootloader |
| no kernel, USB in, USB first | login, from USB | the USB's system |

**Missions**
1. Boot normally, stepping. At each stage name the program in charge. Done: `stoppedAt === null`.
2. Find two *different* faults that stop at the *same* stage. Done: no disk, no bootloader.
3. Make the boot stop while the bootloader is in charge, then while the kernel is in charge. Done: no kernel; no root filesystem.
4. The kernel file is missing. Reach a login screen without repairing the disk. Done: plug in the USB *and* put it first.

**Admit to the student:** this is a simplified UEFI PC running Linux; the initial RAM disk is folded into the kernel stage; exact screens vary; some firmware also tries the network, and may order devices differently; one fault at a time is clearest (with several, the earliest wins).

### Check questions

1. A new laptop has a working but completely empty disk. What happens at power on? **A) The firmware runs and reports nothing to boot.** B) Black screen, because there is no Windows. C) The bootloader shows an error. D) The kernel starts, then stops. *Why: the firmware is in a chip on the motherboard, so it needs nothing from the disk.* (Step 3)
2. After fitting new RAM, a PC shows only a black screen and beeps. A friend says to reinstall the operating system. Best reply? A) Yes, the kernel is damaged. B) Yes, the bootloader is gone. **C) No, the boot stopped before the disk was even used; reseat the RAM.** D) No, replace the disk. *Why: RAM is prepared before the firmware looks for something to boot.* (Step 2)
3. The disk has a bootloader, but its kernel file was deleted. A bootable USB is second in the boot order. What happens? A) The firmware moves on to the USB. **B) The bootloader starts and stops with an error.** C) The firmware says nothing is bootable. D) The login screen appears. *Why: the firmware found a bootloader on the disk and handed over; the USB must come first.* (Step 3)

---

## Module 2: bits

### Corrections to the plan

1. **NARROW: odometer hook.** An odometer going 99999 → 00000 matches *unsigned* overflow: 255 + 1 → 0 in 8 bits. The worked example, 127 + 1 → −128, is *signed* overflow: the bits go 01111111 → 10000000, which is no roll to zero. Show 255 + 1 first, then 127 + 1, or students will expect 0.
2. **NARROW: "add 1 to 127 gives −128."** True of 8-bit two's complement hardware and of a Java `byte` after a cast. In C, overflow of signed `int` arithmetic is undefined, so C may not promise the wrap. Java's `int` does wrap silently. Python integers grow instead.
3. **WRONG as drawn: "one byte read as a number, a letter and a colour."** One byte is not a full colour; common screen colours use three. Say "a shade of grey". 100 is the number 100, the letter `d`, and `rgb(100, 100, 100)`.
4. **NARROW: "0.1 + 0.2 misses 0.3."** True for 64-bit floats. It misses by exactly one representable step. Do not teach "decimals are always wrong": 0.25 + 0.5 is exact, and 0.1 + 0.4 == 0.5 is true even though 0.1 and 0.4 are rounded.
5. **OK:** 100 = `01100100`; "a fixed number of bits must run out".

### Verified facts

- Two's complement: invert the bits and add one: https://www.cs.cornell.edu/~tomf/notes/cps104/twoscomp.html
- `byte` is −128 to 127; Java integer operators give no sign of overflow: https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html
- C: unsigned wraps, signed overflow is undefined: https://en.cppreference.com/w/c/language/operator_arithmetic and https://gcc.gnu.org/onlinedocs/gcc/Code-Gen-Options.html
- IEEE 754 double: 1 sign, 11 exponent, 52 stored fraction bits, 53 bits of precision, bias 1023, round to nearest with ties to even: https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html
- The exact stored value of 0.1, and why it prints as 0.1: https://docs.python.org/3/tutorial/floatingpoint.html
- UTF-8: ASCII is one byte, others two to four: https://www.rfc-editor.org/rfc/rfc3629.txt

### Lab spec (`m2.js`)

**State:** two 8-bit strings `a`, `b` (leftmost bit is worth 128, or −128 when signed), a view (unsigned or signed), and two decimals for the rounding panel. Start: `a = 01100100`, `b = 00000001`.
**Rules:** `flip`, `readByte`, `add`, `negate`, `double`, `sumCheck`. `carryOut` means the *unsigned* answer did not fit. `signedOverflow` means the *signed* answer did not fit (both inputs have one sign, the result the other). They are independent.
**Controls:** click a bit; place values shown above; +1; Add; signed/unsigned; Negate; decimals `a + b` compared with `c`.

| Input | Bits | Unsigned | Signed | Carry out | Signed overflow |
|---|---|---|---|---|---|
| 100 + 50 | 10010110 | 150 | −106 | no | yes |
| 127 + 1 | 10000000 | 128 | −128 | no | yes |
| 255 + 1 (= −1 + 1) | 00000000 | 0 | 0 | yes | no |
| −128 + −1 | 01111111 | 127 | 127 | yes | yes |

Negate 100: invert to `10011011`, add 1 → `10011100` = −100. Negating −128 gives −128 again.

| Typed | Actually stored |
|---|---|
| 0.1 | 0.1000000000000000055511151231257827021181583404541015625 |
| 0.3 | 0.299999999999999988897769753748434595763683319091796875 |
| 0.1 + 0.2 | 0.3000000000000000444089209850062616169452667236328125 |

**Missions**
1. From all zeros, switch on three bits to make 100. Done: `01100100`. Read it as a number, a letter and a grey.
2. Make +1 turn a positive signed number negative. Done: 127 + 1 → −128. Switch to unsigned: the same bits are 128, and correct.
3. Find an addition that carries out of the last place but is still correct when signed. Done: `11111111 + 00000001`, or any that sets `carryOut && !signedOverflow`.
4. Show that 0.1 + 0.2 is not 0.3, then find a sum of two fractions that is exact *and* whose inputs are stored exactly, such as 0.25 + 0.5.

**Admit:** real integers are usually 32 or 64 bits; what happens on overflow is the language's decision; zero, infinity and "not a number" use special patterns (`double()` throws for the last two); `sumCheck.steps` is for positive values only.

### Check questions

1. An 8-bit signed counter holds 100 and 50 is added. What does it hold? A) 150 B) 127 **C) −106** D) 0. *Why: 150 needs the pattern 10010110, whose first place is worth −128: −128 + 22 = −106.* (Step 3)
2. The byte `11111110` is read by two programs, one unsigned, one signed. They see: A) 254 and −126 **B) 254 and −2** C) 126 and −2 D) 254 and 254. *Why: unsigned it is 255 − 1; signed, −128 + 126.* (Step 2)
3. Which comparison is true with 64-bit floats? A) 0.1 + 0.7 == 0.8 B) 0.3 + 0.6 == 0.9 C) 0.2 + 0.7 == 0.9 **D) 0.5 + 0.125 == 0.625.** *Why: a half and an eighth are powers of two, so they fit exactly.* (Step 3)

---

## Module 3: gates to an adder

### Corrections to the plan

1. **NARROW: 3 + 1 = `100`.** Correct as 3-bit *unsigned*. After module 2 a sharp student will read `100` as −4 in signed 3-bit. Say "unsigned" or use 4 columns (`0100`).
2. **Gap: the goal includes "say what a flip-flop stores", but no teaching step covers it.** Add it to step 3 or cut it from the goal. The lab has a small flip-flop panel.
3. **NARROW: "chain adders → watch the carry travel."** The carry travels only when one is made and passed on. 2 + 1 has no carry at all; 3 + 1 has two. Start with 3 + 1.
4. **NARROW: "a gate is made of switches (transistors)."** Fine, but do not say one transistor is one gate. *(reasoning: common gates need several)*
5. **OK:** a full adder is two half adders plus an OR; "the CPU understands maths" as the misconception.

### Verified facts

- Half adder: sum = XOR, carry = AND. Full-adder truth table, and the ripple-carry chain: https://www.cl.cam.ac.uk/teaching/2122/DigElec/slides/comb_adders_20.pdf
- A D flip-flop changes state only on the clock's rising edge: https://people.ece.ubc.ca/~edc/2117.fall2021/lec2.pdf

### Lab spec (`m3.js`)

**State:** a circuit `{ inputs, gates: [{ id, type, in }], outputs: { sum, carry } }`, the input values, and `{ q, clk }` for the flip-flop. Start: the three columns of 3 + 1, `a = 011`, `b = 001`, with the rightmost column opened as an empty half-adder board.
**Rules:** gates AND, OR, XOR, NAND, NOR (two inputs), NOT (one). `evaluate` never throws: it returns `{ ok: false, error }` for a loop or a loose wire. `isAdder` tests every input row, so any correct wiring passes. `ripple` gives the columns; `rippleFrames` shows the sum at each gate step.
**Controls:** drag gates, wire them, toggle inputs, "Test every row", add a column, step the carry, clock button.

| Column (right to left) | a | b | carry in | sum | carry out |
|---|---|---|---|---|---|
| ones | 1 | 1 | 0 | 0 | 1 |
| twos | 1 | 0 | 1 | 0 | 1 |
| fours | 0 | 0 | 1 | 1 | 0 |

Sum shown at each gate step for 3 + 1: 000, 000, 010, 000, 000, **100** (5 steps). For 2 + 1 it settles in 2 steps; for 7 + 1 with four columns, 7.

**Missions**
1. Build a half adder with two gates. Done: `isAdder` true (XOR and AND). OR in place of XOR fails on the row 1, 1.
2. Extend it to three inputs. Done: `isAdder` true; the reference uses five gates.
3. Chain three columns and add 3 + 1. Done: `100`, two carries. Then find a sum with no carry, such as 2 + 1, and compare the steps.
4. Store a 1 in the flip-flop, then change D to 0 without losing it. Done: Q stays 1 until the next 0 → 1 of the clock.

**Admit:** every gate is given the same delay; real delays differ; the wrong values on the way are real, and are why a circuit waits for the clock; real CPUs usually use faster adders than this chain.

### Check questions

1. A full adder receives 1, 1 and carry in 1. Its outputs are: A) sum 0, carry 1 **B) sum 1, carry 1** C) sum 1, carry 0 D) sum 3, carry 0. *Why: three ones make 3, which is `11`.* (Step 2)
2. Three chained columns add 5 + 3. What do the three sum lights and the last carry show? A) 111, carry 0 B) 1000, carry 0 C) 100, carry 1 **D) 000, carry 1.** *Why: 8 needs a fourth place, and only the last carry holds it.* (Step 3)
3. A flip-flop holds 1. While its clock stays at 1, D changes to 0. Q is now: **A) 1** B) 0 C) both D) neither. *Why: it copies D only at the moment the clock goes from 0 to 1.* (flip-flop step, once added)

---

## Module 4: fetch, decode, execute

### Corrections to the plan

1. **NARROW: "fetch, decode, execute, repeat", one instruction at a time.** A correct model of the *result*. Real CPUs overlap instructions, which is module 5. Say so here, or module 5 seems to contradict this one.
2. **NARROW: misconception "the CPU runs my Python or Java directly."** Correct to correct it, but do not replace it with "Python is translated to machine code". Standard Python compiles to bytecode, and a program (the interpreter) carries it out. Java compiles to class files for a virtual machine, which may interpret them or compile them to native code.
3. **Clarify: the counter.** In this machine PC moves on during *fetch*, so while ADD (cell 1) runs, PC already shows 2. Teach this in the worked example; otherwise the trace looks wrong.
4. **OK:** instructions live in memory like data; altering a jump makes a loop.

### Verified facts

- Fetch, decode, execute, memory access, write-back as the basic loop: https://www.cs.cornell.edu/courses/cs3410/2018fa/schedule/slides/06-pipeline.pdf
- Python bytecode and its virtual machine: https://docs.python.org/3/glossary.html
- The Java virtual machine knows only class files, and may be interpreted or compiled: https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-1.html

### Lab spec (`m4.js`): the Tiny-16 machine *(model choice)*

**State:** 16 memory cells of 8 bits; PC; IR (the instruction just fetched); ACC (the one working register); phase; status; count.
**One instruction = one cell:** left 4 bits operation, right 4 bits an address or small number.

| Code | Instruction | Effect |
|---|---|---|
| 0 | HALT | stop |
| 1 | LOAD a | ACC = cell a |
| 2 | ADD a | ACC = ACC + cell a |
| 3 | SUB a | ACC = ACC − cell a |
| 4 | STORE a | cell a = ACC |
| 5 | JUMP a | PC = a |
| 6 | JZ a | if ACC is 0, PC = a |
| 7 | SET n | ACC = n (0 to 15) |

Codes 8 to 15 stop the machine with "illegal instruction". ACC keeps 8 bits, so 250 + 10 = 4 (module 2 again). PC wraps from 15 to 0.
**Phases** (`tick`): *fetch* IR = cell[PC], PC = PC + 1. *decode* splits IR. *execute* does the effect. `step` runs a whole instruction; `run(state, max)` returns the trace and `timedOut`. Always pass a limit.
**Controls:** edit a cell (text such as `ADD 14`, or a number), Tick, Step, Run (stops at 200 instructions), Reset. Show every cell both ways: number and instruction.

**Start = worked example:** 0 `LOAD 13`, 1 `ADD 14`, 2 `STORE 15`, 3 `HALT`; data 13 = 5, 14 = 3, 15 = 0.

| Cell run | Instruction | IR (hex) | PC after | ACC after | Memory |
|---|---|---|---|---|---|
| start | | | 0 | 0 | |
| 0 | LOAD 13 | 1D | 1 | 5 | |
| 1 | ADD 14 | 2E | 2 | 8 | |
| 2 | STORE 15 | 4F | 3 | 8 | cell 15 = 8 |
| 3 | HALT | 00 | 4 | 8 | |

`PROGRAMS.multiply` computes 4 × 3 by adding 4 three times: 24 instructions, cell 12 = 12.

**Missions**
1. Step the worked example, predicting PC and ACC before each step. Done: cell 15 = 8, halted.
2. Change only cell 3 to make a loop in which the answer grows. Done: `JUMP 1`; stores 8, 11, 14, 17... (`JUMP 0` loops too, but stores 8 every time: ask why.)
3. Load the multiply program and make it compute 6 × 7. Done: cells 13 = 6, 14 = 7; cell 12 = 42, halted.
4. Make the program overwrite one of its own instructions. Done: cell 2 `STORE 3`, cell 13 = 77, cell 14 = 3. ACC = 80, which *is* `JUMP 0`, so the machine loops instead of halting.

**Admit:** one register, 16 cells and one-cell instructions are teaching sizes; reset sets ACC to 0; operating systems normally stop programs from writing over their own instructions.

### Check questions

1. Cells: 0 `LOAD 13`, 1 `SUB 14`, 2 `STORE 13`, 3 `HALT`. The machine has just *fetched* `SUB 14`. PC shows: A) 0 B) 1 **C) 2** D) 14. *Why: PC moves on during fetch, before the instruction runs.* (Step 2)
2. The worked program has cell 13 = 10, cell 14 = 4, and cell 3 changed to `JUMP 1`. What is the third value stored in cell 15? A) 14 B) 18 **C) 22** D) 42. *Why: LOAD is skipped after the first pass, so each pass adds 4: 14, 18, 22.* (Step 3)
3. A cell contains 46. Is it the number 46 or `ADD 14`? A) A number B) An instruction **C) It depends on whether it is fetched or loaded** D) The cell has a label that says which. *Why: 46 is `0010 1110`, the same bits either way.* (Step 1)

---

## Module 5: pipelines and cores

### Corrections to the plan

1. **WRONG: "turn forwarding on → stalls disappear."** Not all of them. A value loaded from memory is not ready for the very next instruction, so one stall stays even with forwarding. Reordering removes that one. Lab text: "forwarding removes most stalls; reordering can remove the rest".
2. **NARROW: "20 cycles one by one, 8 overlapped."** Correct for 4 *independent* instructions on 5 stages. With dependences it is 9 or 14 (below). Also say that each single instruction still takes 5 cycles; pipelining gets more finished per unit of time, not each one sooner.
3. **NARROW: the waakye line.** Four servers beat one person when many customers are queuing. For a single customer the line is no faster. The hook has four people and the example has five stages: point this out, or use five.
4. **NARROW: "80% parallel on 4 cores is only 2.5× faster."** Correct, with no extra cost for sharing the work. It is an upper bound. The ceiling with any number of cores is 5×.
5. **Trap for the lab builder: textbooks disagree on stalls without forwarding.** If registers are written in the first half of a cycle and read in the second, a result needed by the next instruction costs **2** stalls (Cornell CS 3410). Without that rule it costs 3 (the Cornell ECE 2300 handout stalls for that case too). We use 2. State the rule on screen.
6. **Gap:** control hazards (branches) are not in the lab. Mention them in one sentence.

### Verified facts

- First-half write and second-half read; 2 stalls without forwarding; 1 for load then use; branches in this design decided in EX, costing 2 cycles when taken: https://www.cs.cornell.edu/courses/cs3410/2018fa/schedule/slides/06-pipeline.pdf
- The variant that also stalls on write-back: https://web.csl.cornell.edu/courses/ece2300/handouts/ece2300-T12-pipe-proc-5stage.pdf
- Load-use detection and its one-cycle stall (Patterson & Hennessy slides): https://cseweb.ucsd.edu/classes/fa12/cse141/pdf/05/07_Elsevier_pipeline.ppt.pdf
- Amdahl's law, and its assumption of perfect speedup on the parallel part: https://www.cs.uaf.edu/2010/fall/cs441/lecture/11_02_analysis.html
- Its maximum: https://web.engr.oregonstate.edu/~mjb/cs575/Handouts/speedups.and.amdahls.law.4pp.pdf

### Lab spec (`m5.js`)

**State:** a program (list of instructions), an order, `forwarding`, and for the second panel the parallel share and core count. Start: `PROGRAMS.independent`, forwarding off.
**Rules:** stages IF ID EX MEM WB, one cycle each, in order, one new instruction per cycle.
- No forwarding: a reader may be in ID in the same cycle its producer is in WB, never earlier.
- Forwarding: an arithmetic result is ready for the next EX. A loaded value is ready one cycle later.
- A STORE needs its value at EX, like any other reader. *(model choice)*
- Cycles = instructions + 4 + stalls. In `grid`, `id*` is waiting in decode and `if*` is held in fetch behind it. Each stall is counted once, on the instruction that waits in ID.
- `safeOrder(program, order)` rejects an order that would change a result.

**Controls:** choose a program, drag to reorder (refused if unsafe, with the reason), forwarding on/off, step by cycle; sliders for parallel share and cores.

| Program | Instructions | No forwarding | Forwarding | One by one |
|---|---|---|---|---|
| independent | 4 | 8 cycles, 0 stalls | 8, 0 | 20 |
| chain (LOAD, ADD, SUB, STORE) | 4 | 14, 6 | 9, 1 | 20 |
| twoSums (a = b + e; c = b + f) | 7 | 19, 8 | 13, 2 | 35 |
| twoSums, order 0 1 4 2 3 5 6 | 7 | not needed | 11, 0 | 35 |

Chain with forwarding:

| | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|
| LOAD r1, A | IF | ID | EX | MEM | WB | | | | |
| ADD r2, r1, r9 | | IF | id* | ID | EX | MEM | WB | | |
| SUB r3, r2, r9 | | | IF | if* | ID | EX | MEM | WB | |
| STORE r3, B | | | | | IF | ID | EX | MEM | WB |

Speedup for 80% parallel: 1 core 1; 2 → 1.67; 4 → 2.5; 8 → 3.33; 16 → 4; 32 → 4.44; never 5.
CPU time = instructions × CPI ÷ clock rate: 6 billion instructions take 4 s at 3 GHz with CPI 2, but 3 s at 2 GHz with CPI 1.

**Missions**
1. Run the worked example. Done: 8 cycles against 20.
2. Switch to the chain and turn forwarding on. Done: 14 → 9. Find the one stall that stays, and say why.
3. With forwarding on, reorder twoSums until no stall is left. Done: 11 cycles, 0 stalls, `safeOrder` true (12 of the 52 safe orders do it).
4. For 80% parallel work, find the fewest cores that reach 4×, then try to reach 5×. Done: 16 cores (15 are not enough); 5× is impossible.

**Admit:** no branches, every memory access takes one cycle, every operation takes one cycle; real CPUs start several instructions per cycle and reorder them in hardware; Amdahl ignores the cost of splitting and sharing the work.

### Check questions

1. Six independent instructions run on a 5-stage pipeline. How many cycles? A) 6 **B) 10** C) 11 D) 30. *Why: 5 for the first, then one more for each of the other five.* (Step 1)
2. With forwarding on, a LOAD is followed at once by an ADD that uses the loaded value. The two together take: A) 6 cycles **B) 7 cycles** C) 8 cycles D) 10 cycles. *Why: 6 with no wait, plus the one stall forwarding cannot remove.* (Step 2)
3. A job is 90% parallel. A lab has 8 cores and is offered 800. The best speedup it can hope for goes from about: A) 8× to 800× B) 7.2× to 720× **C) 4.7× to just under 10×** D) 4.7× to 470×. *Why: the 10% that cannot be shared sets a ceiling of 10×.* (Step 3)

---

## Module 6: memory and cache

### Corrections to the plan

1. **NARROW: "1 ns hit, 10% misses, 100 ns penalty: average 11 ns."** Correct when the penalty is the *extra* time on top of the hit time. If 100 ns were the whole time of a miss, the answer would be 10.9 ns. Write "an extra 100 ns".
2. **WRONG as a general rule: "change the block size → the hit rate jumps or collapses."** At a fixed cache size, bigger blocks help the row walk (0%, 75%, 87.5%, 93.75% for 4, 16, 32, 64 bytes). They do nothing for the column walk until a block spans two rows.
3. **NARROW: "rows vs columns → collapses."** It collapses only when the cache cannot hold one block from every row of the array. If the array fits, both walks hit 75%. It also assumes the language stores 2-D arrays row by row, as C does.
4. **Clarify: a hit rate hides a lot.** 97% to 99% hits halves the average time (4 → 2 cycles). Teach the *miss* rate.
5. **OK:** the trader analogy. Add that the trader carries several items at once from the store: that is the block.

### Verified facts

- Hit time, miss penalty as additional time, and 97% against 99%: https://www.cs.cmu.edu/afs/cs/academic/class/15213-s12/www/lectures/11-cache-memories-1up.pdf
- Row walk 25% misses, column walk 100% (4-byte numbers, 16-byte blocks): https://courses.grainger.illinois.edu/cs232/sp2009/lectures/X18.pdf

### Lab spec (`m6.js`)

**State:** cache `{ size, block, ways }`, an access pattern, a position in it. Start: 64-byte cache, 16-byte blocks, 1 way (4 lines); pattern `same`.
**Rules:** block number = address ÷ block size, rounded down; set = block number mod sets; a full set throws out the block used longest ago. Reads only; the cache starts empty. Array: 8 × 8 numbers of 4 bytes, row by row from address 0 (256 bytes). Average time = 1 + miss rate × 100 ns.
**Controls:** pattern (same number 10 times, rows, columns, two arrays), cache size, block size, ways, step, run. Show the array and the cache side by side, and the live hit rate.
Example: address 100 is block 6, offset 4, set 2, tag 1.

| Pattern | 64 B, 1 way | 64 B, 2 ways | 128 B, 1 way | 256 B, 1 way |
|---|---|---|---|---|
| same number 10 times | 9/10 hits, 11 ns | same | same | same |
| rows | 48/64, 26 ns | 48/64, 26 | 48/64, 26 | 48/64, 26 |
| columns | 0/64, 101 ns | 0/64, 101 | 0/64, 101 | 48/64, 26 |
| two arrays, 64 B apart | 0/16, 101 ns | 12/16, 26 | 12/16, 26 | 12/16, 26 |

| Block size (64 B, 1 way) | rows | columns |
|---|---|---|
| 4 B | 0%, 101 ns | 0%, 101 ns |
| 16 B | 75%, 26 ns | 0%, 101 ns |
| 32 B | 87.5%, 13.5 ns | 0%, 101 ns |
| 64 B | 93.75%, 7.25 ns | 50%, 51 ns |

**Missions**
1. Read one number ten times. Done: 1 miss in 10, 11 ns: the worked example, live.
2. Predict, then run, rows and columns. Done: 26 ns against 101 ns for the same 64 numbers.
3. Bring the column walk down to 26 ns without changing the pattern. Done: 256-byte cache (or 128 bytes with 8 ways). Then keep the small cache and swap the loops: same result, no cost.
4. Two arrays read in turn never hit. Fix it without a bigger cache. Done: 2 ways, 0 → 12 of 16.

**Admit:** one level instead of three; tiny sizes; reads only; no guessing ahead by the hardware, which in real machines hides part of the cost of misses; 1 ns and 100 ns are round numbers; the penalty is kept at 100 ns even for bigger blocks, which really take longer to fetch.

### Check questions

1. A hit takes 2 ns, 5% of reads miss, and a miss costs an extra 80 ns. The average is: A) 4 ns B) 5.9 ns **C) 6 ns** D) 82 ns. *Why: 2 + 0.05 × 80.* (Step 3)
2. A program reads 8-byte numbers one after another. Blocks are 32 bytes. The hit rate is about: A) 25% B) 50% **C) 75%** D) 87.5%. *Why: each block brings four numbers, so one miss, then three hits.* (Step 2)
3. The column walk on the 64-byte cache never hits. Which change helps most? A) Blocks of 4 bytes B) 4 ways, same size C) Blocks of 32 bytes **D) Swap the two loops.** *Why: the first three still give 0%; walking by rows uses all of each block, 75%.* (Step 2)

---

## Module 7: input, output, interrupts

### Corrections to the plan

1. **WRONG: polling → interrupts → DMA as one ladder.** They answer two separate questions. *How does the CPU find out?* Polling or interrupts. *Who moves the data?* The CPU or a DMA engine. DMA normally ends with an interrupt; it does not replace it. Keep the three steps, but introduce the third as a new question.
2. **WRONG as a general rule: "switch polling → interrupts → DMA → CPU time wasted on waiting shrinks."** Going from interrupts to DMA saves *copying*, not waiting. For one key press DMA costs the CPU more than a plain interrupt (7 against 5.1 µs in our model). For a very fast device polling beats interrupts.
3. **NARROW: misconception "the CPU keeps checking the keyboard."** The CPU does not, but on USB something does: the USB controller hardware asks the keyboard on a fixed schedule, then interrupts the CPU. A "USB interrupt transfer" is a poll by the host. A student who looks this up will think the lesson is wrong unless it is said.
4. **NARROW: polling "wastes" the CPU.** Non-stop polling does. Checking 1000 times a second at 1 µs each costs 0.1%.
5. **Gap: the goal includes "describe a system call", but no teaching step does.** Add it: the program asks through a trap, the CPU switches to kernel mode, the kernel does the work and returns. An interrupt enters the kernel the same way, but a device causes it, not the program.
6. **OK:** the key-press worked example, for polling and interrupts. Use the disk block for DMA.

### Verified facts

- Polling, interrupts, when interrupts are worse, livelock, copying by the CPU, DMA and its final interrupt: https://pages.cs.wisc.edu/~remzi/OSTEP/file-devices.pdf
- System calls, traps, user and kernel mode: https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-mechanisms.pdf and https://man7.org/linux/man-pages/man2/intro.2.html
- USB keyboards wait for the host controller to poll them: https://learn.microsoft.com/en-us/windows-hardware/drivers/usbcon/how-to-send-a-usb-interrupt-transfer--uwp-app-
- USB polling interval, and DMA by host controllers: https://docs.kernel.org/driver-api/usb/usb.html
- Keyboard driver → input core → handler: https://docs.kernel.org/input/input.html (the page gives the layers; the step order in `KEY_PATH` is our reading of them)
- Linux networking starts with an interrupt, then polls with interrupts masked: https://docs.kernel.org/networking/napi.html
- A driver learns that DMA is done from the interrupt: https://docs.kernel.org/core-api/dma-api-howto.html

### Lab spec (`m7.js`)

**State:** a device `{ wait, words }`, a method, and the costs. Start: `DEVICES.key`, `polling`.
**Rules:** one input request, times in nanoseconds. Costs *(model choice, round numbers, not measurements)*: interrupt, including both program switches, 5,000; CPU copies one 4-byte word, 100; DMA setup 2,000; DMA moves a word, 10.

CPU time used by one request:
- polling, CPU copies: wait + words × 100
- interrupt, CPU copies: 5,000 + words × 100
- interrupt, DMA: 2,000 + 5,000
- polling, DMA: 2,000 + wait + words × 10

`request()` returns `bars` for three lanes (cpu, device, dma), plus `elapsed`, `cpu`, `wasted` (asking), `free` and `cpuShare`.
**Controls:** device, method (show the fourth, `dmaPolling`, only in mission 4), a data-size slider, play. The waits differ by a factor of over 30,000, so each device needs its own time scale, labelled.

| CPU time used | Polling | Interrupts | DMA + interrupt | DMA + polling |
|---|---|---|---|---|
| One key (waits 100 ms, 1 word) | 100,000.1 µs | 5.1 µs | 7 µs | 100,002.01 µs |
| Disk block (8 ms, 1024 words) | 8,102.4 µs | 107.4 µs | 7 µs | 8,012.24 µs |
| Very fast device (3 µs, 100 words) | 13 µs | 15 µs | 7 µs | 6 µs |

Time until the data is ready, very fast device: 13, 18, 11 and 6 µs.

**Missions**
1. One key press: go from polling to interrupts. Done: 100 ms of CPU time → 5.1 µs.
2. One disk block: find what is still keeping the CPU busy after switching to interrupts, and remove it. Done: copying, 102.4 of 107.4 µs; DMA brings it to 7 µs.
3. Slide the data size to find the smallest transfer for which DMA costs the CPU less than copying. Done: 21 words, 84 bytes (20 is a tie).
4. Choose the very fast device and find a case where polling beats interrupts. Done: 13 against 15 µs, or with DMA, 6 against 7.

**Admit:** one request at a time; the program always has something else to run while it waits; costs are invented round numbers; switching away for only 3 µs is rarely worthwhile, which is the point of mission 4; real systems mix methods, polling for a moment and then falling back to interrupts.

**Interrupt flood (one-line extra):** at 5 µs each, 200,000 interrupts a second fill a whole CPU, so no program runs.

### Check questions

1. A device answers in 1 µs with one word. An interrupt costs 5 µs in all. Which uses less CPU time? **A) Polling** B) Interrupts C) They are equal D) Polling is never better. *Why: 1.1 µs of asking and copying against 5.1 µs.* (Step 2)
2. A network card interrupts 100,000 times a second at 5 µs each. How much of one CPU goes on interrupts? A) 0.5% B) 5% **C) 50%** D) None, interrupts are free. *Why: 100,000 × 5 µs = 0.5 s in every second.* (Step 2)
3. A sensor sends 10 words at a time. Using the lab's costs, a student replaces "interrupt, CPU copies" with "interrupt, DMA". CPU time per transfer: A) falls to zero B) falls from 6 to 2 µs C) stays the same **D) rises from 6 to 7 µs.** *Why: setting up DMA costs 2 µs to save 1 µs of copying, and the interrupt is still there.* (Step 3)
