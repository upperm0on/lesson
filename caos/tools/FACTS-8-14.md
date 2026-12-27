# Facts, modules 8 to 14

Checked 27 December 2026. Where this file and PLAN.md disagree, this file wins.

Simulations: `src/sim/m8.js` to `src/sim/m14.js` (no DOM code). Assertions: `node --test tools/sim-8-14.test.mjs`. Every mission, expected number and numeric check answer below is asserted there. URLs were opened unless marked otherwise. "Inference" marks reasoning of ours that no single source states.

`(correct)` marks the right option in each question. **Vary its position** when you build.

---

## Module 8: Processes and threads

### Corrections to the plan
1. **"Crash a thread → its whole process dies" needs a condition.** True when the crash is a fatal signal, such as touching memory the program may not use. A thread that simply finishes ends alone. In Java, an exception nobody catches ends only that thread. Say "a crash such as an illegal memory access".
2. **"Threads are cooks sharing one kitchen" needs one more part.** Each thread has its own stack and registers: its own chopping board and its own place in the recipe. Without this the analogy says threads share everything, and module 10's private register makes no sense.
3. **"A process runs, waits or is ready".** Its threads do. In a process with many threads, one can run while another waits. Our board works out the process state from its threads (running, else ready, else blocked).
4. **A waiting process never goes straight back to running.** The worked example must show it become *ready* first. The plan's "runs, waits, then runs again" skips this step.
5. **The hook has more than one right answer.** Two windows are one program, but may be one process or several. Chromium puts sites in separate processes partly so that one crash does not take the rest. Do not say "two windows = one process".
6. `htop` and `ps` show `R` for both running and ready on Linux; there is no separate letter for ready. Say so beside the screenshot.

### Verified facts
- Three states (running, ready, blocked); when I/O finishes the process goes to ready: https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-intro.pdf
- The five-state version with new and terminated: https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/3_Processes.html
- Threads share data and heap; "each thread has its own stack": https://man7.org/linux/man-pages/man7/pthreads.7.html
- What a signal does is a "per-process attribute", and SIGSEGV's default is to end the process: https://man7.org/linux/man-pages/man7/signal.7.html
- `exit_group` ends all threads; after the last thread ends, the process ends: https://man7.org/linux/man-pages/man2/exit_group.2.html , https://man7.org/linux/man-pages/man3/pthread_exit.3.html
- Java: with no handler, "the current thread" is terminated: https://docs.oracle.com/javase/specs/jls/se21/html/jls-11.html
- State letters R, S, D, Z, T: https://man7.org/linux/man-pages/man5/proc_pid_stat.5.html
- An ended child stays a "zombie" until its parent collects its status: https://man7.org/linux/man-pages/man2/wait.2.html
- Separate renderer processes limit the impact of a crash: https://chromium.googlesource.com/chromium/src/+/main/docs/process_model_and_site_isolation.md
- Run on Linux with a small C program: one of three threads wrote to address 8. The process ended with signal 11, the other thread never printed, and the parent process carried on. With no crash, the other thread printed normally.

### Lab spec (`m8.js`)
**State:** `{cores, processes: [{pid, name, managed, ended, threads: [{tid, state}]}], log}`. `processState(p)`, `survivors(board)`, `runningThreads(board)`.

**Rules:** `act(board, {type, pid, tid})` returns `{board, ok, message}`. A refused move leaves the board unchanged, and `message` says why. Show it.

| Action | From → to |
|---|---|
| admit | new → ready |
| dispatch | ready → running, only if a core is free |
| preempt | running → ready |
| block | running → blocked |
| wake | blocked → ready |
| exitThread | that thread ends; if it was the last, the process ends |
| throwInThread | the same, but only for a `managed` (Java-style) process |
| crashThread | every thread of that process ends |
| exitProcess, kill | every thread of that process ends |
| reap | the parent collects the exit status; the record goes |

Exit, throw and crash need the thread to be running. `kill` works in any state.

**Start:** `startBoard()`: 1 core, Editor (pid 1) new, Music (pid 2) ready.

**Controls:** pick a process/thread card, then an action button. Offer illegal moves too: the refusal teaches.

**Missions**
1. *Follow the editor through a file wait.* admit 1, dispatch 1, block 1, dispatch 2 (the CPU does not sit idle), wake 1 (goes to **ready**), preempt 2, dispatch 1. Before the wake, let the student try dispatch 1: refused.
2. *Crash one thread.* `threadsVsProcesses(false)`: Browser with 3 threads, plus Music (pid 4). dispatch 1/thread 2, crash it. Survivors: `[4]`.
3. *The same tabs as separate processes.* `threadsVsProcesses(true)`: pids 1, 2, 3 and Music. dispatch 2, crash it. Survivors: `[1, 3, 4]`. Ask for a prediction first.
4. *End without crashing.* Browser again: dispatch and exitThread for threads 1, 2, 3. The process survives the first two and ends with the third. Then reap.

**Admit to the student:** one core; no parent/child tree; real systems have more states (stopped, uninterruptible wait); a program can choose to handle some signals; "kill" stands for a signal that cannot be refused, and a real process stuck in an uninterruptible wait may not end at once.

### Check questions
1. A server has process S with 4 threads and process L with 2 threads. One thread of S writes to memory it may not use, and nothing handles the signal. How many of the 6 threads are left?
   - 5 · **2 (correct)** · 3 · 0
   - *Why:* the signal ends all of S, so its 4 threads go. L is another process with its own memory. 5 would be right if the thread had simply finished.
2. On a one-core computer, a video player is running. The file a text editor was waiting for arrives. What state does the editor enter?
   - Running · **Ready (correct)** · It stays blocked until the player ends · Terminated
   - *Why:* its wait is over, so it can run, but the core is taken. The scheduler decides when it gets the CPU.
3. You start the same calculator program twice and type a different sum in each. Why do the sums not mix?
   - The program file is copied on disk · **Each start makes a new process with its own memory (correct)** · The two are threads with separate stacks · Only one can be open at a time
   - *Why:* one program, two processes. Threads of one process would share their global memory.

---

## Module 9: CPU scheduling

### Corrections to the plan
1. **6.67 and 2 are right only if all three arrive at minute 0, first-come order is 8, 4, 1, and switching is free.** State all three.
2. **"Taking turns improves response but costs switching" misses half the price.** Even with free switching, round robin makes the *average wait* worse than shortest-first here: response 1 but waiting 4, against 2 and 2.
3. **"Waiting time and response time trade off" is not a law.** With late arrivals, SRTF has both the best waiting (2) and the best response (0). Say "often".
4. **Shortest-first needs the future.** Its best-average result assumes run times are known. Real systems estimate. It can also starve long jobs.
5. **FCFS as "the fair way".** It is fair in order of arrival, but one long job makes everyone wait (the convoy effect). "Unfair" as a flat correction is wrong: say which kind of fairness.
6. A larger slice is not steadily better or worse: average waiting for slices 1, 2, 3, 4 is 4, 4.67, 6, 5.67.
7. Do not present these as what Linux runs. Normal Linux tasks use EEVDF, which began replacing CFS in version 6.6.

### Verified facts
- Turnaround = completion − arrival; response = first run − arrival; round robin and the cost of short slices: https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched.pdf
- Waiting = time in the ready queue; convoy effect; SJF needs predictions; preemptive SJF = shortest remaining time first; the notes use a low number for high priority: https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/6_CPU_Scheduling.html
- Our code reproduces that page's published averages: 8.75 / 7.75 / 6.5 (FCFS / SJF / SRTF) and 28 / 13 / 23 (FCFS / SJF / RR with slice 10).
- Linux real-time priorities run the other way: 1 low, 99 high: https://man7.org/linux/man-pages/man7/sched.7.html
- EEVDF: https://docs.kernel.org/scheduler/sched-eevdf.html

### Lab spec (`m9.js`)
**Call:** `schedule(jobs, {algo, quantum, switchCost})`, `algo` one of `fcfs, sjf, srtf, rr, priority, priority-preemptive`. Returns `gantt` (`{id, kind: 'run'|'switch'|'idle', start, end}`), `rows` (start, end, turnaround, waiting, response), `average`, `total`, `switches`, `switchTime`, `idleTime`.

**Rules (show them in the lab)**
- Whole minutes, one CPU.
- Ties: the running job keeps the CPU, then earlier arrival, then list order. Lower priority number = more urgent.
- Round robin: a job arriving exactly when a slice ends joins the queue before the job that was cut off. A job alone in the queue carries on with no switch.
- A switch costs `switchCost` only when the CPU goes from one job to a *different* one. The first job costs nothing.
- The choice is made when the switch starts; the chosen job then runs at least 1 minute.
- Turnaround = end − arrival. Waiting = turnaround − burst, so it includes switch time. Response = start − arrival.

**Start:** `CLINIC`: A 8, B 4, C 1, all at 0; priorities 3, 1, 2; `fcfs`; switch cost 0.

**Controls:** algorithm, slice 1 to 8, switch cost 0 or 1, job set (all at 0 / late arrivals).

**Expected, `CLINIC`, no switch cost**

| Rule | Average waiting | Turnaround | Response | Chart |
|---|---|---|---|---|
| FCFS | 6.67 | 11 | 6.67 | A0-8 B8-12 C12-13 |
| SJF, SRTF | 2 | 6.33 | 2 | C0-1 B1-5 A5-13 |
| Priority (both) | 3 | 7.33 | 3 | B0-4 C4-5 A5-13 |
| RR 1 | 4 | 8.33 | 1 | A B C A B A B A B, then A9-13 |
| RR 2 | 4.67 | 9 | 2 | A0-2 B2-4 C4-5 A5-7 B7-9 A9-13 |
| RR 3 | 6 | 10.33 | 3 | A0-3 B3-6 C6-7 A7-10 B10-11 A11-13 |
| RR 4 | 5.67 | 10 | 4 | A0-4 B4-8 C8-9 A9-13 |
| RR 8 | 6.67 | 11 | 6.67 | same as FCFS |

**Expected, round robin, switch cost 1**

| Slice | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Average waiting | 10.33 | 8.33 | 9.67 | 7.67 | 8.33 | 9 | 9.67 | 7.67 |
| Finish time | 22 | 18 | 18 | 16 | 16 | 16 | 16 | 15 |

Average response is 2 at slice 1, 5 at slice 4 and 7.67 at slice 8.

**Expected, `LATE_ARRIVALS`** (A at 0, B at 1, C at 2), waiting / response: FCFS 5.67 / 5.67; SJF 4.67 / 4.67; SRTF **2 / 0**; preemptive priority 2.67 / 1.

**Missions**
1. *Bring the average wait from 6.67 down to 2.* Pick SJF (or SRTF).
2. *Get everyone seen fast:* average response 1. Pick RR, slice 1. Read-out: waiting is now 4, worse than shortest-first.
3. *Now switching costs 1 minute.* Start at slice 1 (waiting 10.33, 9 minutes lost). Find a slice with average waiting 7.67. Accept 4 or 8, then point out that 8 is plain FCFS and 4 has the better response (5 against 7.67).
4. *Late arrivals.* Start at SJF, 4.67. Find the rule that gives waiting 2 and response 0: SRTF. Predict first.

**Admit to the student:** run times are known in advance; no job stops to wait for a file; one CPU; a real switch takes microseconds, not a tenth of a job, and its cost here is enlarged so that it shows.

### Check questions
1. Jobs of 6, 3 and 3 minutes all arrive at 0, in that order. What is the average waiting time with shortest-first?
   - 5 · **3 (correct)** · 4 · 7
   - *Why:* they run 3, 3, 6, so waits are 0, 3 and 6: 9 ÷ 3 = 3. First-come gives 0, 6, 9 = 5. The 7 is the average turnaround.
2. A (10 minutes) starts at 0. B (2 minutes) arrives at 3. Under shortest *remaining* time first, how long does each wait?
   - A 0, B 7 · **A 2, B 0 (correct)** · A 5, B 0 · A 2, B 3
   - *Why:* at minute 3, A has 7 left and B needs 2, so B takes over at once. A waits those 2 minutes. "A 0, B 7" is non-preemptive SJF.
3. The jobs of 6, 3 and 3 run with round robin, slice 3, and each switch costs 1. When does the last one finish?
   - 12 · 14 · **15 (correct)** · 16
   - *Why:* A, B, C, A is 3 switches: 12 + 3 = 15. Nothing is charged before the first job.

---

## Module 10: Synchronisation

### Corrections to the plan
1. **"Money vanishes" is backwards.** Both people are paid (80 leaves), but the balance shows 70 or 50 instead of 20. The *record of a withdrawal* is lost; the wallet has too much and the provider loses. Money vanishes for the customer when a *deposit* is overwritten. Example: 200, deposit 50, withdraw 80: should be 170, can end at 120.
2. **20 is also possible without a lock.** 2 of the 20 orders are right. A race is a bug that sometimes hides, so "should leave 20, but can leave 70 or 50" needs "and often leaves 20".
3. **"Add a lock → no order can lose it" holds only if every thread that touches the balance takes the same lock.** With one of the two threads locked, wrong results remain.
4. **The "is there enough?" check must be inside the lock as well.** Otherwise 70 and 60 can both be approved against 100.
5. A semaphore protects like a lock only when it starts at 1. Starting at 2 lets both in.
6. "One line is really read, change, write" describes the usual compiled form. Some processors can add to memory with one instruction, but with several cores even that is safe only in its atomic form. Say "usually becomes three steps".
7. Do not count each order as 1 in 20 likely. Real timing is not even, so 18 of 20 orders being wrong does not mean 90% of runs fail.

### Verified facts
- The three-instruction example, race condition, critical section, atomic: https://pages.cs.wisc.edu/~remzi/OSTEP/threads-intro.pdf
- Mutual exclusion, fairness, hardware support: https://pages.cs.wisc.edu/~remzi/OSTEP/threads-locks.pdf
- A semaphore used as a lock is a "binary semaphore": https://pages.cs.wisc.edu/~remzi/OSTEP/threads-sema.pdf
- Relocking a normal mutex you hold deadlocks: https://man7.org/linux/man-pages/man3/pthread_mutex_lock.3p.html
- Java: race-free code can still have errors in groups of operations: https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html

### Lab spec (`m10.js`)
**State:** `{config, balance, permits, paid, threads: [{amount, program, pc, register, holding, refused}], history}`.

**Rules:** `step(state, i)` runs one step of thread `i`: *read* copies the balance to its register, *compute* subtracts in the register, *write* copies the register back and pays out. *acquire* is possible only if a permit is free (`enabled(state)` lists who can move); *release* returns it. `correctBalance(state)` = start − paid. `allOrders(config)` runs every order.

**Controls:** "Step thread 1", "Step thread 2", undo, reset, lock switches per thread, permits 1 or 2, "try every order".

**Start:** `WORKED`: balance 100, amounts 30 and 50, no lock.

**Expected**

| Setting | Orders | Final balances (number of orders) |
|---|---|---|
| No lock | 20 | 20 (2), 50 (9), 70 (9) |
| Only thread 1 locks | 56 | 20 (8), 50 (32), 70 (16) |
| Both lock | 2 | 20 (2) |
| Both lock, 2 permits | 252 | 20 (52), 50 (100), 70 (100) |
| 70 and 60, check before the lock | 14 | 30 (2), 40 (2), **−30 (10)** |
| 70 and 60, check inside the lock | 2 | 30 (1), 40 (1) |

The final balance depends on who writes last: 70 when thread 1 does, 50 when thread 2 does.

**Missions**
1. *Run them one after the other,* then lose a withdrawal: reach 70 (e.g. 1, 2, 2, 2, 1, 1).
2. *Reach the other wrong answer,* 50 (e.g. 2, 1, 1, 1, 2, 2). Then "try every order": 2 of 20 are right.
3. *Lock only thread 1,* and still reach a wrong balance (e.g. thread 2 reads, thread 1 runs fully, thread 2 finishes: 50).
4. *Lock both.* Thread 2 cannot move while thread 1 holds the lock. "Try every order": both orders give 20. Optional extra: 2 permits brings the bug back.

**Admit to the student:** a waiting thread is just skipped (waiting is not a step); each step is all-or-nothing; real processors and compilers may also reorder memory accesses; real payment systems use database transactions, which apply the same idea.

### Check questions
1. A wallet holds 200. One thread deposits 50 while another withdraws 80, with no lock. Which final balance is impossible?
   - 170 · 250 · 120 · **70 (correct)**
   - *Why:* 170 is correct, 250 loses the withdrawal and 120 loses the deposit. Nothing takes away 130.
2. The withdraw code takes a lock. The monthly-fee code changes the same balance without it. What is true?
   - Safe, because one lock exists · Safe if fees are small · **Still unsafe: the fee code can cut in between (correct)** · The fee code will be blocked automatically
   - *Why:* a lock stops only code that asks for it.
3. A balance is 100. Two withdrawals, 70 and 60, each check "is there enough?" and *then* take the lock to subtract. What can happen?
   - Nothing wrong: the lock protects the balance · **Both pass the check and the balance ends at −30 (correct)** · Both are refused · They deadlock
   - *Why:* both can see 100 before either subtracts. The check and the subtraction must be inside the lock together.

---

## Module 11: Deadlock

### Corrections to the plan
1. **"A cycle freezes everyone" is false.** Only the threads in the cycle, and any that wait for them, are stuck. The rest carry on; that is why a deadlock can look like slowness.
2. **A cycle always means deadlock only when each resource has one instance.** With several instances, a cycle is a warning, not proof.
3. **"Impose a lock order and it cannot form"** covers only the locks in the order, and only if every thread obeys. Under a strict order a thread that finds it needs an earlier lock must release and start again.
4. **"Break any one condition"** is right: all four are needed. In practice breaking circular wait by ordering is the usual choice for locks.
5. **Taking a lock away by force is not free.** The data may be half-changed. Databases can do it because they undo the transaction.
6. The junction works as a picture only if each car occupies one square and wants the next. If the cars are still waiting at the lines, nobody holds anything.

### Verified facts
- The four conditions; without any one, no deadlock; total and partial lock ordering: https://pages.cs.wisc.edu/~remzi/OSTEP/threads-bugs.pdf
- No cycle: no deadlock. Cycle with single instances: deadlock. Cycle with several: "possibility" only. Detection, recovery: https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/7_Deadlocks.html
- The Linux kernel's lock checker reports locks taken in inverse order: https://docs.kernel.org/locking/lockdep-design.html

### Lab spec (`m11.js`)
**State:** `{order, resources: {name: instances}, threads: {id: {holds, wants, ended}}, queue}`.

**Rules:** `request(s, thread, resource)` grants if an instance is free, else the thread waits and can do nothing more. `release` hands the instance to the longest-waiting thread that can use it. With `order` set, a request is refused (`reason: 'order'`) if the thread already holds that resource or a later one. `endThread` takes everything back. `edges(s)` gives the arrows: request = thread → resource, assignment = resource → thread. `findCycle(s)` returns one cycle or `null`.

`deadlocked(s)` supposes every thread that is not waiting finishes and gives everything back, and repeats. `stuck` is whoever is left; `finishes` is a possible finishing order. **Use this, not the cycle, to say "deadlock".** `stuck` also includes threads waiting behind a deadlock.

**Start:** `twoLocks()`: T1, T2, T3; A, B, Printer with one instance each.

**Controls:** drag or click thread then resource, release, lock-order switch, end thread, reset. Dots in a resource box show instances.

**Missions**
1. *Make the worked example freeze.* T1 takes A, T2 takes B, T1 asks for B, T2 asks for A. Cycle of 4 nodes, stuck `[T1, T2]`. Then T3 takes Printer: granted.
2. *Break it.* T1 cannot release (it is waiting). End T2: T1 gets B at once and nobody is stuck.
3. *Lock order A, B, Printer.* T1 takes A, T2 takes B, T2 asks for A: refused. T2 must release B, then ask for A first. Finish both threads. Over all runs: opposite orders give 14 runs, 4 deadlocked; the same order gives 8 runs, 0 deadlocked.
4. *A cycle that is not a deadlock.* `cycleWithoutDeadlock()`: R1 and R2 with 2 instances. T1 holds R2 and wants R1; T3 holds R1 and wants R2; T2 holds R1; T4 holds R2. Ask "deadlock?" first. Then T2 releases R1: T1 gets it and the cycle is gone.

The test also visits every state reachable with three threads and two single locks: a cycle exists exactly when somebody is stuck. With the lock order on, no reachable state is stuck.

**Admit to the student:** threads ask for one thing at a time; ending a thread here is clean, in real programs it may leave half-changed data; the 4 in 14 is a count of orders, not a probability.

### Check questions
1. T1 holds A and wants B. T2 holds B and wants C. T3 holds C and is still running. Each lock has one instance. Is this a deadlock?
   - Yes, two threads are waiting · **No: T3 can finish, then T2, then T1 (correct)** · Yes, all the locks are taken · No, because three threads cannot deadlock
   - *Why:* the waiting makes a line, not a circle. It becomes a deadlock if T3 asks for A or B.
2. The rule is "take locks in the order A, B, C". A thread holds C and finds it needs A. What should it do?
   - Ask for A while holding C · **Release C, take A, then take C again (correct)** · Wait until C is free · Take B first
   - *Why:* holding a later lock while waiting for an earlier one is how a circle forms. After taking C again it must recheck what C protects, since it may have changed.
3. A lab has 2 identical printers and 2 identical scanners. The graph has a cycle, but a student outside it holds a printer and is waiting for nothing. What can you say?
   - It is certainly a deadlock · **It may clear: when that student finishes, the printer can go to someone in the cycle (correct)** · A cycle can never form with two of each · Nothing can be printed until a restart
   - *Why:* with several instances a cycle is possible trouble, not proof.

---

## Module 12: Virtual memory and paging

### Corrections to the plan
1. **"A missing page is fetched from disk" is only one of three cases.** (a) saved on disk: read it in; (b) never used yet: the system gives a page of zeros, no disk read; (c) not the program's address: the program is normally stopped with a segmentation fault.
2. **"Each *program* gets its own map": each *process*.** Two copies of one program have two maps. Threads of one process share one map.
3. **"Swap FIFO for LRU" is not always an improvement.** On the plan's own kind of string with 3 frames, FIFO has 9 faults and LRU 10. On a loop slightly larger than memory both fail every time. Say "usually better on real programs".
4. **"Shrink the frames → faults climb"** is not steady. FIFO can go *down* when frames shrink (Belady), and a loop falls off a cliff.
5. **Many faults in one trace is not quite thrashing.** Thrashing is when the running processes together need more memory than there is, so the system mostly pages. Call the lab's result "the start of thrashing".
6. Optimal replacement needs the future. It is a yardstick, not something a system can run.
7. Two processes *can* map the same frame on purpose (shared libraries). "Cannot collide" is the default, not a ban on sharing.

The arithmetic is right: 8200 = 2 × 4096 + 8, and 5 × 4096 + 8 = 20488.

### Verified facts
- Page number + offset, page table: https://pages.cs.wisc.edu/~remzi/OSTEP/vm-paging.pdf
- TLB; ASIDs let entries of several processes sit in it together: https://pages.cs.wisc.edu/~remzi/OSTEP/vm-tlbs.pdf
- Page-fault control flow, including invalid addresses; swap: https://pages.cs.wisc.edu/~remzi/OSTEP/vm-beyondphys.pdf
- FIFO, LRU, optimal; Belady's string; the stack property; looping workload as a worst case for LRU and FIFO; thrashing; 100 ns and 10 ms as round figures: https://pages.cs.wisc.edu/~remzi/OSTEP/vm-beyondphys-policy.pdf
- LRU and OPT never show Belady's anomaly: https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/9_VirtualMemory.html
- Linux: a first read of untouched memory uses a page "filled with zeroes": https://docs.kernel.org/admin-guide/mm/concepts.html

### Lab spec (`m12.js`)
**Translation:** `translate(table, address, {write})` returns `result` `ok | fault-disk | fault-zero | illegal`, with `page`, `offset`, `frame`, `physical`. `loadPage(table, page, frame)` settles a fault; then translate again. `lookup(tlb, process, page, tables, size)` is a small TLB (LRU, 4 entries, tagged by process).

**Start:** `startMemory()`

| Page | Process A | Process B |
|---|---|---|
| 0 | frame 3, read-only | frame 1, read-only |
| 1 | frame 7 | not its own |
| 2 | **frame 5** | **frame 9** |
| 3 | on disk | not its own |
| 4 | never used yet | not its own |

**Replacement:** `replace(refs, frames, algo)` with `fifo | lru | opt`; returns `steps` (`page, hit, slot, evicted, frames`), `faults`, `hits`. Frames start empty and filling one counts as a fault. OPT ties: evict the page loaded first. `sweep(refs, algo, max)` gives faults for 1 to `max` frames.

**Expected**

| String | Rule | 1 | 2 | 3 | 4 | 5 frames |
|---|---|---|---|---|---|---|
| `BELADY` 1 2 3 4 1 2 5 1 2 3 4 5 | FIFO | 12 | 12 | **9** | **10** | 5 |
| | LRU | 12 | 12 | 10 | 8 | 5 |
| | Optimal | 12 | 9 | 7 | 6 | 5 |
| 1 2 3 4 5, four times | FIFO, LRU | 20 | 20 | 20 | 20 | 5 |
| | Optimal | 20 | 16 | 12 | 8 | 5 |

**Controls:** address box, process A/B, read/write; then string, frames 1 to 6, rule, step/run.

**Missions**
1. *Same address, two places.* Translate 8200 in A (20488) and in B (36872). Then try 12288 in A (on disk), 16384 in A (zero page, no disk), 4096 in B (not its own: stopped).
2. *Count the faults.* `BELADY`, 3 frames, FIFO: 9. Predict what a 4th frame does. It gives 10.
3. *Find a better rule.* 3 frames: LRU gives 10, worse than FIFO here; optimal gives 7. With 4 frames LRU gives 8.
4. *The cliff.* The loop with LRU: 20 faults at 4 frames. Find the fewest frames that bring it down to 5: five.

**Admit to the student:** a flat page table (real ones have several levels); whole pages only; one process at a time in the replacement part; real systems use cheap approximations of LRU; if you show a time, `averageAccess(rate)` uses 100 ns for RAM and 10 ms for a hard disk, and an SSD is far quicker. One fault in 1,000 already gives 10,100 ns on average.

### Check questions
1. Pages are 4096 bytes. Page 4 is in frame 2. Which physical address does 20000 reach?
   - 20000 · **11808 (correct)** · 8196 · 12288
   - *Why:* 20000 = 4 × 4096 + 3616. Frame 2 starts at 8192, and 8192 + 3616 = 11808. The offset never changes.
2. The pages 1 2 3 1 4 1 2 are used in turn with 3 empty frames. How many faults do FIFO and LRU have?
   - 5 and 6 · **6 and 5 (correct)** · 6 and 6 · 4 and 4
   - *Why:* at page 4, FIFO evicts 1 (loaded first) and needs it straight after. LRU evicts 2 and keeps 1. The best possible is 4.
3. A program asks for a large new block of memory and reads a page of it for the first time. What usually happens on Linux?
   - The page is read from the disk · **A fault, and the system maps a page of zeros with no disk read (correct)** · The program is stopped · It sees what the last program left there
   - *Why:* the page belongs to the program but holds nothing yet. Old contents are never shown, since they might be another program's.

---

## Module 13: Disks, SSDs and file systems

### Corrections to the plan
1. **The hook's usual answer is the trash.** On phones, photo apps keep deleted pictures in a "Recently deleted" album or trash, 30 days in Google Photos and Apple Photos. An app bringing one back normally just moves it out. Teach that first, then ask what happens after the trash is emptied.
2. **"Deleting removes the pointer, usually not the data at once"** is right in wording, but "delete → the blocks remain" is not true for every disk. On a **hard disk** the old bytes stay until something overwrites them. On an **SSD** the system can send TRIM (often weekly, or on a schedule). After that a read normally does not return the old data, though the cells may be erased later. So recovery on a modern phone or SSD laptop often fails.
3. **Deleting removes a *name*.** The file goes only when its last name is gone *and* no program has it open.
4. **"A file is a name pointing to a list of blocks"** merges two things. The name lives in the directory and points to an inode number; the inode holds the list. This is why one file can have two names.
5. **Journaling does not protect your unsaved text.** It keeps the file system's own records in agreement after a crash. By default ext4 logs only those records. It does not undo a deletion or guard against a failing disk.
6. **Disk scheduling is a hard-disk idea.** An SSD has no head to move. A path lookup cannot be reordered either: each read tells you where the next one is.
7. **SCAN and LOOK differ.** Going down, SCAN travels 236 and LOOK 208 on the usual queue. SSTF is also 236 there, which is a coincidence. Name the variant you draw.
8. A lookup normally touches the disk only the first time: the system keeps directories and inodes in RAM.

### Verified facts
- Seek, rotation (average half a turn), transfer; 9 ms average seek for a 7200 rpm drive; SSTF, SCAN, starvation; drives order requests inside too: https://pages.cs.wisc.edu/~remzi/OSTEP/file-disks.pdf
- Queue 98 183 37 122 14 124 65 67 from 53: FCFS 640, SSTF 236, and 208 possible; LOOK defined: https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/10_MassStorage.html
- Inodes, directories as name → inode number, root inode number 2 in most Unix file systems, reads per path part, caching: https://pages.cs.wisc.edu/~remzi/OSTEP/file-implementation.pdf
- `unlink` "deletes a name"; an open file stays until closed: https://man7.org/linux/man-pages/man2/unlink.2.html
- What TRIM tells the drive; garbage collection: https://pages.cs.wisc.edu/~remzi/OSTEP/file-ssd.pdf
- After TRIM, drives differ in what a read returns (some promise zeros, some promise nothing): https://en.wikipedia.org/wiki/Trim_(computing)
- Weekly is enough for most systems, and the standard timer is weekly: https://man7.org/linux/man-pages/man8/fstrim.8.html , https://raw.githubusercontent.com/util-linux/util-linux/master/sys-utils/fstrim.timer
- ext4 does not send TRIM at each delete by default; `data=ordered` is the default; writeback can show old data after a crash: https://man7.org/linux/man-pages/man5/ext4.5.html
- The journal protects against "metadata inconsistencies": https://docs.kernel.org/filesystems/ext4/journal.html
- Journal steps and crash cases: https://pages.cs.wisc.edu/~remzi/OSTEP/file-journaling.pdf
- 30-day trash: https://support.google.com/photos/answer/6128858?hl=en , https://support.apple.com/en-us/104967

### Lab spec (`m13.js`)
**Disk model (`DISK`):** 200 tracks, 250 blocks of 4 KB per track, 7200 rpm. One turn 8.333 ms. Seek = 0 if the head does not move, else 1 ms + 0.12 ms per track (9 ms over a third of the disk, 24.9 ms end to end). Transfer 0.033 ms a block (120 MB/s). `readBlocks(blocks, {track})` never stops the platter, so rotation depends on when the head arrives. Draw far fewer than 250 blocks and say so.

**Tiny file system:** `startFs('hdd' | 'ssd')`. Root is inode 2 → block 10 → `home` 11 → block 11 → `ama` 12 → block 12 → `notes.txt` 13 → blocks 30, 31. Functions: `resolvePath`, `readFile`, `link`, `setOpen`, `unlink`, `trim`, `eraseCells`, `overwrite`, `recoverable`.

**Queue:** `headPath(tracks, start, algo, {direction})`. SCAN goes to the edge before turning, and only if requests remain behind it. LOOK turns at the last request. SSTF ties go to the earlier request.

**Journal:** `crashAfter(mode, stepsDone)`. D = data, I = inode, B = free-block map.

**Start:** the worked example: `readFile(startFs(), '/home/ama/notes.txt')`, head on track 53.

**Missions**
1. *Find the file.* 7 reads reach the inode: inode 2, block 10, inode 11, block 11, inode 12, block 12, inode 13. Two more read the text: 9 reads, 86.7 ms from track 53. Then compare 8 blocks: `PACKED` 8.6 ms (47 tracks of travel) with `SCATTERED` 147.7 ms (872 tracks), about 17 times longer.
2. *Serve the queue.* 53; 98 183 37 122 14 124 65 67. FCFS 640. Get to 236 or less, then find 208 (LOOK, down).

   | FCFS | SSTF | SCAN down | LOOK down | SCAN up | LOOK up |
   |---|---|---|---|---|---|
   | 640 | 236 | 236 | **208** | 331 | 299 |
3. *Delete it, then try to get it back.* Hard disk: 2 blocks recoverable; overwrite block 30 and only 31 is left. SSD: 2 recoverable before TRIM, 0 after, though the cells still hold the bytes until `eraseCells`. Predict before pressing TRIM.
4. *Pull the plug.* Choose a mode and a step to crash at. Goal: find a crash that leaves broken records without a journal, then show that ordered mode never does.

   | Crash after step | 0 | 1 | 2 | 3 | 4 | 5 |
   |---|---|---|---|---|---|---|
   | No journal (I, B, D) | old | **broken** | garbage | saved | | |
   | Writeback (log, commit, I, B, D) | old | old | garbage | garbage | garbage | saved |
   | Ordered (D, log, commit, I, B) | old | old | old | saved | saved | saved |
   | Full journal (log, commit, D, I, B) | old | old | saved | saved | saved | saved |

   *old* = the file as before, new text gone. *broken* = the inode and the block map disagree. *garbage* = records agree, but the file shows whatever was in that block before.

**Admit to the student:** one platter and one head; equal tracks (real outer tracks hold more); a simple seek formula; every request is already waiting; nothing is in RAM yet; the lab's SSD refuses to return trimmed data, real drives vary; its hard disk ignores TRIM; each write lands completely; the journal case is *adding* a block, not changing old text in place.

**3D note:** the disk part (missions 1 and 2) is physical. Missions 3 and 4 are lists and records: draw them flat beside the disk.

### Check questions
1. The head is at track 50. Requests wait for 90, 20, 60 and 10, in that order. How far does it travel with shortest-seek-first?
   - 200 · **120 (correct)** · 90 · 140
   - *Why:* 60, 90, 20, 10 is 10 + 30 + 70 + 10 = 120. In order of arrival it is 200. SCAN going down first, to the edge, is 140.
2. A file has two names, `a.txt` and `b.txt`, made with a hard link. You delete `a.txt`. What happens to the data?
   - It is erased at once · Its blocks are marked free but stay readable · **Nothing: `b.txt` still leads to it (correct)** · `b.txt` becomes empty
   - *Why:* deleting removed one name. The inode still has one left, so its blocks are not free.
3. ext4 in its default (ordered) mode is adding a block to a file. The new data has reached its place, but power fails before the journal entry is committed. After restart?
   - The file has the new text · The file system is broken and must be rebuilt · **The file is as it was before, and the records agree (correct)** · The file shows part of someone else's data
   - *Why:* without the commit the change to the records never happened, so nothing points at the new block. The new text is lost; the journal protected the structure.

---

## Module 14: Protection, virtual machines and containers

### Corrections to the plan
1. **"Crash the shared kernel → every container goes, but only one VM" compares two different kernels.** A *guest* kernel crash takes one VM. A crash of the *host* kernel or hypervisor takes every VM too. Give both buttons.
2. **An app crash in a container does not hurt the others.** Only the shared kernel does. Do not let "containers share a kernel" suggest otherwise.
3. **"A house each, or flats in one building"** needs a match for each part: the building's foundations and pipes = the shared kernel; walls = namespaces; each flat's water limit = cgroups. It misleads in one way: VMs also share one piece of land, the host machine.
4. **"Containers share one": Linux containers need a Linux kernel.** On Windows and macOS, Docker Desktop runs them inside a small Linux VM. Many cloud servers do both: containers inside VMs.
5. **Permissions are not added up.** Exactly one group of three is used: owner, else group, else others. An owner with fewer rights than the group is still refused.
6. **`x` on a directory means "may pass through", not "run".** Root skips read and write checks, but cannot run a file that nobody may run.
7. **Do not say "a VM needs 1 GB".** A cut-down VM can be tiny: Firecracker reports under 5 MiB of overhead for each one, not counting what the guest itself uses. Our 1 GB is for an ordinary Ubuntu Server guest.
8. A container has no memory limit unless one is set, so one container can starve the rest.

`rwxr-x---` = 750 is right: 4+2+1, 4+0+1, 0.

### Verified facts
- One group of three is chosen, by owner, then group, then others; search permission on directories; the root exceptions: https://man7.org/linux/man-pages/man7/path_resolution.7.html
- The nine permission bits: https://man7.org/linux/man-pages/man7/inode.7.html
- Tried on Linux: a file with mode 070, owned by the user and the user's own group, gave its owner "Permission denied".
- Containers share the host's kernel, VMs boot their own; containers start in about a second; Docker Desktop's Linux VM; both are often combined: https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/
- Namespaces and control groups: https://docs.docker.com/engine/security/ , https://man7.org/linux/man-pages/man7/namespaces.7.html
- No limits by default: https://docs.docker.com/engine/containers/resource_constraints/
- KVM turns Linux into a host for VMs with their own virtual hardware: https://linux-kvm.org/page/Main_Page
- Microsoft: a container is usually a weaker security boundary than a VM: https://learn.microsoft.com/en-us/virtualization/windowscontainers/about/containers-vs-vm
- Ubuntu Server 24.04 minimum RAM: 1 GB (cloud image), 1.5 GB (ISO): https://ubuntu.com/server/docs/reference/installation/system-requirements/
- Firecracker, "<5 MiB overhead per microVM": https://firecracker-microvm.github.io/
- Inference: a host kernel crash stops all VMs on it, because KVM is part of that kernel.

### Lab spec (`m14.js`)
**Permissions:** `toOctal`, `toText`, `whichClass(file, user)`, `mayAccess(file, user, op)` → `{allowed, used}`. Always show *which* group of three was used.

**Start:** `WORKED_FILE`: `report.sh`, owner `ama`, group `src`, mode 750. Users: ama (in src), kofi (in src), esi (not), root.

| Mode | ama | kofi | esi | root |
|---|---|---|---|---|
| 750 | r w x | r x | none | r w x |
| 640 | r w | r | none | r w |
| 470 | r | r w x | none | r w x |

**Memory model (MiB)**

| Figure | Value | Where it comes from |
|---|---|---|
| Host RAM | 16384 | lab choice, a 16 GB machine |
| Kept for the host system | 1024 | lab choice |
| Each VM's own system (`guest`) | 1024 | Ubuntu's stated minimum for its cloud image |
| Each app | 256 | lab choice |
| Extra per container (`box`) | 10 | **our assumption**, no source: label it so |

- VMs: apps × (1024 + 256). Containers: apps × (256 + 10). Mixed (containers in VMs): VMs × 1024 + apps × 266.
- `packing(kind, apps, {perVm})`, `mostThatFit(kind, {perVm})`, `crash(kind, apps, what, {app, perVm})`; `kind` is `vms | containers | mixed`; `what` is `app | guest-kernel | host-kernel` (`guest-kernel` is `null` for containers on the host).

**Expected** (15360 MiB available): most that fit: 12 VMs, 57 containers. 20 apps: VMs 25600 (no), containers 5320 (yes). Of 10 apps, a host kernel crash loses all 10 either way; a guest kernel crash loses 1 VM.

**Controls:** the nine bits as switches, with user and action; then layout, number of apps, apps per VM, and three crash buttons.

**Missions**
1. *Read 750.* Predict what ama, kofi and esi may do, then test each.
2. *Set the bits:* ama reads and writes, kofi only reads, esi nothing: 640. Then try 470: ama owns the file, is in the group, and still may not write.
3. *Fit 20 apps on 16 GB.* As VMs: 25600, too much. As containers: 5320.
4. *Fit 30 apps so that one guest kernel crash loses 10 at most.* Mixed, with 5, 6 or 10 apps per VM. Ten per VM uses 11052 MiB and loses 10; five uses 14124 and loses 5. Three per VM does not fit (18220). Then crash the host kernel: all 30 go.

**Admit to the student:** memory only, no CPU or disk; each VM's memory is counted as fully reserved, though hosts can share and reclaim some; app sizes are invented; no setuid, ACLs or SELinux; crashes are certain here, while real kernels often survive an error; strong isolation between VMs is still not perfect.

### Check questions
1. A file has mode `r--rwx---`. You own it and you are in its group. Can you write to it?
   - Yes, the group may write · **No, only the owner's three bits count for you (correct)** · Yes, owners can always write · Only if you are also in "others"
   - *Why:* the first match is used, not the best one. As owner you can change the mode and then write.
2. `config.txt` must be readable and writable by its owner, readable by its group, and closed to everyone else. Which mode?
   - 750 · **640 (correct)** · 644 · 460
   - *Why:* 4+2, 4, 0. 644 lets everyone read, and 460 gives the write to the group.
3. A server runs 4 VMs with 5 containers in each. The kernel inside one VM crashes. How many of the 20 containers stop?
   - 1 · **5 (correct)** · 20 · 0
   - *Why:* those 5 share that VM's kernel. The other VMs have their own. All 20 would stop if the *host's* kernel crashed.
