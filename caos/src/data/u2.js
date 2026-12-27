// Unit 2: Inside the CPU. Modules 4 (cpu) and 5 (pipeline).
export const U2 = [
  {
    id: 'cpu', part: 'u2', minutes: 45,
    title: 'Fetch, decode, execute',
    short: 'Step through a tiny program and see what a CPU does with each instruction.',
    bigIdea: 'A program is a list of numbered instructions kept in memory. The CPU ==fetches== one, ==decodes== it, ==executes== it, and does the same again until it is told to stop.',
    teach: {
      recall: 'You built an adder from gates, and a flip-flop that remembers one bit. The adder can add, but it cannot decide *what* to add or *when*. Something has to give it orders.',
      hook: {
        q: 'A cook follows a recipe one line at a time. What is the CPU’s recipe, and how does it keep its place?',
        story: [
          'Suppose the cook in the picture is teaching you tuo zaafi, and you have written her steps down as a recipe. You read one line, do it, and move to the next. If someone calls you away, you need only two things to carry on: the recipe, and the number of the line you had reached.',
          'A CPU works from a list as well. It has no understanding of the dish. So where is its list kept, what does one line look like, and what plays the part of your place in it? The three steps below answer those in turn.',
        ],
        fig: 'm4-cook',
      },
      steps: [
        {
          h: 'The recipe is stored in memory, as numbers',
          t: [
            'You met memory in module 1. Think of it as a row of numbered boxes, each holding one number. We call a box a **cell**, and its number is its **address**. Your data is kept there. The surprise is that the program is kept there too, also as numbers.',
            { t: 'Each line of the program is one small order, called an **instruction**. An instruction does very little: copy a number into the CPU, add one, copy a number back. So a single line that you write in a language such as C usually becomes several instructions.', fig: 'cpu-one-line' },
            'We will use a teaching machine called **Tiny-16**, invented for this course. It has 16 cells, and each instruction fits in one 8-bit cell. The left 4 bits say *what to do* and the right 4 bits say *which cell to use*. The code for ADD is 2, so `ADD 14` is `0010 1110`, which is the number 46. Nothing in the cell says whether 46 is an instruction or a price in cedis. It is an instruction only if the CPU fetches it as one.',
          ],
          fig: 'cpu-memory',
          ask: { q: 'The code for LOAD is 1. What number is stored for `LOAD 13`?', a: 'The left half is 1, which is `0001`. The right half is 13, which is `1101`. Together `0001 1101` is 16 + 13 = **29**. The left half counts sixteens, because it sits four places to the left.' },
        },
        {
          h: 'A counter marks the next instruction',
          t: [
            'The CPU cannot work on numbers while they sit in memory. It copies them into a few tiny storage places of its own, called **registers**, made from the flip-flops of module 3. Tiny-16 has three that matter to us.',
            { t: 'The first does the job of your place in the recipe. It holds the address of the next instruction, and it is called the **program counter**, or **PC**. The second holds the instruction being worked on now: the **instruction register**, **IR**. The third holds the number being worked on: the **accumulator**, **ACC**. When the machine adds, the answer lands in ACC.', fig: 'cpu-recipe' },
            'The comparison with the recipe stops in one place. A person moves the marker on *after* finishing a line. This CPU moves PC on *as soon as it has copied the instruction*, before doing it. So while the instruction from cell 1 is being carried out, PC already says 2. Remember that, or the numbers in the lab will look wrong.',
          ],
          fig: 'cpu-machine',
          ask: { q: 'You stop the machine in the middle of an instruction. PC shows 7, and no jump is involved. Which cell did the current instruction come from?', a: '**Cell 6.** PC was 6 when the instruction was copied, and it moved to 7 straight away. PC always names the *next* cell, not the current one.' },
        },
        {
          h: 'Fetch, decode, execute, and round again',
          t: [
            { t: 'Now put the pieces together. **Fetch**: copy the cell that PC names into IR, and add 1 to PC. **Decode**: split the instruction into what to do and which cell to use. **Execute**: do it. Then fetch again. This loop is the **fetch–decode–execute cycle**, and it is all the machine ever does.', fig: 'cpu-cycle' },
            'An instruction may also change PC itself. `JUMP 1` puts 1 into PC, so the next fetch comes from cell 1 again. That is how a loop in your program works. An `if` works the same way, with a jump that happens only when some condition is true, such as ACC being 0.',
            'So the answer to our question is: the recipe is a list of numbers in memory, and the place is kept by PC. One warning for the next module. Real CPUs start one instruction before the last has finished. The *results* are the same as if they had gone strictly one at a time, which is why this simple picture is the right one to learn first.',
          ],
          fig: 'cpu-loop',
          ask: { q: 'Which part of the cycle would go wrong if PC did not move on during fetch?', a: 'The next fetch. Every step would work once, but then the machine would fetch the same cell again, and again. The program would be stuck on its first instruction for ever.' },
        },
      ],
      worked: {
        title: 'Run LOAD, ADD, STORE on paper',
        problem: 'Work out `c = a + b` with a = 5 and b = 3. The program is in cells 0 to 3 and the data in cells 13 to 15. We write down PC, ACC and memory after every instruction.',
        fig: 'cpu-start',
        steps: [
          { do: 'Start: PC = 0, ACC = 0, cell 15 = 0', why: 'Before anything runs, PC names cell 0. That is where the first instruction will come from.' },
          { do: '`LOAD 13`: PC = 1, ACC = 5', why: 'Fetch copies cell 0 into IR and moves PC to 1. Execute copies the number in cell 13 into ACC. Cell 13 still holds 5, because loading makes a copy.' },
          { do: '`ADD 14`, fetched: IR = 46, PC = 2, ACC = 5', why: 'I stop halfway on purpose. PC already says 2, but nothing has been added yet, so ACC is still 5.' },
          { do: '`ADD 14`, executed: PC = 2, ACC = 5 + 3 = 8', why: 'Cell 14 holds 3. The adder from module 3 adds it to ACC, and the answer replaces the 5.' },
          { do: '`STORE 15`: PC = 3, ACC = 8, cell 15 = 8', why: 'Storing also makes a copy, this time from ACC to memory. This is the only instruction here that changes memory.' },
          { do: '`HALT`: PC = 4, the machine stops', why: 'PC moved on during fetch, as it always does, so it ends at 4. Without HALT the machine would go on and treat cell 4 as an instruction.' },
        ],
        answer: 'Cell 15 holds 8. Four instructions ran, and PC finished at 4.',
      },
      remember: 'Program and data are both numbers in memory. **PC names the next instruction**, and it moves on during fetch. Change PC and you change what happens next.',
    },
    lab: {
      component: 'cpu', medium: '2d', title: 'The Tiny-16 machine',
      intro: 'This is the worked example, in a machine you can step. Change what is in memory and notice how PC and ACC follow. Tiny-16 is a teaching model, not a real CPU.',
      task: 'Run the program, then change it, one mission at a time.',
      goal: 'Finish all four missions.',
      data: { limit: 200 },
    },
    name: {
      misconception: {
        think: '“The CPU runs my Python or Java directly.”',
        fact: 'A CPU runs only its own machine code. C is usually translated into it before you run the program. Standard Python is translated to **bytecode**, and another program, the interpreter, carries that out. Java becomes class files for a virtual machine, which may interpret them or compile them to machine code.',
      },
      terms: [
        { term: 'Instruction set architecture (ISA)', kid: 'The full list of orders one kind of CPU understands.', pro: 'The interface between software and a processor: its instructions, registers, memory addressing and their exact effects. x86-64, ARM and RISC-V are examples.' },
        { term: 'Machine code', kid: 'A program written as the numbers a CPU can run.', pro: 'Instructions in their binary encoding. Assembly language is the readable form of the same instructions, such as ADD 14 for 46.' },
        { term: 'Opcode and operand', kid: 'The “what to do” and the “what to do it to”.', pro: 'The opcode is the field that selects the operation. Operands are the values, registers or addresses it uses.' },
        { term: 'Register', kid: 'A tiny storage place inside the CPU.', pro: 'A small, very fast store in the processor core, named by instructions directly. A 64-bit CPU has general registers of 64 bits.' },
        { term: 'Program counter (PC)', kid: 'The CPU’s place in the program.', pro: 'The register holding the address of the next instruction to fetch. Jumps, calls and returns work by changing it. Called the instruction pointer on x86.' },
        { term: 'Fetch–decode–execute cycle', kid: 'Get the order, work out what it means, do it, repeat.', pro: 'The basic loop of a processor. A pipelined CPU overlaps the cycles of several instructions but keeps the same results.' },
        { term: 'Von Neumann machine', kid: 'A computer that keeps its program in the same memory as its data.', pro: 'The stored-program design described in 1945: a control unit, an arithmetic unit, input, output and one memory for both instructions and data.' },
        { term: 'Stack', kid: 'A pile of notes about unfinished functions. The newest is on top.', pro: 'A last-in, first-out region of memory holding call frames: return addresses, saved registers and local variables.' },
        { term: 'Stack pointer (SP)', kid: 'The marker for the top of that pile.', pro: 'The register holding the address of the current top of the stack. On most machines the stack grows towards lower addresses.' },
      ],
      body: [
        { t: '**What a real one looks like.** Control, registers and ALU are all inside the small blue rectangle, together with a cache, which is the subject of module 6. This is an x86 processor from around 2000. It has more registers than Tiny-16 and many more instructions, but it too fetches from the address in its program counter, decodes and executes.', fig: 'm4-cpu' },
        { t: '**From your language to the CPU.** A **compiler** translates a whole program ahead of time. For C the result is machine code for one kind of CPU, which is why a program built for an Intel laptop does not run directly on an ARM phone. Python and Java take a detour through a form that no ordinary CPU runs, and a program on your computer deals with it from there. Whatever the route, the thing that finally executes is machine code.', fig: 'cpu-translate' },
        { t: '**Function calls and the stack.** When `main` calls `pay`, the CPU jumps to `pay`. But how does it get back? It must save the **return address**, the place in `main` to continue from. If `pay` then calls `fee`, a second one is needed. They are finished in reverse order, so they are kept in a pile: the **stack**. Each unfinished function has a **frame** on it, with its return address and its local variables. A call adds a frame, a return removes the top one, and the **stack pointer** marks the top. Some CPUs, such as RISC-V and ARM, first put the return address in a register, and the function saves it on the stack if it makes a call of its own. Tiny-16 has no stack.', fig: 'cpu-stack' },
        { t: '**Instruction formats, RISC and CISC.** Every instruction set must decide how to share out its bits. **RISC** designs, such as RISC-V and ARM, keep instructions simple and regular, and only loads and stores touch memory. A basic RISC-V instruction is always 32 bits. **CISC** designs, such as x86, have instructions of many lengths, and one of them may read memory and add in a single go. The line between them is less sharp than it was: modern x86 chips split complex instructions into simpler internal steps before running them.', fig: 'cpu-formats' },
      ],
      takeaway: 'A CPU repeats one small cycle: fetch, decode, execute. Everything a program does, including loops, decisions and function calls, comes from ordinary instructions and changes to the program counter.',
    },
    check: [
      {
        q: 'A program has cell 0 `LOAD 13`, cell 1 `SUB 14`, cell 2 `STORE 13` and cell 3 `HALT`. The machine has just *fetched* `SUB 14` and has not executed it yet. What does PC show?',
        options: ['1', '2', '13', '14'], answer: 1, back: 2,
        why: '`SUB 14` came from cell 1, and PC moved on to 2 as part of the fetch. It is tempting to say 1, because that is where the current instruction lives, but PC names the next one. The 14 is the cell to subtract, not a place in the program.',
      },
      {
        q: 'Take the program from the worked example. Put 10 in cell 13 and 4 in cell 14, and change cell 3 to `JUMP 1`. What is the **third** value stored in cell 15?',
        options: ['14', '18', '22', '42'], answer: 2, back: 3,
        why: 'The jump goes to cell 1, so LOAD runs only once. Each pass adds 4 to what is already in ACC: 14, then 18, then 22. You would get 14 every time if the jump went to cell 0, because LOAD would put 10 back.',
      },
      {
        q: 'You look into a cell and find 46. Is it the number forty-six or the instruction `ADD 14`?',
        options: ['The number, because memory stores data', 'The instruction, because 46 is the code for `ADD 14`', 'The cell carries a label that says which it is', 'It depends on whether the CPU fetches it or an instruction loads it'], answer: 3, back: 1,
        why: 'Both are the bits `0010 1110`, and the cell has no label. If PC points at it, it runs as `ADD 14`. If a LOAD copies it, it is the number 46. Mission 4 in the lab turns a result into an instruction in just this way.',
      },
    ],
    sources: ['patterson2020', 'bryant2015', 'vonneumann1993', 'backus1978', 'patterson1980', 'riscvSpec', 'godbolt', 'weaver2023'],
    live: { query: 'instruction set architecture RISC-V processor', label: 'Instruction sets and processors' },
    proposal: {
      field: 'cpu',
      prompt: 'Build a tiny CPU. Write `run(memory)` with a list of 16 numbers, PC and ACC, and a loop that fetches, decodes and executes. Use the adder from module 3 for ADD. **Test:** start with 29, 46, 79, 0 in cells 0 to 3, and 5, 3, 0 in cells 13 to 15. It must halt with cell 15 = 8 and PC = 4. Then change cell 3 to 81 (`JUMP 1`) and stop after 12 instructions: cell 15 must be 17.',
    },
  },

  {
    id: 'pipeline', part: 'u2', minutes: 50,
    title: 'Making it faster: pipelines and cores',
    short: 'Overlap instructions, find out why some must wait, and see why more cores stop helping.',
    bigIdea: 'A CPU gets more done by ==overlapping== instructions and by ==sharing work== between cores. Both stop helping where one piece of work must wait for another.',
    teach: {
      recall: 'The CPU fetches, decodes and executes. We ran one instruction completely before starting the next, and promised that real CPUs do not wait like that.',
      hook: {
        q: 'Four people serving waakye in a line beat one person doing everything. Why? Nobody is working any faster.',
        story: [
          'It is 7 in the morning and there is a long queue at the waakye seller’s table. One person puts waakye on the leaf, the next adds spaghetti, the next the stew, and the last adds egg or fish. Each customer moves along the table.',
          'Each of these jobs takes just as long as when one person did all four. Yet the queue moves much faster. Find out why, and you know how a CPU is made faster. Then we ask the harder question: when does adding people *not* help?',
        ],
        fig: 'pipeline-queue',
      },
      steps: [
        {
          h: 'Overlap the stages',
          t: [
            { t: 'Say each job takes 10 seconds. One person needs 40 seconds per customer, so four customers take 160. In the line, the first customer also takes 40 seconds. But when she moves to the spaghetti, the second customer starts on the waakye. After the first plate, one plate is finished every 10 seconds, so all four are done at 70. If there were only one customer, the line would win nothing.', fig: 'pipeline-serving' },
            { t: 'A CPU does the same with instructions. It splits the work into parts called **stages**, one after the other, and this is a **pipeline**. The classic one has five stages, not four like our table: fetch, decode, execute, memory and write back. The two new names finish the job: *memory* reads or writes a cell if the instruction needs one, and *write back* puts the result into a register.', fig: 'm5-serving-line' },
            'Every stage takes one tick of the CPU’s clock, called a **cycle**. An instruction still needs five cycles from start to finish. That time is its **latency**. What improves is the **throughput**, the number finished per second: at best, one instruction every cycle.',
          ],
          fig: 'pipeline-stages',
          ask: { q: 'At the same waakye table, with 10 seconds per job, how long do 20 customers take in the line? And with one person doing everything?', a: 'In the line: 40 seconds for the first, then 19 more at 10 seconds each. 40 + 190 = **230 seconds**. One person needs 20 × 40 = **800 seconds**. The longer the queue, the closer the line gets to being four times as fast.' },
        },
        {
          h: 'Sometimes one stage must wait for another',
          t: [
            'Overlapping has a catch. Suppose `LOAD r1` brings a number from memory and the very next instruction adds that number to something. The names r1 and r2 are registers. The ADD wants to read r1 while the LOAD is still fetching the value, so the right number is not there yet. This is a **data hazard**. The ADD waits, doing nothing, and each lost cycle is a **stall**.',
            { t: 'How long? In our pipeline a register is written in the first half of a cycle and can be read in the second half. So the ADD can decode in the same cycle in which the LOAD writes back, and it loses **2 cycles**. Hardware can do better by passing the result straight to the stage that needs it, without going through the register. That is **forwarding**. When both instructions are arithmetic, it removes the wait completely. After a LOAD, **one stall stays**, because the number has not even arrived from memory when the ADD wants it. To hide that one, put some other useful instruction in between.', fig: 'pipeline-hazard' },
            'Stalls raise the average **cycles per instruction**, or **CPI**. A CPU’s speed depends on this as well as its clock. A 3 GHz clock ticks 3 billion times a second. With CPI 2, 6 billion instructions need 12 billion ticks: 4 seconds. A slower 2 GHz chip with CPI 1 needs 6 billion ticks: 3 seconds.',
          ],
          fig: 'pipeline-time',
          ask: { q: '`ADD r2` is followed at once by `SUB r3`, which uses r2. How many stalls with forwarding, and why is this better than after a LOAD?', a: '**None.** The ADD has its answer at the end of its execute stage, and the SUB needs it at the start of its own execute stage, one cycle later. A LOAD has its number only after the memory stage, one cycle later still.' },
        },
        {
          h: 'More workers cannot speed up the part only one can do',
          t: [
            { t: 'The other way to go faster is to add whole CPUs. A **core** is a complete CPU, and most chips today have several. But look at a job for people first. Marking exam papers takes 80 minutes, and the papers can be shared out. Entering the marks on one mark sheet takes 20 minutes, and only one person can do that. Alone, a teacher needs 100 minutes.', fig: 'm5-multicore-die' },
            'With four teachers, the marking takes 80 ÷ 4 = 20 minutes. The entering still takes 20. The total is 40 minutes, so the job is 100 ÷ 40 = **2.5 times** faster, not 4. With a thousand teachers the marking takes almost no time, but the 20 minutes is still there. The job can never be 5 times faster.',
            'This is **Amdahl’s law**: the part that cannot be shared sets the limit. We assumed that the papers divide evenly and that sharing them out takes no time. Real programs lose a little there too, so 2.5 is the best case. Now you can answer the hook in full. Extra workers help when there is always work ready for each of them. They stop helping when someone must wait.',
          ],
          fig: 'pipeline-amdahl',
          ask: { q: 'A program is half shareable and half not. You buy a computer with 100 cores. What is the most it can be sped up?', a: '**Just under 2 times.** The half that cannot be shared still takes half of the old time, whatever you buy. 100 cores give about 1.98.' },
        },
      ],
      worked: {
        title: 'Count the cycles, then count the cores',
        problem: [
          '**Part A.** Four instructions run on a pipeline of five stages. No instruction needs another’s result, there are no branches, and every stage, including memory, takes one cycle. How many cycles one by one, and how many overlapped?',
          '**Part B.** A different job takes 100 seconds on one core. 80% of it can be shared perfectly among cores, and sharing costs nothing. How much faster is it on 4 cores?',
        ],
        fig: 'pipeline-worked',
        steps: [
          { do: 'A, one by one: 4 × 5 = 20 cycles', why: 'Each instruction uses all five stages, and the next one does not start until it has finished.' },
          { do: 'A, overlapped: the first finishes at cycle 5', why: 'The pipeline is empty at the start, so the first instruction gains nothing. It passes through all five stages.' },
          { do: 'A: 5 + 3 = 8 cycles', why: 'Each of the other three finishes one cycle after the one in front. The rule is 5 plus one for every later instruction, plus any stalls. Here there are none.' },
          { do: 'B, split the job: 20 s alone, 80 s shared', why: 'Always do this first. 80% of 100 seconds is 80, so 20 seconds must run on one core.' },
          { do: 'B, on 4 cores: 20 + 80 ÷ 4 = 40 s', why: 'Only the 80 is divided. Dividing the whole 100 by 4 is the usual mistake.' },
          { do: 'B, speedup: 100 ÷ 40 = 2.5', why: 'Speedup is the old time divided by the new time. In part A, 20 ÷ 8 is also 2.5. That is a coincidence: the two parts have different causes.' },
        ],
        answer: '20 cycles one by one and 8 overlapped. The 80% job is 2.5 times faster on 4 cores, and that is the best case.',
      },
      remember: 'Cycles = 5 for the first instruction + 1 for each later one + stalls. For cores, divide **only the part that can be shared**.',
    },
    lab: {
      component: 'pipeline', medium: '2d', title: 'The pipeline chart',
      intro: 'Time runs from left to right, one column per cycle. Change the program, the forwarding and the order, and notice where the waits appear. The model is simple: no branches, and every stage and memory access takes one cycle.',
      task: 'Start with the worked example, then remove the waits.',
      goal: 'Finish all four missions.',
      data: { parallel: 0.8 },
    },
    name: {
      misconception: {
        think: '“More GHz or more cores is always faster.”',
        fact: 'GHz says only how often the clock ticks. The work done per tick counts just as much. More cores help only with work that can be shared, and on an eight-core chip a program written for one core gets little from the other seven.',
      },
      terms: [
        { term: 'Pipeline', kid: 'A line of stages with a different instruction in each.', pro: 'An implementation that overlaps instructions by dividing their execution into stages. The classic stages are IF, ID, EX, MEM and WB.' },
        { term: 'Latency and throughput', kid: 'How long one takes, and how many are finished per second.', pro: 'Latency is the time from start to finish of one operation. Throughput is completed operations per unit of time. Pipelining raises throughput, not the speed of one instruction.' },
        { term: 'Clock rate', kid: 'How many times the CPU ticks in a second.', pro: 'Cycles per second. 3 GHz is 3 × 10⁹ cycles per second, or about 0.33 ns per cycle.' },
        { term: 'Cycles per instruction (CPI)', kid: 'The average number of ticks each instruction costs.', pro: 'Total cycles ÷ instructions completed. CPU time = instructions × CPI ÷ clock rate.' },
        { term: 'Data hazard', kid: 'An instruction needs a result that is not ready.', pro: 'A dependence between nearby instructions that would give a wrong value if both kept to the normal pipeline timing.' },
        { term: 'Stall', kid: 'A cycle spent waiting.', pro: 'A cycle in which an instruction is held in its stage while an empty slot, a bubble, moves on in its place.' },
        { term: 'Forwarding', kid: 'Passing a result by hand instead of putting it on the shelf first.', pro: 'Also called bypassing: extra wiring takes a result from a later pipeline stage to the input of EX before it is written to the register file.' },
        { term: 'Amdahl’s law', kid: 'The part that cannot be shared sets the limit.', pro: 'Speedup = 1 ÷ ((1 − p) + p ÷ n) for parallel share p on n cores. As n grows it approaches 1 ÷ (1 − p).' },
        { term: 'SIMD', kid: 'One instruction, many numbers.', pro: 'Single instruction, multiple data: one instruction applies the same operation to every element of a wide register.' },
      ],
      body: [
        { t: '**Control hazards.** A branch, which is a jump that may or may not happen, causes a different problem: the CPU does not yet know which instruction comes next. It guesses and carries on, which is called **branch prediction**. If the guess is wrong, the instructions fetched by mistake are thrown away. In our five-stage design that costs 2 cycles. Long modern pipelines lose more, so they contain very good predictors.', fig: 'pipeline-branch' },
        { t: '**Beyond one per cycle.** A large modern core has several pipelines side by side and starts several instructions in one cycle, so its CPI can be below 1. It also looks ahead and runs ready instructions early, while others wait. For many years faster clocks gave extra speed as well, but heat put a stop to that around 2005. Since then, makers have put more cores on a chip instead.', fig: 'pipeline-cores' },
        { t: '**Sharing memory between cores.** Each core keeps copies of recently used data in its own small, fast store, called a cache, and the cores usually share a larger one. Module 6 is about caches. Two cores may then hold copies of the same variable. When one of them writes to it, the other copy is out of date. **Cache coherence** is the hardware rule that prevents such a copy from being used, usually by removing it. This costs time, and it is one reason why sharing work is never quite free.', fig: 'pipeline-coherence' },
        { t: '**One instruction, many data.** To make a photo brighter, a program adds the same amount to millions of numbers. A **SIMD** instruction does several of these additions at once, in one core. Graphics, sound and machine learning use it all the time. It helps only when the same operation is done to many values.', fig: 'pipeline-simd' },
      ],
      takeaway: 'Pipelining overlaps instructions and cores share out work. Waiting limits both: hazards cause stalls, and the part that cannot be shared caps the speedup.',
    },
    check: [
      {
        q: 'Six instructions that do not depend on each other run on a five-stage pipeline, one cycle per stage. How many cycles pass until the last one finishes?',
        options: ['6', '10', '11', '30'], answer: 1, back: 1,
        why: 'The first needs 5 cycles, and each of the other five finishes one cycle later: 5 + 5 = 10. The tempting 11 adds one for all six, but the first is already counted. 30 is the answer without overlapping.',
      },
      {
        q: 'Forwarding is on. A LOAD is followed at once by an ADD that uses the loaded value, and nothing else runs. How many cycles do the two take together?',
        options: ['10', '8', '7', '6'], answer: 2, back: 2,
        why: 'Two instructions need 5 + 1 = 6 cycles with no waiting. The loaded value arrives only after the memory stage, so one stall stays even with forwarding: 7. Without forwarding it would be 8.',
      },
      {
        q: 'A job is 90% shareable. A lab runs it on 8 cores and is offered a machine with 800. The best speedup it can hope for goes from about:',
        options: ['8× to 800×', '7.2× to 720×', '4.7× to 470×', '4.7× to just under 10×'], answer: 3, back: 3,
        why: 'On 8 cores the time falls from 100 to 10 + 90 ÷ 8 = 21.25, which is 4.7 times faster. On 800 it is about 10.1, so 9.9 times. The 10% that cannot be shared sets a ceiling of 10. A hundred times the cores only about doubles the speed.',
      },
    ],
    sources: ['patterson2020', 'bryant2015', 'amdahl1967', 'tomasulo1967', 'hill2008', 'hennessy2019', 'specasan2025'],
    live: { query: 'processor pipeline multicore performance', label: 'Processor performance' },
    proposal: {
      field: 'pipeline',
      prompt: 'Teach your simulator to count cycles. Write `cycles(program, forwarding)`: 5 for the first instruction, 1 for each later one, plus stalls when an instruction reads a register that has not been written yet. Also write `speedup(share, cores)`. **Test:** four independent instructions give 8. `LOAD r1`, `ADD r2, r1`, `SUB r3, r2`, `STORE r3` gives 14 without forwarding and 9 with it. `speedup(0.8, 4)` gives 2.5.',
    },
  },
];
