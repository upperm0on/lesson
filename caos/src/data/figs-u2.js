// Figure registry for Unit 2 (cpu, pipeline). Photos are in photos.js.
const f = (draw, alt, caption) => ({ kind: 'svg', draw, alt, caption });
export const FIGS = {
  'cpu-recipe': f('cpuRecipe', 'A recipe card with four numbered lines and a marker on line 2.', 'The recipe never moves. Only the marker does.'),
  'cpu-one-line': f('cpuOneLine', 'One line of C, c = a + b, beside three instructions: LOAD 13, ADD 14, STORE 15.', 'One line that you write can become several instructions, because each instruction does one small thing.'),
  'cpu-memory': f('cpuMemory', 'Memory cells 0 to 3 hold 29, 46, 79 and 0; cells 13 to 15 hold 5, 3 and 0. The number 46 is split into 0010 and 1110, meaning ADD and 14.', 'Memory holds only numbers. 46 is `ADD 14` when the CPU fetches it as an instruction, and forty-six when an instruction loads it as data.'),
  'cpu-machine': f('cpuMachine', 'A CPU box with three registers, PC, IR and ACC, plus control and ALU, joined to a column of memory cells. PC holds 1 and points at cell 1.', 'The machine just after it has run `LOAD 13`. IR still shows that instruction, ACC holds 5, and PC already names the next cell to fetch.'),
  'cpu-cycle': f('cpuCycle', 'Three boxes in a loop. Fetch: IR becomes 46 and PC goes from 1 to 2. Decode: ADD, cell 14. Execute: ACC goes from 5 to 8.', 'One turn of the cycle for one instruction. PC changes in the first box, long before the adding is done.'),
  'cpu-loop': f('cpuLoop', 'Two copies of the same program. The first ends in HALT. The second ends in JUMP 1, with an arrow back to cell 1.', 'Changing one cell turns a straight program into a loop. The jump only writes a new number into PC.'),
  'cpu-start': f('cpuStart', 'Program cells 0 to 3, data cells 13 to 15 holding 5, 3 and 0, and a CPU with PC 0 and ACC 0.', 'Everything the machine knows before the first instruction.'),
  'cpu-translate': f('cpuTranslate', 'C becomes machine code. Python becomes bytecode run by an interpreter. Java becomes class files run by a virtual machine. All three end at the CPU.', 'Three routes to the same CPU, which only ever runs machine code.'),
  'cpu-stack': f('cpuStack', 'Five snapshots of a stack: main; main and pay; main, pay and fee; main and pay; main. A line marked SP stays at the top.', 'The stack grows with each call and shrinks with each return. Each frame remembers where to go back to.'),
  'cpu-formats': f('cpuFormats', 'Bit layouts: Tiny-16 uses 4 and 4 bits, a RISC-V add uses 32 bits in six fields, x86 instructions vary from 1 to 15 bytes.', 'An instruction is always some bits for “what” and some for “with which”. Machines differ in how they lay them out.'),

  'pipeline-queue': f('pipeQueue', 'Four servers, each with one dish, and four customers moving along the line.', 'Four customers are being served at the same moment, each at a different pot.'),
  'pipeline-serving': f('pipeServing', 'Two time charts for four customers. One person serving finishes at 160 seconds; four people in a line finish at 70 seconds.', 'Each customer still takes 40 seconds. The line wins because customers overlap.'),
  'pipeline-stages': f('pipeStages', 'Five stages, IF, ID, EX, MEM and WB, each with its job and a different instruction in it.', 'In cycle 5 the first instruction is finishing while the fifth is being fetched.'),
  'pipeline-hazard': f('pipeHazard', 'Three charts of LOAD followed by ADD. Without forwarding there are two waits, with forwarding one wait, and with another instruction in between none.', 'The last two charts both end at cycle 7, but the last one got three instructions done instead of two.'),
  'pipeline-time': f('pipeTime', 'CPU A at 3 GHz with CPI 2 takes 4 seconds. CPU B at 2 GHz with CPI 1 takes 3 seconds.', 'The CPU with the slower clock finishes first, because it wastes fewer cycles.'),
  'pipeline-amdahl': f('pipeAmdahl', 'Bars for 1, 2, 4, 16 and unlimited teachers. A 20-minute part stays the same in every bar while the 80-minute part shrinks.', 'More teachers shrink only the green part. The orange 20 minutes never gets shorter.'),
  'pipeline-worked': f('pipeWorked', 'Four instructions one by one fill 20 cycles. Overlapped, they fill 8.', 'Both charts contain the same 20 squares of work. Overlapping packs them into 8 columns.'),
  'pipeline-branch': f('pipeBranch', 'A branch is decided at the end of cycle 3. Two instructions fetched after it are thrown away and the right one starts in cycle 4.', 'In this design, going the way the CPU did not guess costs two cycles.'),
  'pipeline-cores': f('pipeCores', 'Four cores, each with its own cache, above one shared cache and main memory.', 'Each core is a complete CPU with its own small cache. They share the larger cache and the memory.'),
  'pipeline-coherence': f('pipeCoherence', 'Core 1 writes 7. Without coherence core 2 still has the old value 5; with coherence its copy is removed.', 'Two cores, two copies of one variable. Coherence hardware stops the old copy from being used.'),
  'pipeline-simd': f('pipeSimd', 'Four separate additions beside one SIMD instruction that adds four pairs at once.', 'The same four sums, asked for with one instruction instead of four.'),
};
