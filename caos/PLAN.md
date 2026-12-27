# Computer Architecture and Operating Systems: the teaching plan

Status: approved for building. `tools/FACTS-*.md` holds the fact check; corrections are folded in here.

## The brief

- **One story, bottom to top.** Architecture is the machine; the operating system is the manager that shares it. The course follows one program from bits, to CPU, to memory, to a process competing with others.
- **Level.** Assumes basic programming, no electronics. Machine code is read, not mastered.
- **No official outline yet.** This one is synthesised from combined architecture + OS courses (Roanoke CPSC 290A, Stevens CS 383, Pomona CS 105), CMU 15-213 and the ACM/IEEE CS2023 areas. An official outline wins: remap it line by line.
- **Medium rule.** 2D by default. Only the disk module is 3D, because platters, heads and tracks are physical space.

## How we teach (this comes first)

Every module is taught before the student touches a lab. The order is fixed:

1. **Hook.** Something the student has already seen, and a question they cannot answer yet.
2. **Teach.** The teacher explains it in three small steps, one idea and one picture per step. Plain words first; each technical term appears only when its idea is already clear.
3. **Worked example.** The teacher solves one small case slowly, with real numbers, showing every step.
4. **Try it together.** The lab starts from that same worked example, then the student changes one thing at a time.
5. **Name it.** The terms collected with a plain and an exact meaning, and the misconception corrected openly.
6. **Check.** Three questions on new cases. A wrong answer points back to the teaching step that explains it.
7. **Go deeper.** Readings, and the module's piece of the capstone.

Each module opens by recalling the one before it. The labs practise the teaching; they never replace it.

## Teaching steps, module by module

| # | Hook | Teach: step 1 → step 2 → step 3 | Worked example |
|---|---|---|---|
| 1 | Your laptop is off. How does it know what to do when nothing is running yet? | the parts and each one's job → RAM forgets, storage remembers → each program prepares the machine for the next, then hands over | follow one boot from the power button to the login screen |
| 2 | An odometer at 99999 rolls to 00000. Can a computer do that? | a bit is a switch → each place is worth double the last → a fixed number of bits must run out | write 100 as `01100100`; 255 + 1 rolls to 0 unsigned; then 127 + 1 gives −128 signed |
| 3 | How can switches add? | AND, OR and XOR as everyday rules → adding two bits gives a sum and a carry → chain them for bigger numbers, and feed a gate back on itself to remember a bit (flip-flop) | add 3 + 1 (`011` + `001` = `100`, unsigned), passing the carry by hand |
| 4 | A cook follows a recipe one line at a time. What is the CPU's recipe? | instructions live in memory, like data → a counter marks the next one → fetch, decode, execute, repeat | run LOAD, ADD, STORE on paper, writing down every register |
| 5 | Four people serving waakye in a line beat one person doing everything. Why? | overlap the stages → sometimes one stage must wait for another → more workers cannot speed up the part only one can do | 4 instructions, 5 stages: 20 cycles one by one, 8 overlapped; 80% parallel work on 4 cores is only 2.5× faster |
| 6 | Why does a trader keep some stock on the table and the rest in the store? | fast memory is small, big memory is slow → keep what you will need soon close by → hits and misses decide the speed | 1 ns hit, 10% misses, 100 ns extra per miss: average 11 ns |
| 7 | Do you stand at the door all day, or wait for the bell? | how does the CPU find out: asking (polling) or being told (interrupt) → who carries the data: the CPU or DMA → how a program asks the OS for any of this (system call) | one key press, from the keyboard to the letter on screen |
| 8 | Two windows of the same app: one program or two? | a program is the recipe, a process is the cooking → a process is running, ready or blocked → threads are cooks sharing one kitchen, each with their own notepad (stack and registers) | follow one process as it runs, blocks on a file, becomes ready, then runs again |
| 9 | One clinic doctor, three patients. Who goes first? | the queue and what "waiting" means → different rules give different waits → taking turns improves response but costs switching | jobs of 8, 4 and 1 minutes, all there at 0 in that order: average wait 6.67 first-come, 2 shortest-first |
| 10 | Two people withdraw from one wallet at the same moment. What can go wrong? | one line of code is really read, change, write → another thread can cut in between → a lock lets one in at a time | balance 100, withdraw 30 and 50: should leave 20, but can leave 70 or 50 |
| 11 | Four cars at a junction, each waiting for the next. Who moves? | holding one thing while wanting another → the waiting forms a circle → break any one condition and it cannot happen | two threads and two locks taken in opposite orders, step by step |
| 12 | How can two programs both use address 8200 and not collide? | each program gets its own private map → memory is cut into equal pages → a missing page makes the OS step in: load it, hand out a blank one, or stop the program | 4096-byte pages: address 8200 is page 2, offset 8; in frame 5 it is 20488 |
| 13 | You deleted a photo and an app brought it back. How? | a disk stores numbered blocks → a file is a name pointing to a list of blocks → deleting removes the pointer; the data often stays on a hard disk, but TRIM usually makes it unreadable on an SSD (an app's 30-day trash is a different thing) | find `/home/ama/notes.txt` one directory at a time |
| 14 | A house each, or flats in one building? | who may do what (users and permissions) → a VM brings its own kernel → containers share one | read `rwxr-x---` as 750, one group at a time |

## Texts (editions and links to be verified before the build)

1. Patterson & Hennessy, *Computer Organization and Design*
2. Bryant & O'Hallaron, *Computer Systems: A Programmer's Perspective*
3. Silberschatz, Galvin & Gagne, *Operating System Concepts*
4. Arpaci-Dusseau, *Operating Systems: Three Easy Pieces* (free online)

## Module goals, evidence and labs

| # | Module | After it, the student can… | Misconception they arrive with | Real-world evidence | Lab medium | What the lab lets them change → notice |
|---|---|---|---|---|---|---|
| **Unit 1: The machine speaks in bits** |||||||
| 1 | What happens when you press the power button | name the main parts and trace boot: firmware → bootloader → kernel → login | "the computer *is* Windows" | photos: opened desktop, motherboard; drawing: layers from hardware to apps | 2D boot timeline | remove a part, bootloader, kernel file or root filesystem → boot stops in the firmware, the bootloader or the kernel; no disk and no bootloader stop at the same place |
| 2 | Bits: numbers, text and overflow | convert binary/hex, read two's complement, explain overflow and rounding | "computers store numbers exactly as I type them" | photo: a car odometer; drawing: one byte read as a number, a letter and a shade of grey | 2D bit switches | flip bits → the value changes; add 1 to 127 in signed 8-bit → −128; 0.1 + 0.2 misses 0.3 |
| 3 | Logic gates to an adder | build a half and full adder from gates, and say what a flip-flop stores | "the CPU understands maths" | photos: a transistor, a logic chip on a breadboard | 2D circuit board | wire gates and toggle inputs → the truth table fills in; chain adders → watch the carry travel |
| **Unit 2: Inside the CPU** |||||||
| 4 | Fetch, decode, execute | step through a short program, tracking PC, registers and memory | "the CPU runs my Python or Java directly" | photo: a CPU die; drawing: von Neumann machine; drawing: one line of C as assembly | 2D CPU simulator | edit a tiny program and step it → PC and registers change; alter a jump → a loop appears |
| 5 | Making it faster: pipelines and cores | compute speed from instructions, CPI and clock rate; explain hazards and Amdahl's law | "more GHz or more cores is always faster" | photo: a food-vendor line with one job per person; drawing: pipeline chart | 2D pipeline chart (time is the x-axis) | turn forwarding on → most stalls go, but a load followed by its use still costs one; reorder to remove it; add cores → speedup flattens |
| **Unit 3: Memory and devices** |||||||
| 6 | The memory hierarchy and cache | explain hits, misses and locality, and compute average access time | "RAM is the fast part, so memory speed doesn't matter" | photos: RAM stick, market stall with stock on the table and more in the store; drawing: speed/size pyramid | 2D cache grid | walk an array by rows vs columns, change the block size → bigger blocks help the row walk, while the column walk stays at 0% in this small cache |
| 7 | Input, output and interrupts | compare polling, interrupts and DMA, and describe a system call | "the CPU keeps checking the keyboard" | photos: ports, a doorbell; drawing: user mode / kernel mode boundary | 2D CPU timeline | for a key press, a disk block and a very fast device, choose polling or interrupts, then CPU copy or DMA → each choice wins somewhere |
| **Unit 4: The OS shares the CPU** |||||||
| 8 | Processes and threads | tell program, process and thread apart, and follow the process states | "an open app is always running" | screenshots: Task Manager, `htop`; drawing: process states | 2D state board | start, block and kill processes → they move between states; let a thread finish → only it ends; let a thread make an illegal memory access → its whole process dies, others survive |
| 9 | CPU scheduling | schedule jobs with FCFS, SJF, round robin and priority; compute waiting and turnaround time | "first come, first served is the fair way" | photo: a bank or clinic queue; drawing: Gantt chart | 2D Gantt chart | change algorithm and time slice on the same jobs → round robin with slice 1 answers sooner on average but waits longer than shortest-first; add late arrivals and switching costs |
| 10 | Synchronisation | spot a race condition and fix it with a lock or semaphore | "`balance = balance + 1` is one step" | photo: a mobile-money kiosk; drawing: two withdrawals interleaved | 2D interleaving stepper | choose which thread runs next → 80 is paid out but the balance stays too high; put the check and the update inside one lock → no order goes wrong |
| 11 | Deadlock | state the four conditions, read a resource graph, and break or avoid a deadlock | "deadlock just means slow" | photo: gridlocked junction; drawing: resource-allocation graph | 2D resource graph | grant requests until a cycle forms → those in it, and anyone waiting on them, stop; add a second instance → a cycle need not be deadlock; impose a lock order and it cannot form |
| **Unit 5: The OS shares memory and storage** |||||||
| 12 | Virtual memory and paging | translate an address through a page table and TLB, and compare FIFO, LRU and optimal replacement | "a program sees the real RAM" / "more frames always means fewer faults" | screenshot: memory use and swap; drawing: two processes, same address, different frames | 2D page table + frames | shrink the frames → faults climb to thrashing; compare FIFO, LRU and optimal; find Belady's anomaly (FIFO: 9 faults with 3 frames, 10 with 4) |
| 13 | Disks, SSDs and file systems | explain seek and rotation, inodes, and what journaling protects | "deleting a file erases it" | photos: opened hard disk, SSD board; drawing: directory → inode → blocks | **3D** disk (platters and heads are physical) | scatter vs pack a file's blocks, change disk scheduling → head travel changes; delete → the blocks remain on the hard disk; compare an SSD with TRIM |
| 14 | Protection, virtual machines and containers | read Unix permissions, and compare a VM with a container | "a container is a small VM" | photos: server rack, apartment block; screenshot: `ls -l`; drawing: VM stack beside container stack | 2D server packing | run apps as VMs vs containers → memory use changes; crash one VM's kernel → only that VM stops; crash the kernel the containers share → they all stop; crash the host kernel → everything stops |

## Also covered, in Name it (gaps found against real syllabi)

These are examinable in similar courses, so each gets a paragraph with a figure (and a term), but no extra lab:

- **M4:** function calls and the stack (return address, stack pointer); instruction formats, RISC and CISC in brief.
- **M5:** shared caches and coherence between cores, in a sentence or two; SIMD as "one instruction, many data".
- **M6:** how an address splits into tag, index and offset; direct-mapped and set-associative; write-through and write-back.
- **M7:** the bus, and interrupt priority.
- **M8:** context switching, and how processes talk (pipes, shared memory).
- **M9:** multilevel feedback queues, because real systems do not know job lengths.
- **M10:** semaphores, condition variables and the producer-consumer problem.
- **M11:** avoidance (safe states, the banker's idea) against prevention and detection.
- **M12:** segmentation in brief, and why paging avoids external fragmentation.
- **M14:** proving who you are (passwords, hashing) and one attack, the buffer overflow, explained at concept level with its defences.

## Capstone: a mini operating system, on paper and in code

The student builds a small simulator one module at a time: a tiny CPU, a cache, a scheduler, locks, paging and a file system. At the end, one program runs through all of it.

## Outside the scope

Networking (its own course), GPU programming, writing a real kernel, and detailed assembly programming.
