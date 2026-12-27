// Unit 4 · The OS shares the CPU: processes, scheduling, synchronisation, deadlock.

// ───────────────────────── 8
const processes = {
  id: 'processes', part: 'u4', minutes: 45,
  title: 'Processes and threads',
  short: 'A process is a program being run, with its own memory. Threads are the workers inside it.',
  bigIdea: 'A process is ==a program being run==, in its own memory. It spends much of its life ==waiting==, and the threads inside it ==share that memory==.',
  teach: {
    recall: 'A device interrupts the CPU when it is ready, and a program asks the operating system for help with a system call. Those two tools let one CPU serve many programs.',
    hook: {
      q: 'Two windows of the same app are open. Is that one program or two?',
      story: [
        'At an internet café in Kumasi, a student has an essay in one browser window and a video in another. The video window crashes. The essay is untouched. A week later, in a different app, one window crashes and takes the other with it. The unsaved work is gone.',
        'Both apps had two windows open. So what did the operating system see: one thing, or two? The three steps below give you the words to answer, and explain why one essay survived.',
      ],
      fig: 'processes-two-windows',
    },
    steps: [
      {
        h: 'A program is a recipe. A process is the cooking.',
        fig: 'processes-recipe',
        t: [
          'A program is a file on the disk. Like a recipe in a closed book, it does nothing by itself. When you start it, the operating system (OS) puts its instructions in memory, gives it some memory of its own to work in, and keeps a note of the place it has reached and the files it has open. That whole activity is called a **process**. Each process gets a number, its **process ID** or PID.',
          'Two people can cook from one recipe at the same time, in two kitchens. In the same way, one program can be running as several processes. Type 2 + 2 in one calculator and 9 × 7 in the other: the sums do not mix, because each process has its own memory.',
          'So two windows are one *program*. How many *processes* they are depends on how the app was built.',
        ],
        ask: { q: 'You close one of the two calculators. What happens to the program file on the disk, and to the other calculator?', a: 'Nothing happens to either. Closing ends one process and frees its memory. The file is only the recipe, and the other process is a separate cooking of it.' },
      },
      {
        h: 'A process is running, ready or blocked',
        fig: 'processes-states',
        t: [
          { t: 'One CPU core runs one thing at a time. On the server below, 359 processes are open but only 28 are counted as running. The others are off the CPU, and there are two very different reasons why a process might be.', fig: 'm8-task-manager' },
          'A process may have work to do, but the core is busy with another. It is **ready**. Or it may be waiting for something: a file from the disk, a key press, a message. It is **blocked**. Giving the CPU to a blocked process would be a waste, since it has nothing to do until that thing arrives. A process that has the CPU now is **running**.',
          'When the file arrives, the process does not jump straight back onto the CPU. Somebody else is probably using it. It becomes **ready** and waits for its turn. The part of the OS that gives out turns is the **scheduler**, and it is the subject of the next module.',
        ],
        ask: { q: 'A chat app is open, but nobody is typing and no message is arriving. Which state is it in, and how much CPU time does it need?', a: 'Blocked. It is waiting for a key press or a message, so it needs almost no CPU time. An open app is not always a running one.' },
      },
      {
        h: 'Threads are cooks sharing one kitchen',
        fig: 'processes-threads',
        t: [
          'One process can have several workers inside it, each following its own line of instructions. Each worker is a **thread**. A browser tab might use one to draw the page while another loads a picture. Strictly, it is threads that are running, ready or blocked. A process with one thread is the simple case we used in step 2.',
          { t: 'Think of cooks in one kitchen. They share the shelves: the process’s data and open files. But each has a chopping board and a place in the recipe. For a thread, the board is its own **stack** (the notes for the functions it is inside) and the place is kept in its own **registers**.', fig: 'm8-kitchen' },
          'Sharing is quick, but it means sharing trouble. A thread that finishes goes home and the others carry on. A thread that touches memory it may not use makes the OS send a fatal **signal**, and normally that closes the whole kitchen. Other processes are other kitchens. That is why the essay survived: its window was in a different process.',
        ],
        ask: { q: 'A process has three threads. One finishes its job normally. How many are left? What if it had touched forbidden memory instead?', a: 'Two are left after a normal finish, because a finished thread ends alone. After the forbidden access none are left, because the signal ends the whole process.' },
      },
    ],
    worked: {
      title: 'Follow an editor that opens a file',
      problem: [
        'A computer has **one core**. A music player is ready to run. You start a text editor, and it opens `notes.txt` from the disk. Write down the state of both processes after each event.',
      ],
      fig: 'processes-trace-empty',
      steps: [
        { do: 'Editor: new → ready. Music: ready.', why: 'The OS has set up the editor’s memory and its record, so it could run. It has not been given the core yet.' },
        { do: 'Editor: ready → running. Music: ready.', why: 'The core is free and the scheduler picks the editor. Music could run too, but there is only one core.' },
        { do: 'Editor: running → blocked. Music: ready.', why: 'The editor makes a system call to read the file. The disk is slow, and the editor has nothing to do until the text arrives. The core is now free.' },
        { do: 'Music: ready → running. Editor: blocked.', why: 'The scheduler does not leave the core idle. This is how one core keeps two programs going.' },
        { do: 'Editor: blocked → ready. Music: running.', why: 'The disk interrupts: the file is here. The editor’s wait is over, but Music has the core. So the editor is ready, **not** running.' },
        { do: 'Music: running → ready. Editor: ready.', why: 'A timer interrupt ends Music’s turn. It still has work to do, so it goes back to ready, not to blocked.' },
        { do: 'Editor: ready → running. Music: ready.', why: 'Now the scheduler picks the editor again, and the text appears on the screen.' },
      ],
      answer: 'The editor went new, ready, running, blocked, **ready**, running. It passed through ready both times before it got the core.',
    },
    remember: 'A program is a file. A process is that program being run, with its own memory. Its threads share that memory. After a wait, the next state is ready, not running.',
  },
  lab: {
    component: 'processes', medium: '2d',
    title: 'The state board',
    intro: 'You are the operating system. Move threads between states and see which moves are refused. Then break one thread and notice **who ends with it**.',
    task: 'This is the worked example: one core, an editor and a music player. Click a card, then choose what happens to it.',
    goal: 'Complete all four missions.',
    data: {},
  },
  name: {
    misconception: {
      think: 'an open app is always running.',
      fact: 'most open apps are blocked nearly all the time, waiting for a key, a click or a message. They hold memory, but use almost no CPU time.',
    },
    terms: [
      { term: 'Process', kid: 'A program being run, with its own memory.', pro: 'An executing instance of a program: an address space, one or more threads, open files and other resources, identified by a PID.' },
      { term: 'Thread', kid: 'One worker inside a process, following its own line of instructions.', pro: 'A schedulable flow of control with its own registers (including the program counter) and stack, sharing its process’s code, global data, heap and open files.' },
      { term: 'Process states', kid: 'Running, ready or blocked: on the CPU, waiting for the CPU, or waiting for something else.', pro: 'The scheduling states of a thread, often drawn with new and terminated as a five-state model. Blocked leads to ready, never directly to running.' },
      { term: 'Process control block (PCB)', kid: 'The OS’s record card for one process.', pro: 'The kernel data structure holding a process’s ID, state, saved registers, memory map, open files and accounting data.' },
      { term: 'Context switch', kid: 'Putting one thread’s work aside and picking up another’s.', pro: 'Saving the registers of the running thread and restoring another’s. It also changes the memory map when the next thread belongs to a different process.' },
      { term: 'Signal', kid: 'A short message from the OS to a process, sometimes one that ends it.', pro: 'An asynchronous notification on Unix-like systems. The default action of SIGSEGV (invalid memory access) is to terminate the whole process.' },
      { term: 'Pipe', kid: 'A one-way tube: what one process writes, another reads.', pro: 'A kernel buffer with a read end and a write end, used for communication between processes.' },
      { term: 'Shared memory', kid: 'One piece of memory that two processes are both allowed to see.', pro: 'A region mapped into the address spaces of several processes. Access needs explicit synchronisation.' },
    ],
    body: [
      { fig: 'processes-trace', t: '**States over time.** Here is the worked example complete. The editor was open for the whole table, yet it was on the CPU in only two columns. The rest of the time it was ready or blocked, and another program could use the core.' },
      { fig: 'processes-switch', t: '**Context switching.** To change from one process to another, the kernel saves the registers of the first in its **process control block**, chooses the next, and loads that one’s registers. Then the second carries on exactly where it stopped. The switch itself does no useful work for either program, so switching too often wastes time. Two threads of one process are cheaper to switch between, because the memory map stays the same.' },
      { fig: 'processes-talk', t: '**How processes talk.** Separate memory keeps processes safe, but sometimes they must cooperate. A **pipe** lets one write and another read, with the kernel in the middle. **Shared memory** is a piece of memory both can see. It avoids copying through the kernel, but then the processes must take turns safely, which is the subject of module 10.', code: { label: 'Shell', any: `# ls writes the file names into a pipe; grep reads them and keeps some
>> ls | grep notes` } },
      { fig: 'processes-ps', t: '**Seeing it on a real computer.** On Linux, `ps` and `htop` show a letter for each state. They print **R** for both running and ready, so ten processes marked R on a four-core machine cannot all be on the CPU. The letter is for the process’s first thread, which is why a line can say S while the process’s other threads keep a core busy. A **zombie** (Z) has already ended. Only its exit status is left, waiting for the process that started it to collect it.' },
    ],
    takeaway: 'Processes are walled off from each other; threads share one process. The OS moves threads between ready, running and blocked, and a fatal signal ends every thread in the process it hits.',
  },
  check: [
    { q: 'A server has process S with 4 threads and process L with 2 threads. One thread of S writes to memory it may not use, and nothing handles the signal. How many of the 6 threads are left?', options: ['5', '3', '2', '0'], answer: 2, back: 3, why: 'The signal ends all of S, so its 4 threads go. L is another process with its own memory, so its 2 threads carry on. The answer 5 would be right if the thread had simply finished.' },
    { q: 'On a one-core computer, a video player is running. The file a text editor was waiting for arrives. What state does the editor enter?', options: ['Ready', 'Running', 'It stays blocked until the player ends', 'Terminated'], answer: 0, back: 'worked', why: 'Its wait is over, so it could run, but the core is taken. The scheduler decides when it gets the CPU. “Running” skips that step.' },
    { q: 'You start the same calculator program twice and type a different sum in each. Why do the sums not mix?', options: ['The program file is copied on the disk', 'The two are threads with separate stacks', 'Only one can be open at a time', 'Each start makes a new process with its own memory'], answer: 3, back: 1, why: 'One program, two processes. If they were threads of one process they would share its global memory, whatever their stacks held.' },
  ],
  sources: ['ostepProcess', 'dennis1966', 'ritchie1974', 'baumann2019', 'lin2024uproc'],
  live: { query: 'operating system process thread abstraction', label: 'processes and threads' },
  proposal: { field: 'processes', prompt: 'Give your mini computer more than one process. Keep a record for each: its ID, state, saved registers and program counter. Write `switch_to(pid)`, which saves the current registers and loads the next ones. **Test:** run two counting programs, switching after every instruction. Both must finish with the same totals they reach when run alone.' },
};

// ───────────────────────── 9
const scheduling = {
  id: 'scheduling', part: 'u4', minutes: 45,
  title: 'CPU scheduling',
  short: 'Many are ready, one core is free. The rule for choosing decides who waits.',
  bigIdea: 'When several processes are ready, the OS needs ==a rule for who goes next==. Every rule makes ==somebody wait==, and different rules suit different needs.',
  teach: {
    recall: 'A ready process has work to do but no core. When its wait for a file ended, the editor still had to stand in line. This module is about that line.',
    hook: {
      q: 'A clinic has one doctor and three patients. Who should go first?',
      story: [
        'It is 8 o’clock. A full examination will take 8 minutes, a wound dressing 4 minutes, and a signature on a form 1 minute. All three patients are here, in that order. The doctor can see one at a time.',
        'Most of us would say: first come, first served, as in the bank queue in the photo. But then the person who needs a single minute sits for twelve. Is there a better order? Better for whom? A CPU core faces the same choice many times a second.',
      ],
      fig: 'm9-queue',
    },
    steps: [
      {
        h: 'Draw the queue, then count the waiting',
        fig: 'scheduling-two-fcfs',
        t: [
          'Start with only two patients, both here at minute 0: A needs 5 minutes and B needs 2. The rule is **first-come, first-served** (FCFS), A is first in line, and changing patients takes no time. The chart shows who is with the doctor at each minute. It is called a **Gantt chart**.',
          'A starts at once and waits 0 minutes. B sits until minute 5, so B waits 5. The average wait is (0 + 5) ÷ 2 = 2.5 minutes. In general, a job’s **waiting time** is the time it finished, minus the time it arrived, minus the time it needed. For B: 7 − 0 − 2 = 5.',
          'In a computer the doctor is the CPU core, each patient is a job, and the minutes are the CPU time a job needs, called its **burst**.',
        ],
        ask: { q: 'A third patient C, needing 1 minute, is also here at 0 and stands behind B. How long does C wait?', a: 'C waits 7 minutes: A’s 5 and B’s 2. C finishes at 8, and 8 − 0 − 1 = 7. One long job at the front holds up everybody behind it.' },
      },
      {
        h: 'Change the order and the waits change',
        fig: 'scheduling-two-sjf',
        t: [
          'Let B go first. B waits 0 and A waits 2, so the average falls from 2.5 to 1. The doctor works the same 7 minutes. Why the gain? Whoever goes first delays everybody behind. A short job delays them only a little. This rule is **shortest job first** (SJF).',
          'If a shorter job arrives while a longer one is running, a stricter version stops the running job and switches. It is called **shortest remaining time first** (SRTF). Taking the CPU away from a running job is called **preemption**. A third rule goes by importance: with **priority** scheduling the most urgent job runs first.',
          'Nothing is free. SJF needs to know the lengths in advance, and real systems can only estimate them. And if short jobs keep arriving, a long one may never be chosen. That is **starvation**.',
        ],
        ask: { q: 'A has run for 1 of its 5 minutes when B arrives, needing 2. What does shortest remaining time first do?', a: 'A has 4 minutes left and B needs 2, so B takes over at once. A finishes its last 4 minutes afterwards.' },
      },
      {
        h: 'Taking turns answers everyone soon, at a price',
        fig: 'scheduling-two-rr',
        t: [
          'On your own computer you mind less about when a job *finishes* than about when it first *reacts*. The time from arriving to first getting the CPU is the **response time**. To keep it short, let jobs take turns. Each runs for at most one **time slice**, then goes to the back of the line. This is **round robin** (RR).',
          'With A = 5, B = 2 and a slice of 1, B first runs at minute 1. The average response is 0.5, better than shortest-first’s 1. But the average *wait* is now 2, against shortest-first’s 1, because both jobs are kept unfinished for longer.',
          'There is a second price. Each change of job is a context switch, and that takes time. If it cost a whole minute, these turns would need 4 switches and end at minute 11 instead of 7. Real switches take microseconds, but the lesson holds: very short slices waste time.',
        ],
        ask: { q: 'What does round robin become if the slice is longer than every job?', a: 'First-come, first-served. Every job finishes inside its first slice, so nobody is ever interrupted.' },
      },
    ],
    worked: {
      title: 'The clinic, two ways',
      problem: [
        { t: 'This is the clinic from the opening. Three jobs are all there at minute 0, in the order **A, B, C**. A needs 8 minutes, B needs 4, C needs 1. Switching is free. Find the average waiting time with first-come, first-served, and then with shortest job first.', fig: 'scheduling-clinic' },
      ],
      fig: 'scheduling-worked-empty',
      steps: [
        { do: 'First-come: A 0–8, B 8–12, C 12–13', why: 'Take them in line order. Each starts at the minute the one before it ends.' },
        { do: 'A: 8 − 0 − 8 = 0. B: 12 − 0 − 4 = 8. C: 13 − 0 − 1 = 12', why: 'Waiting is finish minus arrival minus the job’s own minutes. All arrivals are 0 here, but write them down: in other problems they are not.' },
        { do: '(0 + 8 + 12) ÷ 3 = 20 ÷ 3 = 6.67 minutes', why: 'Two of the three people spent a long time behind A. This is the one-minute patient from the opening, waiting twelve.' },
        { do: 'Shortest first: C 0–1, B 1–5, A 5–13', why: 'Sort by length: 1, 4, 8. The doctor still finishes at minute 13, because the work is the same.' },
        { do: 'C: 1 − 0 − 1 = 0. B: 5 − 0 − 4 = 1. A: 13 − 0 − 8 = 5', why: 'Now the long job waits for the short ones, and short ones are quick to wait for.' },
        { do: '(0 + 1 + 5) ÷ 3 = 6 ÷ 3 = 2 minutes', why: 'A lost 5 minutes. B gained 7 and C gained 12. That is why the average falls so far.' },
      ],
      answer: 'First-come, first-served averages 6.67 minutes and shortest job first averages 2. So the best order depends on what you want: respect for the line, or the least waiting in total.',
    },
    remember: 'Waiting = finish − arrival − own time. Short jobs first lowers the average wait. Taking turns gives quick first answers, but costs waiting and switching.',
  },
  lab: {
    component: 'scheduling', medium: '2d',
    title: 'The scheduler’s chart',
    intro: 'Change the **rule**, the **time slice** and the **cost of a switch** on the same three jobs. Notice that no single setting is best at everything.',
    task: 'This is the clinic from the worked example, first-come, first-served: average wait 6.67 minutes. Find better rules.',
    goal: 'Complete all four missions.',
    data: {},
  },
  name: {
    misconception: {
      think: 'first come, first served is the fair way.',
      fact: 'it is fair in one sense: it respects the order of arrival. But one long job then makes everyone behind it wait, however little they need. Taking turns is fair in another sense, since everybody gets an equal share. You have to say which fairness you mean.',
    },
    terms: [
      { term: 'Waiting time', kid: 'How long a job sat in line, not running.', pro: 'Turnaround time minus burst time. In our model it includes time lost to switches.' },
      { term: 'Turnaround time', kid: 'How long from arriving to being completely done.', pro: 'Completion time minus arrival time.' },
      { term: 'Response time', kid: 'How long until a job first gets the CPU.', pro: 'Time of first run minus arrival time.' },
      { term: 'First-come, first-served (FCFS)', kid: 'Serve in the order of the line.', pro: 'Non-preemptive scheduling by arrival order. Suffers from the convoy effect when a long burst precedes short ones.' },
      { term: 'Shortest job first (SJF, SRTF)', kid: 'The quickest job goes next.', pro: 'SJF chooses the smallest burst and does not preempt; SRTF preempts when a job with less remaining time arrives. Both need burst lengths known or predicted.' },
      { term: 'Round robin (RR)', kid: 'Everyone gets a short turn, again and again.', pro: 'Preemptive scheduling from a circular ready queue, with a fixed time slice (quantum).' },
      { term: 'Priority scheduling', kid: 'The most urgent job goes next.', pro: 'Selects by priority value, with or without preemption. In this course a lower number is more urgent. Some systems count the other way.' },
      { term: 'Preemption', kid: 'Taking the CPU from a job that has not finished.', pro: 'Moving a running thread to ready involuntarily, usually after a timer interrupt or when a more eligible thread becomes ready.' },
      { term: 'Starvation', kid: 'Never being chosen, because others always go first.', pro: 'Indefinite postponement of a ready thread. A common remedy is ageing: raising priority with time waited.' },
    ],
    body: [
      { fig: 'scheduling-compare', t: '**The same three jobs under five rules.** All arrive at 0 and switching is free. Shortest-first has the lowest average wait and round robin has the quickest first response. The formula is the same for every rule:', code: { label: 'Python', any: `# end, arrival and burst are lists, one entry per job
turnaround = [e - a for e, a in zip(end, arrival)]
>> waiting = [t - b for t, b in zip(turnaround, burst)]
print(sum(waiting) / len(waiting))` } },
      { fig: 'scheduling-late', t: '**When jobs arrive late.** Now A arrives at 0, B at 1 and C at 2. Shortest remaining time first interrupts A for B, and B for C. The average wait is 2 and the average response is 0. So waiting and response often pull against each other, but not always.' },
      { fig: 'scheduling-mlfq', t: '**Multilevel feedback queues.** A real OS does not know how long a job will be, so it watches and learns. Every new job starts in the top queue. If it uses up its time there, it looks like a long job and moves down a queue. A job that keeps stopping to wait for keys stays near the top and feels quick. From time to time everybody is moved back to the top, so that nobody starves.' },
      { fig: 'scheduling-share', t: '**What Linux does today.** Normal Linux tasks use a scheduler called **EEVDF**, which began replacing the older CFS in version 6.6. It tracks how much CPU time each task is owed and, among the tasks that are owed some, picks the one whose turn is due soonest. It is none of the simple rules above, but it answers the same two questions: who has had too little, and who is in a hurry?' },
    ],
    takeaway: 'Always state the arrival times, the order and the cost of switching before you give an average. Shortest-first minimises waiting if you know the future. Round robin gives quick responses, and its slice must be long compared with a switch.',
  },
  check: [
    { q: 'Jobs of 6, 3 and 3 minutes all arrive at 0, in that order. Switching is free. What is the average waiting time with shortest job first?', options: ['5', '4', '7', '3'], answer: 3, back: 'worked', why: 'They run 3, 3, 6, so the waits are 0, 3 and 6, and 9 ÷ 3 = 3. First-come would give 0, 6 and 9, an average of 5. The 7 is the average turnaround time.' },
    { q: 'A (10 minutes) starts at 0. B (2 minutes) arrives at 3. Switching is free. Under shortest *remaining* time first, how long does each wait?', options: ['A 0, B 7', 'A 2, B 0', 'A 5, B 0', 'A 2, B 3'], answer: 1, back: 2, why: 'At minute 3, A has 7 left and B needs 2, so B takes over at once. A waits only those 2 minutes. “A 0, B 7” is what happens when a running job is never interrupted.' },
    { q: 'Jobs of 6, 3 and 3 minutes all arrive at 0, in that order. They run with round robin, slice 3, and each switch costs 1 minute. When does the last one finish?', options: ['12', '14', '15', '16'], answer: 2, back: 3, why: 'The turns are A, B, C, A. That is 3 switches, so 12 + 3 = 15. The answer 16 charges a switch before the first job, but nothing was running then.' },
  ],
  sources: ['ostepSched', 'corbato1962', 'liu1973', 'eevdfDoc', 'skyloft2024'],
  live: { query: 'CPU scheduling operating system latency', label: 'CPU scheduling' },
  proposal: { field: 'scheduling', prompt: 'Give your mini computer a scheduler. Keep a ready queue and add `next_process(rule, slice)` for first-come and round robin. Print a Gantt chart as text and the average waiting time. **Test:** jobs of 8, 4 and 1 at time 0 with free switching must average 6.67 with first-come, and 4 with round robin and a slice of 1.' },
};

// ───────────────────────── 10
const sync = {
  id: 'sync', part: 'u4', minutes: 45,
  title: 'Synchronisation',
  short: 'When two threads change the same value at once, one change can be lost. A lock prevents it.',
  bigIdea: 'One line of code is ==usually several steps==. If another thread cuts in between them, a change can be ==lost==. A ==lock== lets one thread in at a time.',
  teach: {
    recall: 'Threads share memory, and the scheduler can take the CPU away at almost any moment. Put those two facts together and something surprising can happen.',
    hook: {
      q: 'Two people withdraw from one wallet at the same moment. What can go wrong?',
      story: [
        'A family wallet holds 100 cedis. Adjoa withdraws 30 in Takoradi. In the same second, her brother withdraws 50 in Tamale. Both are paid, so 80 cedis have gone out and 20 should be left. The screen says **70**.',
        'Nobody cheated and no line of the program has a typing mistake. Run it again tomorrow and it may show 20, as it should. How can a correct-looking program give a wrong answer, and only sometimes? (This wallet is a small model for learning, not any company’s real system.)',
      ],
      fig: 'm10-momo-kiosk',
    },
    steps: [
      {
        h: 'One line is really three steps',
        fig: 'sync-three-steps',
        t: [
          'Think of the balance as a number on a shared whiteboard. To take off 30, you read the number, work out the answer on your own scrap paper, then go back and write the new number up. That is three separate actions.',
          'A thread does the same. The line `balance = balance − 30` looks like one action, but the CPU usually does its arithmetic in registers, not in memory. So it **reads** the balance into a register, **changes** the register, and **writes** it back. You met these as LOAD, ADD and STORE in module 4.',
          'Remember from module 8 that each thread has its *own* registers but all threads share memory. In our picture, everybody has their own scrap paper, but there is only one whiteboard.',
        ],
        ask: { q: 'A thread has done steps 1 and 2 of `balance = balance − 30`, starting from 100. What number is in its register, and what does another thread see if it reads the balance now?', a: 'The register holds 70, but the balance in memory is still 100. Nothing shared changes until step 3, so the other thread reads 100.' },
      },
      {
        h: 'Another thread can cut in between',
        fig: 'sync-cut-in',
        t: [
          'A post has 10 likes, and two people tap Like at the same moment. The first thread reads 10. Then its turn on the CPU ends, or a second core is working at the same time. The second thread reads 10 too, adds 1 and writes 11. When the first thread carries on, its register still holds the *old* 10. It adds 1 and writes 11. Two likes, but the count went up by one.',
          'The last write covers the one before it. When the result depends on who happens to go first, the bug is called a **race condition**. The stretch of code where the shared value is being read and changed is the **critical section**.',
          'Races are hard to find because most of the time nobody cuts in at the bad moment. The program passes its tests and fails on a busy day.',
        ],
        ask: { q: 'Is there an order in which the two likes are counted correctly without any protection?', a: 'Yes. If one thread finishes all three steps before the other begins, the count goes 10, 11, 12. That is why the bug appears only sometimes.' },
      },
      {
        h: 'A lock lets one in at a time',
        fig: 'sync-lock-lanes',
        t: [
          { t: 'The three steps must not be mixed with anybody else’s. So we put a **lock** on the critical section, like a key for a room with space for one. A thread takes the lock, does its work and gives the lock back. If the lock is taken, the next thread is blocked until it is free. Only one can be inside, so the steps cannot interleave.', fig: 'm10-padlock' },
          'Two rules make it work. First, **every** thread that touches the value must take the **same** lock. A lock on a gate does nothing if one person climbs over the wall.',
          { t: 'Second, the question “is there enough?” must be **inside** the lock with the update. Suppose a wallet holds 40 and two people want 30 each. If both ask before taking the lock, both see 40, both go ahead, and the balance ends at −20.', code: { label: 'Python', any: `with lock:                         # take the lock; it is given back at the end
>>     if balance >= amount:          # the check ...
>>         balance = balance - amount # ... and the update, both inside
        pay_out(amount)` } },
        ],
        ask: { q: 'With the lock in place, what does the second person in the “40 and two times 30” case see?', a: 'They wait until the first has finished, then read 10. The check fails, 10 is less than 30, and the withdrawal is refused. The balance stays at 10.' },
      },
    ],
    worked: {
      title: 'How the wallet came to show 70',
      problem: [
        'The balance is **100**. Thread 1 withdraws **30** and thread 2 withdraws **50**, with no lock. The steps happen in this order: thread 1 once, thread 2 three times, then thread 1 twice. Fill in the table.',
      ],
      fig: 'sync-worked-empty',
      steps: [
        { do: 'Thread 1 reads: its register = 100', why: 'Step 1 of 3 for thread 1. Then its turn ends. It will remember this 100.' },
        { do: 'Thread 2 reads: its register = 100', why: 'The balance has not changed yet, so thread 2 sees 100 as well.' },
        { do: 'Thread 2 changes: 100 − 50 = 50', why: 'This is on its own scrap paper. The balance is still 100.' },
        { do: 'Thread 2 writes: balance = 50, and pays out 50', why: 'So far everything is right: 100 − 50 = 50.' },
        { do: 'Thread 1 changes: 100 − 30 = 70', why: 'Its register still holds the old 100. It does not know that the balance is now 50.' },
        { do: 'Thread 1 writes: balance = 70, and pays out 30', why: 'The write covers the 50. The record of thread 2’s withdrawal is gone.' },
        { do: 'Check: 100 − 30 − 50 = 20, but the balance says 70', why: '80 has been paid out, but only 30 was recorded. The balance is 50 too high, exactly the withdrawal that was lost.' },
      ],
      answer: 'The balance ends at 70 instead of 20. If thread 2 had written last, it would have ended at 50. The last write decides.',
    },
    remember: 'Read, change, write: three steps, and another thread can cut in between. Put the check and the update inside one lock, and make every thread use it.',
  },
  lab: {
    component: 'sync', medium: '2d',
    title: 'You choose who goes next',
    intro: 'You are the scheduler: choose which thread takes the next step. Notice that the **same code** ends with different balances, until the lock takes the bad orders away.',
    task: 'This is the worked example: balance 100, withdrawals of 30 and 50, no lock.',
    goal: 'Complete all four missions.',
    data: {},
  },
  name: {
    misconception: {
      think: '`balance = balance + 1` is one step.',
      fact: 'it is usually compiled to three: read, change, write. Some processors have a single instruction that adds to memory, but with several cores even that is safe only in its special **atomic** form.',
    },
    terms: [
      { term: 'Race condition', kid: 'A bug where the answer depends on who happens to go first.', pro: 'Correctness that depends on the relative timing of threads accessing shared state, at least one of them writing.' },
      { term: 'Critical section', kid: 'The part of the code that touches the shared thing.', pro: 'Code that accesses shared state and must not be executed by more than one thread at a time.' },
      { term: 'Mutual exclusion', kid: 'If one is in, the others stay out.', pro: 'The property that at most one thread is inside a given critical section at any moment.' },
      { term: 'Lock (mutex)', kid: 'A key that only one thread can hold.', pro: 'An object with acquire and release operations. Acquire waits while another thread holds it. Built on atomic hardware instructions.' },
      { term: 'Atomic', kid: 'Done all at once; nobody can see it half-finished.', pro: 'An operation that appears indivisible to other threads, such as an atomic fetch-and-add.' },
      { term: 'Semaphore', kid: 'A counter of permits. Take one to enter, give it back when you leave.', pro: 'An integer with atomic wait (P) and post (V) operations; wait blocks when no permit is available. Initialised to 1 it can serve as a lock.' },
      { term: 'Condition variable', kid: 'A place to sleep until somebody says that things have changed.', pro: 'Used with a lock: wait atomically releases the lock and sleeps, then re-acquires it before returning. The condition must be rechecked in a loop.' },
      { term: 'Producer–consumer problem', kid: 'One puts things in a shared list, another takes them out, and neither may break it.', pro: 'Also the bounded-buffer problem: coordinating threads that add to and remove from a finite shared queue.' },
    ],
    body: [
      { fig: 'sync-orders', t: '**Every order, counted.** Two threads with three steps each can be mixed in 20 ways, and only 2 of them end at the right balance. That does *not* mean 90% of real runs fail, because the orders are not equally likely. It means that luck is all that protects you. Locking only one of the threads still leaves wrong endings.' },
      { fig: 'sync-semaphore', t: '**Semaphores.** A **semaphore** is a counter of permits. Taking a permit lowers it, giving one back raises it, and a thread that finds none left must wait. If it starts at 1 it behaves like a lock. If it starts at 2, two threads can be inside together: right for two identical printers, wrong for one balance.' },
      { fig: 'sync-buffer', t: '**Producer and consumer.** One thread adds orders to a list and another removes them. A lock protects the list, but the consumer also needs a way to sleep while the list is empty. A **condition variable** does that. `wait()` gives the lock back while the thread sleeps and takes it again on waking. The test is a `while`, not an `if`, because the list may be empty again by the time the thread runs.', code: { label: 'Python', any: `with not_empty:                # a condition variable, which carries its own lock
>>     while not orders:          # check again after every wake-up
        not_empty.wait()       # gives the lock back and sleeps
    order = orders.pop(0)` } },
      { fig: 'sync-deposit', t: '**Who loses depends on what is lost.** Lose the record of a withdrawal and the balance is too high. Lose a deposit and it is too low. In other machines the cost is worse. Race conditions were among the software faults behind the Therac-25 radiation accidents of the 1980s, in which patients received massive overdoses. Real payment systems use database transactions, which apply the same idea as our lock.' },
    ],
    takeaway: 'Find the shared value, find every place that reads and changes it, and guard them all with one lock, with the check inside. A lock that somebody ignores protects nothing.',
  },
  check: [
    { q: 'A wallet holds 200. One thread deposits 50 while another withdraws 80, with no lock. Which final balance is **impossible**?', options: ['170', '70', '250', '120'], answer: 1, back: 'worked', why: 'The correct result is 170. If the withdrawal is lost you get 250, and if the deposit is lost you get 120. No order takes away 130, so 70 cannot happen.' },
    { q: 'The withdraw code takes a lock. The monthly-fee code changes the same balance without it. What is true?', options: ['Safe, because one lock exists', 'Safe if the fees are small', 'The fee code will be blocked automatically', 'Still unsafe: the fee code can cut in between'], answer: 3, back: 3, why: 'A lock stops only the code that asks for it. The fee code never asks, so it can read or write in the middle of a withdrawal.' },
    { q: 'A balance is 100. Two withdrawals, 70 and 60, each check “is there enough?” and *then* take the lock to subtract. What can happen?', options: ['Both pass the check and the balance ends at −30', 'Nothing wrong: the lock protects the balance', 'Both are refused', 'They wait for each other for ever'], answer: 0, back: 3, why: 'Both can see 100 before either subtracts. The lock then makes the two subtractions tidy, but both still happen. The check and the subtraction must be inside the lock together.' },
  ],
  sources: ['dijkstra1965', 'hoare1974', 'leveson1993', 'lu2008', 'ozz2024'],
  live: { query: 'concurrency bugs data race detection', label: 'race conditions' },
  proposal: { field: 'sync', prompt: 'Add a shared balance and a lock to your mini computer. Write withdraw as separate read, change and write steps, so that your scheduler can switch between them. **Test:** start at 100, withdraw 30 and 50, and try every order. Without the lock you must see 20, 50 and 70. With it, only 20.' },
};

// ───────────────────────── 11
const deadlock = {
  id: 'deadlock', part: 'u4', minutes: 40,
  title: 'Deadlock',
  short: 'Each thread holds what another one needs, and all of them wait for ever.',
  bigIdea: 'A deadlock is a ==circle of waiting==: each thread holds something the next one needs. ==Break one link== and it cannot happen.',
  teach: {
    recall: 'A lock keeps other threads out until it is given back. That is safe with one lock. With two locks, waiting itself can become the problem.',
    hook: {
      q: 'Four cars meet in the middle of a junction, each waiting for the next. Who moves?',
      story: [
        'The traffic lights are off and four drivers roll into the junction at the same time. Each car now stands on one piece of road and needs the next piece, where another car is standing. Nobody can go forward and nobody will reverse.',
        'No car has broken down. Every driver is doing something reasonable: waiting for the road ahead to clear. Yet they could sit there all day. Programs get into exactly this state. How does it start, and how can it be made impossible?',
      ],
      fig: 'm11-gridlock',
    },
    steps: [
      {
        h: 'Holding one thing while wanting another',
        fig: 'deadlock-line',
        t: [
          'Each car *holds* the piece of road under it and *wants* the piece in front. Threads do the same with locks. To move money from wallet A to wallet B, a thread must lock both, so it takes lock A and then asks for lock B. For a moment it holds one and wants another.',
          'We can draw this. **Threads are circles** and **resources are boxes**: a resource is anything only a limited number can use at once, such as a lock or a printer. An arrow from a circle to a box means “this thread is **waiting for** that resource”. An arrow from a box to a circle means “this resource is **held by** that thread”.',
          'In the picture, T1 holds A and waits for B, and B is held by T2. That is not a disaster. T2 is not waiting for anybody. It will finish and give B back, and then T1 continues.',
        ],
        ask: { q: 'Follow the arrows in the picture, starting at lock A. Where do they end, and why is that good news?', a: 'A → T1 → B → T2, and there they stop. T2 is waiting for nothing, so it can finish and release B. A line of waiting always has somebody at the end who can move.' },
      },
      {
        h: 'The waiting closes into a circle',
        fig: 'deadlock-circle',
        t: [
          { t: 'Now T2, still holding B, asks for A. T1 cannot give A back until it gets B. T2 cannot give B back until it gets A. Follow the arrows and you return to where you started, just like the four cars. This is a **deadlock**. It is not slowness: more time or a faster CPU will never end it.', fig: 'deadlock-junction' },
          'Threads outside the circle carry on, unless they ask for something held inside it. That is why a deadlocked program can look merely slow: part of it still works.',
          'When every resource is a single one, a circle always means deadlock. When there are several copies, such as two identical printers, a circle is only a warning. Somebody outside the circle may hold a copy and give it back, and that opens the circle.',
        ],
        ask: { q: 'T1 and T2 are deadlocked over A and B. T3 is using the printer. What happens to T3? What if T3 now asks for A?', a: 'T3 carries on as long as it needs nothing from the circle. If it asks for A it waits too, and since A will never be released, T3 is stuck behind the deadlock.' },
      },
      {
        h: 'Break any one condition',
        fig: 'deadlock-conditions',
        t: [
          'Four things must all be true for a deadlock. Only one can use the resource at a time (**mutual exclusion**). A thread holds one while waiting for another (**hold and wait**). Nobody can take a resource away by force (**no preemption**). And the waiting forms a circle (**circular wait**). Remove any one and deadlock is impossible.',
          'For locks, the usual choice is to break the circle with a **lock order**. Give every lock a place in a list, and let every thread take locks only in that order: A before B, always. Then somebody who holds B never waits for A, so the last arrow of the circle can never be drawn.',
          'The rule has a price. A thread that holds B and discovers that it needs A must give B back and start again with A. And it protects only if every thread obeys it.',
        ],
        ask: { q: 'Both threads now take A first and then B. T1 has A. What does T2 hold while it waits?', a: 'Nothing. T2’s first request is for A, so it waits empty-handed. T1 can take B, finish and release both, and then T2 goes ahead.' },
      },
    ],
    worked: {
      title: 'Two threads, two locks, opposite orders',
      problem: [
        'T1 moves money from wallet A to wallet B, so it takes lock **A, then B**. T2 moves money the other way, so it takes lock **B, then A**. T3 only wants the printer. There is one of each. Draw the arrows as the requests come in.',
      ],
      fig: 'deadlock-worked-empty',
      steps: [
        { do: 'T1 asks for A: granted. Draw A → T1', why: 'A was free. The arrow from the box to the circle says that A is held by T1.' },
        { do: 'T2 asks for B: granted. Draw B → T2', why: 'B was free too. So far nobody is waiting and nothing is wrong.' },
        { do: 'T1 asks for B: waits. Draw T1 → B', why: 'B is held by T2. The arrow from the circle to the box says that T1 is waiting for B. T1 stops here, still holding A.' },
        { do: 'T2 asks for A: waits. Draw T2 → A', why: 'A is held by T1, which is stopped. Now T2 stops as well, still holding B.' },
        { do: 'Follow the arrows: T1 → B → T2 → A → T1', why: 'We are back where we began. There is one of each lock, so this circle is a deadlock.' },
        { do: 'T3 asks for the printer: granted. Draw Printer → T3', why: 'T3 is not in the circle and needs nothing from it, so it carries on.' },
        { do: 'Repair: make T2 also take A before B', why: 'T2’s first request is then for A. It waits, but holds nothing. T1 gets B, finishes and releases both. The circle cannot form.' },
      ],
      answer: 'T1 and T2 are deadlocked in the circle T1 → B → T2 → A → T1, while T3 is not affected. Taking the locks in one agreed order prevents it.',
    },
    remember: 'Deadlock is a circle of waiting that never ends by itself. It needs four conditions at once. One lock order for everybody breaks the circle.',
  },
  lab: {
    component: 'deadlock', medium: '2d',
    title: 'The resource graph',
    intro: 'Choose a thread, then what it asks for, and watch the arrows. Notice when the waiting becomes a **circle**, and what it takes to open it.',
    task: 'These are the three threads from the worked example. Click a thread, then a resource.',
    goal: 'Complete all four missions.',
    data: {},
  },
  name: {
    misconception: {
      think: 'a deadlock just means that the program is slow.',
      fact: 'a slow program finishes in the end. The threads in a deadlock never will, however long you wait. It can look like slowness only because the threads outside the circle still run.',
    },
    terms: [
      { term: 'Deadlock', kid: 'Everybody in a circle waits for the next one, so nobody ever moves.', pro: 'A state in which each thread of a set waits for an event that only another thread of the set can cause.' },
      { term: 'Hold and wait', kid: 'Keeping one thing while waiting for another.', pro: 'A thread holds at least one resource while requesting more. It can be prevented by acquiring everything at once.' },
      { term: 'No preemption', kid: 'Nobody may take your things by force.', pro: 'A resource is released only voluntarily by its holder. Taking a lock by force may leave data half-changed unless the work can be undone.' },
      { term: 'Circular wait', kid: 'The waiting goes round in a circle.', pro: 'A chain of threads in which each waits for a resource held by the next, and the last for one held by the first.' },
      { term: 'Resource-allocation graph', kid: 'A picture of who holds what and who waits for what.', pro: 'A directed graph with request edges (thread → resource) and assignment edges (resource → thread). With single-instance resources, a cycle is equivalent to deadlock.' },
      { term: 'Lock ordering', kid: 'Everybody takes the locks in the same agreed order.', pro: 'A total or partial order on locks that every thread follows, which makes circular wait impossible among those locks.' },
      { term: 'Safe state', kid: 'There is still some order in which everyone can finish.', pro: 'A state with at least one sequence in which each thread can obtain its declared maximum and complete. The banker’s algorithm grants only requests that keep the state safe.' },
      { term: 'Deadlock detection and recovery', kid: 'Let it happen, find it, then break it.', pro: 'Searching periodically for deadlocked threads or transactions, then ending or rolling back a chosen victim.' },
    ],
    body: [
      { fig: 'deadlock-copies', t: '**A circle that is not a deadlock.** Here R1 and R2 have two copies each. The arrows T1 → R1 → T3 → R2 → T1 make a circle. But T2 also holds a copy of R1 and is waiting for nothing. When T2 finishes, its copy goes to T1 and the circle opens. So with several copies, ask a better question than “is there a circle?”: **can the threads that are not waiting finish, and does that free enough for the others?**' },
      { fig: 'deadlock-order', t: '**Prevention by lock order.** The simplest way to obey an order is to sort the locks before taking them. Below, both transfers lock the lower-numbered wallet first, whichever way the money goes. Tools can help: the Linux kernel’s lock checker reports locks that have been taken in opposite orders, even if no deadlock happened that time.', code: { label: 'Python', any: `def transfer(a, b, amount):          # a and b are two different wallets
>>     first, second = sorted([a, b], key=lambda w: w.number)
    with first.lock:                 # always the lower number first
        with second.lock:
            a.balance -= amount
            b.balance += amount` } },
      { fig: 'deadlock-banker', t: '**Avoidance, the banker’s idea.** A careful banker lends only while there is still some order in which every customer can finish and repay. That is a **safe state**. The system must know each thread’s largest possible need in advance, and it makes a request wait if granting it would leave the state unsafe. Unsafe does not mean deadlocked. It means that you can no longer be sure. General-purpose systems seldom do this, because they do not know the needs in advance.' },
      { fig: 'deadlock-strategies', t: '**Four ways to live with it.** Databases often use detection: they find the circle, choose one transaction as the victim and undo it, so its half-finished changes disappear. Ending an ordinary thread by force is more dangerous, because nothing undoes its half-finished work.' },
    ],
    takeaway: 'Draw who holds and who waits. One copy of each and a circle means deadlock. Several copies and a circle means check further. Prevent it by agreeing on one lock order.',
  },
  check: [
    { q: 'T1 holds A and wants B. T2 holds B and wants C. T3 holds C and is still running. Each lock has one copy. Is this a deadlock?', options: ['Yes, two threads are waiting', 'Yes, all the locks are taken', 'No: T3 can finish, then T2, then T1', 'No, because three threads cannot deadlock'], answer: 2, back: 1, why: 'The waiting makes a line, not a circle, and T3 at the end can still move. It would become a deadlock if T3 asked for A or B.' },
    { q: 'The rule is “take locks in the order A, B, C”. A thread holds C and finds that it needs A. What should it do?', options: ['Release C, take A, then take C again', 'Ask for A while holding C', 'Take B first, then A', 'Wait until C is free'], answer: 0, back: 3, why: 'Holding a later lock while waiting for an earlier one is how a circle forms. After taking C again it must recheck what C protects, because it may have changed in the meantime.' },
    { q: 'A lab has 2 identical printers and 2 identical scanners. The graph has a circle, but a student outside it holds a printer and is waiting for nothing. What can you say?', options: ['It is certainly a deadlock', 'A circle can never form with two of each', 'Nothing can be printed until everything restarts', 'It may clear: when that student finishes, the printer can go to someone in the circle'], answer: 3, back: 2, why: 'With several copies a circle is a warning, not proof. Certain deadlock would need every copy to be held by somebody who is stuck.' },
  ],
  sources: ['coffman1971', 'dijkstra1971', 'holt1972', 'ostepBugs', 'saioc2025'],
  live: { query: 'deadlock detection concurrent programs', label: 'deadlock' },
  proposal: { field: 'deadlock', prompt: 'Teach your mini computer to notice a deadlock. Keep a record of who holds and who waits for each lock, and write `find_circle()`, which follows the arrows and reports a circle. **Test:** T1 takes A then B, T2 takes B then A, switching after every request. It must report T1 and T2. With both taking A first, it must report nothing and both must finish.' },
};

export const U4 = [processes, scheduling, sync, deadlock];
