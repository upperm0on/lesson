// Unit 3 · Memory and devices: cache, io.

export const U3 = [
  // ───────────────────────── 6
  {
    id: 'cache', part: 'u3', minutes: 35,
    title: 'The memory hierarchy and cache',
    short: 'A small fast memory beside the CPU hides how slow the big one is, as long as programs read things in a sensible order.',
    bigIdea: 'Keep what you will need soon in a ==small, fast memory== close to the CPU. The few reads that ==miss== it decide how fast the program runs.',
    teach: {
      recall: 'In the pipeline, a load followed straight away by an instruction that uses its value cost one lost cycle. That assumed memory answers within a cycle. Main memory is far slower than that, so today we ask why the CPU is not waiting nearly all the time.',
      hook: {
        q: 'Why does a trader keep some stock on the table and the rest in the store?',
        story: [
          'A trader sells plantain, oil and tinned food in the market. The space around her holds perhaps forty kinds of goods, and we will call it her table. The rest of her stock, many times more, sits in a store two streets away. When a customer asks for something on the table, it takes a few seconds. When it is not there, someone has to walk to the store and back.',
          'Nearly all her stock is in the store, and yet most customers are served in seconds. She cannot know what the next customer will ask for. So how does such a small table do so well? Your computer has the same problem and uses the same answer.',
        ],
        fig: 'm6-market-stall',
      },
      steps: [
        {
          h: 'Fast memory is small, and big memory is slow',
          t: [
            { fig: 'm6-ram', t: 'Why not build one memory that is both big and fast? The circuits themselves are in the way. The fastest ones hold each bit in a loop of about six transistors, like the flip-flop you met in Module 3. They take a lot of space on the chip. **RAM** stores a bit as a tiny electric charge, using one transistor. That is small and cheap, so you can have billions of them, but the weak charge takes time to read.' },
            'Size costs time as well. In a bigger memory, a signal has further to travel and there is more to choose from. Forty things on a table are quick to search; a warehouse is not.',
            'So computers use both. A small, fast memory called the **cache** sits on the CPU chip, and the big, slow RAM sits outside it. Real machines have several layers, each bigger and slower than the one above. This is the **memory hierarchy**. In our story the cache is the table and RAM is the store.',
          ],
          fig: 'cache-pyramid',
          ask: { q: 'A company offers a cache as large as your whole RAM, 16 GB, and says it will be just as quick as today’s small cache. Should you believe it?', a: 'No. A small cache is quick partly **because** it is small: short wires and few places to look. At 16 GB the signals travel further and there is much more to choose from, so it would be slower. It would also need about six transistors for every bit, which makes a huge and very expensive chip.' },
        },
        {
          h: 'Keep close what you will need soon',
          t: [
            'The hardware cannot know the future, so it relies on two habits that most programs have. First, something used now is often used again soon, like the counter in a loop. This is **temporal locality** (closeness in time). So after a slow trip to RAM, the cache keeps a copy.',
            'Second, if a program reads one number, it often reads the number next to it, as when it walks through a list. This is **spatial locality** (closeness in space). So the cache never fetches one number alone. It brings a whole **block** of neighbours, as the trader carries a full carton back from the store. With 4-byte numbers and 16-byte blocks, one slow trip brings four numbers. If you read them in order, the first is slow and the next three are already on the table.',
            'The order matters. The C language stores a grid of numbers row by row. Walk along a row and you use all four numbers in each block. Walk down a column and every step jumps to a different block. If the cache is too small to keep one block from every row, each block is pushed out before you come back for its other three numbers. The trip fetched four and you used one.',
          ],
          fig: 'cache-walks',
          ask: { q: 'A program picks 4-byte numbers at random from a huge list, never the same one twice. How much does the cache help it?', a: 'Hardly at all. There is no reuse, so temporal locality gives nothing. The neighbours that came with each block are almost never asked for, so spatial locality gives nothing either. Nearly every read is a slow trip. A cache speeds up programs with good habits, not all programs.' },
        },
        {
          h: 'A few misses decide the speed',
          t: [
            'When the CPU wants a number, it looks in the cache first. If the number is there, that is a **hit**, and it takes about 1 ns (one billionth of a second). If not, that is a **miss**. The CPU has already spent the 1 ns looking, and now it waits an ==extra 100 ns== for RAM. So a miss takes 101 ns in all. (These are round numbers, close to real ones.)',
            'Every read pays the 1 ns. Only the misses pay the extra 100. So the average time is `1 + miss rate × 100`. With 3% misses that is 1 + 3 = 4 ns. With 1% misses it is 1 + 1 = 2 ns. Hits only went from 97% to 99%, which sounds like nothing, but the memory became twice as fast. This is why we watch the **miss rate**.',
            { t: 'Why do misses happen? Some blocks have never been fetched before. Others were pushed out. To be quick, a simple cache does not search everywhere: each block has ==one slot where it may sit==, as if milk always goes in the left corner of the table. Two blocks that share a slot keep pushing each other out, even when the other slots are empty. Some caches therefore give each block a choice of two or more slots, and throw out the one used longest ago.', fig: 'cache-slots' },
            'Now we can answer the trader’s question. A small table does well because customers ask for the same things again and again, and for things that go together. What slows her day is the number of walks to the store.',
          ],
          fig: 'cache-miss-rate',
          ask: { q: 'Program A misses 2% of the time and program B misses 4%. Is B’s average memory time about the same, or much worse?', a: 'Much worse. A averages 1 + 0.02 × 100 = 3 ns. B averages 1 + 0.04 × 100 = 5 ns. Their hit rates, 98% and 96%, look almost equal, but B waits 67% longer for memory.' },
        },
      ],
      worked: {
        title: 'Reading one number ten times',
        problem: 'A loop reads the same number ten times. The cache starts empty. A hit takes 1 ns. A miss takes an extra 100 ns on top of that. What is the average time for one read?',
        fig: 'cache-ten-reads',
        steps: [
          { do: 'Read 1 is a miss: 1 + 100 = **101 ns**', why: 'The CPU looks in the cache first, which takes 1 ns. The cache is empty, so it then waits an extra 100 ns for RAM. The block is now kept in the cache.' },
          { do: 'Reads 2 to 10 are hits: 9 × 1 = **9 ns**', why: 'The number is already in the cache, so each of these nine reads takes 1 ns. This is temporal locality at work.' },
          { do: 'Total: 101 + 9 = **110 ns**', why: 'One slow read costs far more than the nine quick ones together.' },
          { do: 'Average: 110 ÷ 10 = **11 ns**', why: 'Share the total equally among the ten reads.' },
          { do: 'Miss rate: 1 ÷ 10 = 0.1 = **10%**', why: 'One read in ten missed. We need this for the short way.' },
          { do: 'Check: 1 + 0.1 × 100 = 1 + 10 = **11 ns**', why: 'Every read pays 1 ns to look, and one read in ten pays the extra 100, which is 10 ns when shared out. Both ways agree. If you ever get 10.9, you forgot that the missing read also paid the 1 ns.' },
        ],
        answer: '11 ns on average. Nine reads out of ten took only 1 ns, but the single miss made the average eleven times longer than a hit.',
      },
      remember: 'Average time = hit time + miss rate × the extra time for a miss. Read neighbours one after another, so that each slow trip brings numbers you will really use.',
    },
    lab: {
      component: 'cache', medium: '2d',
      title: 'Eight by eight numbers, four slots',
      intro: 'The memory is on the left and the cache on the right. Change **one thing at a time** and watch the misses.',
      task: 'Start with the worked example. Then read a whole grid in two orders.',
      goal: 'Complete all four missions.',
      data: { rows: 8, cols: 8, bytes: 4, hit: 1, penalty: 100, start: { size: 64, block: 16, ways: 1 }, sizes: [64, 128, 256], blocks: [4, 16, 32, 64], ways: [1, 2, 4, 8], stepMs: 55, target: 26 },
    },
    name: {
      misconception: {
        think: '“RAM is the fast part of a computer, so memory speed does not matter.”',
        fact: 'RAM is fast compared with a disk, but slow compared with the CPU. In the 100 ns or so of one trip to RAM, a CPU running at 3 GHz goes through about 300 clock cycles. Programs feel fast because most reads never reach RAM.',
      },
      terms: [
        { term: 'Memory hierarchy', kid: 'Layers of memory: small and fast at the top, big and slow at the bottom.', pro: 'Registers, L1, L2 and L3 caches, main memory and storage, ordered by rising capacity and access time and falling cost per bit.' },
        { term: 'Block (cache line)', kid: 'The group of neighbours fetched together in one trip.', pro: 'The fixed-size unit moved between cache and the next level. 64 bytes is common in real machines; our lab starts with 16.' },
        { term: 'Hit rate and miss rate', kid: 'The share of reads found in the cache, and the share that are not.', pro: 'Hits ÷ accesses and misses ÷ accesses. They add up to 1.' },
        { term: 'Miss penalty', kid: 'The extra wait when the cache does not have it.', pro: 'The time added to the hit time to fetch a block from the next level. Here 100 ns, so a miss takes 101 ns in all.' },
        { term: 'Average memory access time', kid: 'What one read costs on average, hits and misses together.', pro: 'AMAT = hit time + miss rate × miss penalty.' },
        { term: 'Locality', kid: 'The habit of using the same things again (temporal) and things next to them (spatial).', pro: 'Temporal: a recently used address is likely to be used again soon. Spatial: addresses near a recent one are likely to be used soon.' },
        { term: 'Set and way', kid: 'A set is the group of slots where a block may sit. The ways are how many slots it can choose from.', pro: 'Set = block number mod number of sets. One way is direct-mapped; a single set holding every line is fully associative.' },
        { term: 'Tag, index, offset', kid: 'Three parts of an address: which block this is, which set to look in, and which byte inside the block.', pro: 'Low bits give the offset in the block, the next bits index the set, and the remaining high bits are stored as the tag and compared on each lookup.' },
        { term: 'Write policy', kid: 'The rule for when a changed value is copied back to RAM.', pro: 'Write-through updates the next level on every write. Write-back marks the line dirty and writes it when the line is evicted.' },
      ],
      body: [
        { fig: 'cache-address', t: '**How the cache finds a block.** The hardware does no division. It cuts the address into three groups of bits. In the lab’s first cache a block has 16 bytes, so the last 4 bits are the **offset**. There are 4 sets, so the next 2 bits are the **index**. What is left is the **tag**. Many blocks share a set, so the cache stores the tag beside the data. A lookup goes to the set, compares the tag, and calls it a hit if they match.' },
        { fig: 'cache-ways', t: '**Direct-mapped and set-associative.** With one slot per set, the cache is **direct-mapped**: simple and quick, but two blocks that share a set push each other out. With two slots per set it is **2-way set-associative**. The total size is the same, but both blocks can stay. When a set is full, our lab throws out the block used longest ago (**least recently used**). Real caches often use cheaper rules that come close to this.' },
        { fig: 'cache-write', t: '**What about writes?** If the CPU changes a number in the cache, the copy in RAM is out of date. A **write-through** cache updates the level below at once, every time. That is simple but causes a lot of traffic. A **write-back** cache changes only its own copy, marks it as **dirty**, and writes the block back when it is pushed out. Ten changes to one number then cost one trip instead of ten.' },
        { t: '**The same sum, two loop orders.** Both versions add the same 64 numbers. In the lab’s 64-byte cache the first averages 26 ns per read and the second 101 ns. Real hardware also guesses ahead and fetches the next blocks early (**prefetching**), which hides part of the cost, but the row order is still the safe habit in C.', code: { any: `int grid[8][8], sum = 0;       // stored row by row in C

for (int r = 0; r < 8; r++)    // along each row: 16 misses in 64 reads
    for (int c = 0; c < 8; c++)
>>         sum += grid[r][c];

for (int c = 0; c < 8; c++)    // down each column: 64 misses in 64 reads
    for (int r = 0; r < 8; r++)
        sum += grid[r][c];`, label: 'C' } },
      ],
      takeaway: 'You rarely choose the cache, but you do choose the order in which your program reads memory. Good order means few misses, and few misses means speed.',
    },
    check: [
      { q: 'In another machine a hit takes 2 ns, 5% of reads miss, and each miss costs an **extra** 80 ns. What is the average time for a read?', options: ['4 ns', '5.9 ns', '6 ns', '82 ns'], answer: 2, back: 'worked',
        why: 'Every read pays 2 ns and 5% of them pay the extra 80: 2 + 0.05 × 80 = 2 + 4 = 6 ns. You get 5.9 if you treat 80 as the whole time of a miss, 4 if you forget the hit time, and 82 is the cost of one miss, not the average.' },
      { q: 'A program reads 8-byte numbers one after another from a long list. Blocks are 32 bytes. About what hit rate should you expect?', options: ['87.5%', '75%', '50%', '25%'], answer: 1, back: 2,
        why: 'One block holds 32 ÷ 8 = 4 numbers. The first number of each block misses and the next three hit: 3 out of 4 is 75%. The tempting 87.5% would be right for 4-byte numbers, because then eight fit in a block.' },
      { q: 'A program walks **down the columns** of the lab’s 8 × 8 grid with the 64-byte cache, and never hits. Which change helps most?', options: ['Use blocks of 4 bytes', 'Give each block a choice of 4 slots, same total size', 'Use blocks of 32 bytes', 'Swap the two loops so that it walks along the rows'], answer: 3, back: 2,
        why: 'Along the rows, all four numbers in each block get used: 75% hits. The other three changes all still give 0%. Blocks of 32 bytes are tempting, but then only two fit in the cache, and each is still pushed out before the walk returns to its row.' },
    ],
    sources: ['patterson2020', 'bryant2015', 'liptay1968', 'wulf1995', 'denning2005', 'drepper2007', 'yang2023fifo'],
    live: { query: 'processor cache memory hierarchy performance', label: 'cache and memory hierarchy' },
    proposal: { field: 'cache', prompt: 'Write `readAll(addresses)` for a 64-byte cache with 16-byte blocks and one slot per block, counting hits and misses. **Test it:** address 0 read ten times gives 9 hits. The 8 × 8 grid of 4-byte numbers gives 48 hits in 64 by rows and 0 by columns.' },
  },

  // ───────────────────────── 7
  {
    id: 'io', part: 'u3', minutes: 35,
    title: 'Input, output and interrupts',
    short: 'How the CPU learns that a device is ready, who carries the data, and how a program asks the operating system for it.',
    bigIdea: 'Two separate questions: ==how does the CPU find out== that a device is ready, and ==who carries the data==? Programs may not do either themselves. They ask the operating system.',
    teach: {
      recall: 'A miss in the cache costs about 100 ns, and that already felt slow. A disk can take 8 ms, which is 80,000 times longer. A person at a keyboard is slower still. What should the CPU do in all that time?',
      hook: {
        q: 'You are expecting a visitor. Do you stand at the door all day, or wait for the bell?',
        story: [
          'Someone is coming to your house today, but you do not know when. You could stand at the door and open it every few seconds to look. You would never miss the visitor, and you would get nothing else done. Or you could cook, study and wash, and go to the door when the bell rings.',
          'The bell sounds better every time. But suppose the visitor has just phoned from your gate and will be at the door in three seconds. Would you still go back to your desk and sit down? A CPU meets both kinds of visitor.',
        ],
        fig: 'm7-bell',
      },
      steps: [
        {
          h: 'How does the CPU find out?',
          t: [
            'The simplest way is to keep asking. The CPU asks the device “Ready?”, gets “No”, and asks again. This is **polling**, and it is standing at the door. If the next key press is 100 ms away, a CPU that asks without stopping spends those whole 100 ms on questions.',
            'The other way is the bell. The CPU works on other programs, and the device sends an electrical signal when it has something. This is an **interrupt**. The CPU finishes its current instruction, saves its place (the program counter and registers from Module 4), and jumps to a small piece of the operating system called the **interrupt handler**. Afterwards it picks up where it stopped.',
            'Saving the place, running the handler and switching programs takes time too. We will say 5 µs per interrupt (a µs is a millionth of a second, and 5 is a round number chosen for this lesson). Against a wait of 100 ms that is nothing. But if a device answers in 1 µs, asking for 1 µs is cheaper than a 5 µs interruption. That is the visitor at your gate: stay at the door. And if a device rings very often, the interrupts themselves can fill the day.',
          ],
          fig: 'io-ask-or-bell',
          ask: { q: 'A device interrupts the CPU 1,000 times a second, and each interrupt costs 5 µs. What share of the CPU’s time goes on them?', a: '1,000 × 5 µs = 5,000 µs, which is 5 ms in every second. That is **0.5%** of the CPU, so interrupts are a good choice here. The cost grows with the number of interrupts, so always multiply before you decide.' },
        },
        {
          h: 'Who carries the data?',
          t: [
            'The bell has rung and the data is ready. Now comes a new question: who moves it from the device into RAM? The CPU can do it, one 4-byte **word** at a time. We will say 0.1 µs per word. A key press is one word, so that is no trouble. A disk block of 4 KB is 1,024 words, and copying it takes 102.4 µs. The CPU has much better things to do.',
            'So computers have a carrier: a separate piece of hardware that moves data by itself. This is **DMA**, direct memory access. The CPU tells it where the data is, where to put it and how much there is. Giving those orders takes 2 µs in our model. Then the CPU goes back to other programs while the DMA engine moves the words.',
            'How does the CPU find out that the carrier has finished? That is the first question again, and the usual answer is an interrupt. DMA does not replace the interrupt; it replaces the ==copying==. It also is not free. Paying 2 µs for orders to save 0.1 µs on one key press would be a bad deal, just as you would not hire a carrier for one tin of milk.',
          ],
          fig: 'io-carry',
          ask: { q: 'A device delivers 50 words at a time and uses interrupts. Is it worth using DMA to move them?', a: 'Yes. Copying 50 words costs the CPU 50 × 0.1 = 5 µs. Setting up DMA costs 2 µs, so the CPU saves 3 µs each time. The interrupt costs 5 µs either way, so it does not affect this choice.' },
        },
        {
          h: 'How does a program ask for any of this?',
          t: [
            'If any program could give orders to the disk, any program could read your private files or wipe them. So the CPU has a switch with two positions. In **user mode**, where your programs run, instructions that control devices are refused. In **kernel mode** everything is allowed, and only the core of the operating system, the **kernel**, runs there.',
            'Then how does your program read a key? It asks. It puts its request in a register (“read, from the keyboard”) and runs one special instruction. That instruction does two things together: it switches the CPU to kernel mode and jumps to an entry point that the kernel chose when the machine started. The program cannot choose where to land. The kernel checks the request, does the work, switches back to user mode and returns the result. This is a **system call**. It works like a bank counter: you do not walk into the vault, you hand in a form and the clerk decides.',
            'An interrupt enters the kernel in almost the same way. The difference is who causes it: ==a program makes a system call, a device raises an interrupt==. So the answer to our question is this. Your program asks once and is set aside. The CPU works for others. When the bell rings, the kernel collects the key and wakes your program.',
          ],
          fig: 'io-modes',
          ask: { q: 'Your Python program stops at `input()` and nobody types for a minute. What is the CPU doing for your program during that minute?', a: 'Nothing. `input()` led to a system call, the kernel saw that no key was waiting, and it set the program aside. The CPU runs other programs, or rests if there are none. It returns to yours only after the keyboard’s interrupt.' },
        },
      ],
      worked: {
        title: 'One key press, from the keyboard to the screen',
        problem: 'A program is waiting for a key. Someone presses “a” 100 ms later. Follow the key to the screen, and count the CPU time spent on getting it in, first with an interrupt and then with polling. Use our costs: 5 µs for an interrupt with its program switches, 0.1 µs to copy one word.',
        fig: 'io-key-path',
        steps: [
          { do: 'The program makes a system call: “read a key”', why: 'It runs in user mode, so it cannot touch the keyboard itself. The kernel sees that no key is waiting, sets the program aside, and gives the CPU to another program.' },
          { do: '100 ms later: the key arrives and the USB controller raises an **interrupt**', why: 'A USB keyboard cannot ring the bell itself. The USB controller, a separate piece of hardware, checks it on a schedule and then interrupts the CPU. For those 100 ms the CPU was free.' },
          { do: 'The CPU saves its place and enters the kernel: **5 µs**', why: 'This is the price of the interrupt. It covers entering the handler, leaving it, and switching between programs.' },
          { do: 'The keyboard driver copies one word: 1 × 0.1 = **0.1 µs**', why: 'The driver is the part of the kernel that knows this kind of device. It turns the key’s code into a key event and wakes our program.' },
          { do: 'With an interrupt: 5 + 0.1 = **5.1 µs** of CPU time', why: 'Everything else in those 100 ms went to other programs.' },
          { do: 'With polling: 100 ms + 0.1 µs = 100,000 + 0.1 = **100,000.1 µs**', why: '100 ms is 100,000 µs. The CPU would have spent every one of them asking “Ready?”. That is nearly 20,000 times as much work for the same key.' },
          { do: 'The program makes a second system call: “show this letter”', why: 'The screen is a device too, so the program has to ask again. The kernel passes the request on, and “a” appears.' },
        ],
        answer: 'The interrupt costs 5.1 µs of CPU time and polling costs 100,000.1 µs. For something as slow as a person typing, wait for the bell.',
      },
      remember: 'Ask two questions about any device. How will the CPU find out: polling or an interrupt? Who carries the data: the CPU or DMA? A program does neither: it makes a system call.',
    },
    lab: {
      component: 'io', medium: '2d',
      title: 'Where does the CPU’s time go?',
      intro: 'Each run is **one request** to one device. Change how the CPU finds out, or who carries the data, and see which part of its time shrinks. The costs are model choices, not measurements.',
      task: 'Start with the worked example: one key press, with polling.',
      goal: 'Complete all four missions.',
      data: { sizeMin: 1, sizeMax: 60, sizeStart: 50, sizeWait: 8_000_000 },
    },
    name: {
      misconception: {
        think: '“The CPU keeps checking the keyboard to see whether a key was pressed.”',
        fact: 'The CPU does not. It runs other programs until an interrupt arrives. With a USB keyboard, something does keep checking, though: the USB controller asks the keyboard on a fixed schedule, and then interrupts the CPU. USB calls this an “interrupt transfer”, although on the cable it is a form of polling.',
      },
      terms: [
        { term: 'Polling', kid: 'Asking the device again and again whether it is ready.', pro: 'The CPU repeatedly reads a device status register. Costs CPU time in proportion to the wait if done without pause; can also be done on a timer.' },
        { term: 'Interrupt', kid: 'A signal from a device that makes the CPU stop and look.', pro: 'An asynchronous hardware signal that makes the CPU save state and transfer control to a kernel handler.' },
        { term: 'Interrupt handler', kid: 'The short piece of the OS that answers the bell.', pro: 'Kernel code, found through a table set up at boot, that runs when a given interrupt arrives. It should finish quickly.' },
        { term: 'DMA', kid: 'A carrier that moves data to memory without the CPU.', pro: 'Direct memory access: a hardware engine transfers blocks between a device and main memory after the CPU sets source, destination and length. Usually ends with an interrupt.' },
        { term: 'Device driver', kid: 'The part of the OS that knows how to talk to one kind of device.', pro: 'Kernel code that translates general requests (read, write) into operations on a specific device.' },
        { term: 'User mode and kernel mode', kid: 'User mode has limits; kernel mode can do anything.', pro: 'CPU privilege levels. Privileged instructions, such as device control, cause a fault when run in user mode.' },
        { term: 'System call', kid: 'A program’s request to the operating system.', pro: 'A controlled entry to the kernel through a trap instruction, which raises the privilege level and jumps to a fixed entry point.' },
        { term: 'Bus', kid: 'The shared road that joins CPU, memory and devices.', pro: 'A shared set of wires carrying addresses, data and control signals. Modern PCs replace much of it with point-to-point links such as PCI Express.' },
        { term: 'Interrupt priority', kid: 'The rule for which bell to answer first.', pro: 'Levels that decide which pending interrupt is served first and whether it may pause a running handler. Masked interrupts wait.' },
      ],
      body: [
        { fig: 'm7-ports', t: '**Where devices plug in.** Each socket on the back of a computer leads to a **controller**, a small circuit that speaks the device’s language on one side and the computer’s on the other. When this module said “the device” sends a signal, it was usually the controller that sent it, as with the USB keyboard.' },
        { fig: 'io-bus', t: '**The road between them.** The CPU, RAM and devices need a way to reach each other. The classic answer is a **bus**: shared wires that carry an address, the data and a control signal such as “read” or “write”. Only one sender can use a shared road at a time, so an arbiter decides whose turn it is. A DMA engine needs the road too, which is why a big transfer can slow the CPU’s own trips to RAM a little.' },
        { fig: 'io-priority', t: '**Two bells at once.** Interrupts have a **priority**. If the disk rings while the CPU is handling the keyboard, and the disk ranks higher, the CPU pauses the keyboard handler, serves the disk, and then finishes the keyboard. A bell with lower priority waits its turn. The kernel can also **mask** interrupts for a moment, which means asking them to wait while it does something that must not be disturbed.' },
        { fig: 'io-flood', t: '**When the bell never stops.** At 5 µs each, 200,000 interrupts a second would fill one whole CPU, and no program could run. So real systems mix the methods. Linux networking starts with an interrupt, then switches that bell off and polls while packets keep coming. When things go quiet, it turns the bell on again.' },
        { t: '**What it looks like in code.** In C on Linux, `read` and `write` are thin wrappers around system calls. The first number says which open file or device to use: 0 is the program’s input and 1 its output. Python’s `input()` and `print()` end up in the same two calls.', code: { any: `#include <unistd.h>

int main(void) {
    char c;
>>     read(0, &c, 1);     // system call: wait for 1 byte of input
>>     write(1, &c, 1);    // system call: show 1 byte
    return 0;
}`, label: 'C' } },
      ],
      takeaway: 'Slow device: use interrupts. Large data: use DMA. Very fast device: polling can win. In every case the kernel does it, because a program asked with a system call.',
    },
    check: [
      { q: 'A device answers in 1 µs with a single word. Copying the word costs 0.1 µs, and an interrupt costs 5 µs in all. Which way uses less CPU time?', options: ['Polling', 'Interrupts', 'They cost the same', 'It depends on how fast the user types'], answer: 0, back: 1,
        why: 'Polling costs 1 µs of asking plus 0.1 µs of copying: 1.1 µs. The interrupt costs 5 + 0.1 = 5.1 µs. “Interrupts” is tempting because they win for slow devices, but here the wait is shorter than the interruption.' },
      { q: 'A network card interrupts the CPU 100,000 times a second, and each interrupt costs 5 µs. How much of one CPU goes on interrupts?', options: ['0.5%', '5%', '50%', 'None, because interrupts are free'], answer: 2, back: 1,
        why: '100,000 × 5 µs = 500,000 µs, which is half a second in every second: 50%. One interrupt is cheap, but the total is the number of interrupts times the cost.' },
      { q: 'A sensor sends 10 words at a time and uses interrupts. The CPU copies each word (0.1 µs). A student switches to DMA (2 µs to set up) and keeps the 5 µs interrupt. What happens to the CPU time for each transfer?', options: ['It falls to zero', 'It falls from 6 to 2 µs', 'It stays the same', 'It rises from 6 to 7 µs'], answer: 3, back: 2,
        why: 'Before: 5 + 10 × 0.1 = 6 µs. After: 2 + 5 = 7 µs. DMA costs 2 µs to set up and saves only 1 µs of copying. “Falls to 2” forgets that the interrupt is still needed to say that the carrier has finished.' },
    ],
    sources: ['silberschatz2018', 'ostep', 'ostepDevices', 'ostepLde', 'mogul1997', 'syscalls', 'aeolia2025'],
    live: { query: 'interrupts polling input output operating system', label: 'device input and output' },
    proposal: { field: 'io', prompt: 'Write `cpuTime(wait, words, notify, move)` with this module’s costs: interrupt 5 µs, copy 0.1 µs per word, DMA set-up 2 µs, DMA 0.01 µs per word. **Test it:** one key (wait 100,000 µs, 1 word) gives 100,000.1 µs with polling and 5.1 with an interrupt. A disk block (1,024 words) with an interrupt gives 107.4 µs by CPU copy and 7 by DMA.' },
  },
];
