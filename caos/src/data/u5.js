// Unit 5 · The OS shares memory and storage.

const paging = {
  id: 'paging', part: 'u5', minutes: 45,
  title: 'Virtual memory and paging',
  short: 'Every process gets a private map of memory, cut into equal pages.',
  bigIdea: 'A process never uses real memory addresses. It uses ==its own addresses==, and a ==page table== turns each one into a real place in RAM.',
  teach: {
    recall: 'Two threads froze because each held a lock the other wanted. So far processes have shared the CPU and locks. Now they must share the memory itself, without being able to touch each other’s part.',
    hook: {
      q: 'How can two programs both use address 8200 and not collide?',
      story: [
        'You start two programs on one laptop. The first stores a 5 at address 8200. The second stores a 99 at address 8200. Then each reads its number back, and each gets the right one: 5 and 99.',
        'There is only one RAM in the laptop, and a memory cell can hold only one value. Nobody told the two programs about each other, so they did not agree to keep apart. Something between the programs and the RAM must be sorting this out.',
      ],
      fig: 'pg-hook',
    },
    steps: [
      {
        h: 'Each process gets its own private map',
        t: [
          'Two hostels in Kumasi can both have a Room 12. A letter for “Room 12” still arrives, because each hostel’s porter has a list for that building only. The room number means nothing until you know whose list to use.',
          'The operating system does the same with memory. The address a process uses is a **virtual address**: a number that means something only inside that process. The place in the RAM chips is a **physical address**. For each process the OS keeps a list that turns one into the other, and the CPU looks it up on every single memory access. So A’s 8200 and B’s 8200 go to different places.',
          'This also keeps them apart. Process A has no number for B’s memory: whatever address it tries goes through A’s own list. Two processes share a piece of RAM only if the OS puts the same place on both lists on purpose, for example for a library that both use.',
        ],
        fig: 'pg-maps',
        ask: { q: 'You open the same calculator app twice. Do the two windows share one map if each is its own process?', a: 'No. A map belongs to a process, not to a program. Two processes of one program have two maps. Two threads inside one process do share a map, which is why threads can read each other’s variables.' },
      },
      {
        h: 'Memory is cut into equal pages',
        t: [
          'A list with one line for every byte would be bigger than the memory it describes. So the list works in blocks. The process’s addresses are cut into blocks of 4,096 bytes called **pages**, and RAM is cut into blocks of the same size called **frames**. Now the list needs only one line per page: “page 1 is in frame 7”. That list is the **page table**.',
          'To use it, split the address in two. Divide by 4,096. The whole number is the **page number**, and the remainder is the **offset**, how far into the page the byte is. Address 5000 is page 1 with 904 left over.',
          'Only the page number is looked up. The page moves as one block, like a sheet of paper moved to another folder: line 9 is still line 9. So the offset does not change. Frame 7 starts at 7 × 4,096 = 28,672, and 904 further on is 29,576.',
        ],
        fig: 'pg-split',
        ask: { q: 'Are addresses 8200 and 8300 certain to be close together in RAM? What about 4095 and 4096?', a: '8200 and 8300 are both in page 2 (it runs from 8192 to 12287), so they move together and stay 100 bytes apart. 4095 is the last byte of page 0 and 4096 is the first byte of page 1. Those two pages can be in frames far from each other.' },
      },
      {
        h: 'A missing page makes the OS step in',
        t: [
          { t: 'A page does not have to be in RAM. If its line in the table has no frame, the CPU cannot finish the instruction. It stops and calls the OS. This is a **page fault**, and there are three cases. The page was saved on disk, so the OS reads it back. The page was never used, so the OS hands out a frame full of zeros, never another program’s old data. Or the address does not belong to the process, and the OS normally stops it. In the first two cases the same instruction is then tried again.', fig: 'pg-fault' },
          { t: 'If every frame is taken, a page must leave first. If it has changed, it is saved to a part of the disk kept for this, called **swap**.', fig: 'm12-memory-monitor' },
          'Which page should leave? **FIFO** (first in, first out) throws out the page that was loaded first. **LRU** (least recently used) throws out the page that has gone unused for longest, betting that what you used lately you will use again. The **optimal** rule throws out the page needed furthest in the future. No system can know that, so it only serves as a yardstick.',
          'This answers the question we began with. Both programs may say 8200 because the number is only a line in a private table, and the OS decides what stands on that line.',
        ],
        fig: 'pg-evict',
        ask: { q: 'A process reads a page it has never used, then a page that was saved on disk. Both are page faults. Which takes longer, and why?', a: 'The one on disk. It has to wait for a device that is far slower than RAM. The unused page only needs a free frame cleared to zeros, so no disk is involved.' },
      },
    ],
    worked: {
      title: 'Where does address 8200 really live?',
      problem: 'Pages are 4,096 bytes. In process A’s table, page 2 is in frame 5 and page 3 is “on disk”. In process B’s table, page 2 is in frame 9. Find where 8200 leads in A and in B. Then find what happens when A reads 12288.',
      fig: 'pg-worked',
      steps: [
        { do: '8200 ÷ 4096 = 2, remainder 8', why: 'Two whole pages fit: 2 × 4096 = 8192. From 8192 to 8200 there are 8 bytes left.' },
        { do: 'Page 2, offset 8', why: 'The whole number says which page. The remainder says how far into it. This is the same for A and B, because it depends only on the address.' },
        { do: 'A: page 2 → frame 5', why: 'Now the process matters. We use A’s table because A is the one running.' },
        { do: '5 × 4096 = 20480, then 20480 + 8 = 20488', why: 'Frames are also 4,096 bytes and are counted from 0, so frame 5 starts after five full frames. Then we go 8 bytes in, as before.' },
        { do: 'B: 9 × 4096 + 8 = 36864 + 8 = 36872', why: 'Same page, same offset, but B’s table says frame 9. The two processes are 16,384 bytes apart in RAM and never meet.' },
        { do: 'A reads 12288: 12288 ÷ 4096 = 3, remainder 0', why: 'This is the very first byte of page 3.' },
        { do: 'Page 3 is on disk → page fault', why: 'There is no frame to multiply. The OS picks a free frame, reads the page into it, writes that frame in A’s table, and A’s instruction runs again. This time it works.' },
      ],
      answer: '8200 is at 20488 for A and at 36872 for B. Reading 12288 in A causes a page fault, and the OS loads page 3 before A carries on.',
    },
    remember: 'Page number through the table, offset unchanged. No frame means a page fault: load it, give zeros, or stop the program.',
  },
  lab: {
    component: 'paging', medium: '2d',
    title: 'Two processes, one RAM',
    intro: 'It starts with 8200 in process A, as we worked it out. Change the process, then the address, and watch where the page number leads. Later, change the frames and the rule, and watch the faults.',
    task: 'Follow addresses through the page tables. Then run out of frames.',
    goal: 'Complete all four missions.',
    data: { pageSize: 4096 },
  },
  name: {
    misconception: {
      think: 'a program sees the real RAM, and giving it more memory always means fewer page faults.',
      fact: 'A program sees only its virtual addresses. More frames usually help, but with FIFO there are cases where one more frame gives *more* faults (Belady’s anomaly). LRU and the optimal rule never do this.',
    },
    terms: [
      { term: 'Virtual address', kid: 'The number a program uses for a place in memory. It means something only inside that process.', pro: 'An address in a process’s own address space, translated by the memory management unit (MMU) on every access.' },
      { term: 'Physical address', kid: 'The real place in the RAM chips.', pro: 'Frame number × page size + offset: the address sent to main memory after translation.' },
      { term: 'Page and frame', kid: 'A page is a block of the program’s memory. A frame is a block of RAM of the same size that can hold one page.', pro: 'Fixed-size units of virtual and physical memory, commonly 4 KiB. Any page can be placed in any free frame.' },
      { term: 'Page table', kid: 'The list that says which frame each page is in.', pro: 'A per-process structure mapping page numbers to frame numbers, with bits for present, writable and so on. Real ones have several levels.' },
      { term: 'TLB', kid: 'A tiny, very fast memory of the last few lookups.', pro: 'Translation lookaside buffer: a hardware cache of page-table entries, often tagged with an address-space identifier per process.' },
      { term: 'Page fault', kid: 'The page has no frame right now, so the CPU calls the OS.', pro: 'An exception raised when a translation is not valid. The OS maps the page and restarts the instruction, or signals the process.' },
      { term: 'Segmentation fault', kid: 'The program used an address that is not its own, or wrote where it may only read. It is normally stopped.', pro: 'An invalid access reported to the process by the OS (SIGSEGV on Linux). By default the process is ended.' },
      { term: 'Page replacement', kid: 'The rule for choosing which page leaves when RAM is full.', pro: 'The eviction policy: FIFO, LRU (and cheaper approximations of it), or optimal as an unreachable lower bound.' },
      { term: 'Thrashing', kid: 'So little memory that the computer mostly moves pages and hardly does any work.', pro: 'The running processes’ working sets together exceed physical memory, so paging dominates the time.' },
    ],
    body: [
      { t: '**See it for yourself.** On Linux, `fork()` makes a copy of the running process, with its own map. The child changes its `score`, and then both print where the variable is. The two addresses are the same and the values are not, so they cannot be real RAM addresses.', code: { any: `#include <stdio.h>
#include <sys/wait.h>
#include <unistd.h>

int main(void) {
    int score = 5;
>>     if (fork() == 0) {        // only the new process gets 0
        score = 99;
        printf("child   %p  %d\\n", (void *)&score, score);
        return 0;
    }
    wait(NULL);               // let the child finish first
>>     printf("parent  %p  %d\\n", (void *)&score, score);
}
// child   0x7ffd2c1a9b14  99      your address will differ from this one,
// parent  0x7ffd2c1a9b14  5       but the two lines will match`, label: 'C' } },
      { fig: 'pg-tlb', t: '**Translation must be quick.** The page table is itself in RAM, so without help every memory access would cost at least one extra access. The CPU keeps recent answers in the **TLB**. Programs tend to stay in the same few pages for a while, so most lookups hit. Real page tables also have several levels, so that no space is spent on the huge parts of the address space that a process never uses.' },
      { fig: 'pg-segments', t: '**An older idea: segmentation.** Memory can also be divided by meaning: one segment for the code, one for the heap, one for the stack, each with its own start and size. That is easy to protect and to share. But segments have different sizes, so over time free memory breaks into gaps that are too small to use. This is **external fragmentation**. Pages avoid it because any page fits any frame. Their cost is **internal fragmentation**: the unused end of a last page.' },
      { fig: 'pg-belady', t: '**How many frames are enough?** The pages a process is using in a period are its **working set**. With enough frames for them, faults are rare. When all the running processes together need more than the RAM holds, the system starts **thrashing**. Faults are costly: if RAM takes 100 ns and a hard disk 10 ms, one fault in every 1,000 accesses raises the average from 100 ns to about 10,100 ns. An SSD is far quicker than that, and still far slower than RAM.' },
    ],
    takeaway: 'The page table gives every process a private memory and lets the OS decide what is in RAM. A hit is fast and a fault on disk is very slow, so what matters most is keeping the right pages in RAM.',
  },
  check: [
    { q: 'Pages are 4096 bytes. Page 4 is in frame 2. Which physical address does 20000 reach?', options: ['20000', '8196', '11808', '12288'], answer: 2, back: 'worked', why: '20000 = 4 × 4096 + 3616, so it is page 4, offset 3616. Frame 2 starts at 8192, and 8192 + 3616 = 11808. 8196 comes from adding the page number, 4, in place of the offset.' },
    { q: 'The pages 1 2 3 1 4 1 2 are used in turn, with 3 empty frames at the start. How many faults do FIFO and LRU have?', options: ['FIFO 6, LRU 5', 'FIFO 5, LRU 6', 'FIFO 6, LRU 6', 'FIFO 4, LRU 4'], answer: 0, back: 3, why: 'Both fault on 1, 2 and 3. At page 4, FIFO throws out 1, which was loaded first, and needs it again straight away; that pushes out 2, which is also needed again: 6 faults. LRU throws out 2, because 1 was used more recently, so only 2 has to come back: 5 faults. Even a rule that knew the future would need 4.' },
    { q: 'A program asks for a large new block of memory and reads a page of it for the first time. What usually happens on Linux?', options: ['The page is read from the disk', 'The program is stopped', 'It sees what the last program left there', 'A page fault, and the system maps a page of zeros with no disk read'], answer: 3, back: 3, why: 'The page belongs to the program, so it is not stopped, but it has never held anything, so there is nothing on disk to read. Old contents are never shown, because they might be another program’s passwords or messages.' },
  ],
  sources: ['kilburn1962', 'belady1966', 'belady1969', 'denning1968', 'pagerepl2024', 'ostep', 'bryant2015', 'silberschatz2018'],
  live: { query: 'virtual memory page replacement operating system', label: 'virtual memory and paging' },
  proposal: { field: 'paging', prompt: 'Put page tables into your simulator. Write `translate(table, address)` so that it returns the physical address, or says “fault” when the page has no frame. Test: with page 2 in frame 5, address 8200 must give 20488. Then count the FIFO faults for 1 2 3 4 1 2 5 1 2 3 4 5: 9 with 3 frames and 10 with 4.' },
};

const disks = {
  id: 'disks', part: 'u5', minutes: 50,
  title: 'Disks, SSDs and file systems',
  short: 'A file is a name that leads to a numbered record, which leads to blocks.',
  bigIdea: 'A disk only knows ==numbered blocks==. Files, names and folders are ==records the operating system keeps== about those blocks.',
  teach: {
    recall: 'A missing page sent the OS to the disk to fetch it, and that was by far the slowest thing it did. Now we look at the disk itself, and at how the OS finds anything on it.',
    hook: {
      q: 'You deleted a photo and an app brought it back. How?',
      story: [
        'Usually the answer is dull. Many phones and photo apps do not delete a picture when you press delete. They move it to a trash, often called “Recently deleted”, and keep it for about 30 days. Bringing it back just moves it out again.',
        'So take the harder case. You emptied the trash too. On an old laptop, a recovery program can sometimes still find the picture. On a modern phone it usually cannot. To see why, we need to know where a file really is, and what deleting it changes.',
      ],
      fig: 'dk-hook',
    },
    steps: [
      {
        h: 'A disk stores numbered blocks',
        t: [
          { t: 'A disk has no idea what a photo or a folder is. It is a very long row of numbered boxes, usually 4 KB each, called **blocks**. You can ask it to read block 30 or to write block 31, and that is all.', fig: 'm13-open-disk' },
          { t: 'On a **hard disk** the blocks lie on spinning platters, in rings called **tracks**. To read one, the arm first moves the head to the right track (the **seek**), then waits for the block to come round (the **rotation**), then reads it as it passes. Moving and waiting take milliseconds; the reading itself takes a few hundredths of one. So blocks that lie next to each other are quick to read together, and scattered blocks are slow. An **SSD** has no moving parts, so where a block lies hardly matters.', fig: 'dk-read' },
          'When several requests are waiting, the order matters too, as it does for a lift. Serving them as they arrive (**first come, first served**) can send the head back and forth. **Shortest seek first** always takes the nearest. **SCAN** sweeps to the edge of the disk and then turns; **LOOK** sweeps too, but turns at the last request on that side.',
        ],
        fig: 'dk-queue',
        ask: { q: 'The time to read a block is about 13 ms: 9 for the seek, 4.2 for the rotation, 0.03 for the transfer. Would a disk that transfers twice as fast help much with scattered blocks?', a: 'Hardly. It would save about 0.015 ms out of 13. The time goes on moving and waiting. Keeping a file’s blocks together helps far more, because then you pay for one seek and one wait, and read many blocks.' },
      },
      {
        h: 'A file is a name that leads to a record',
        t: [
          'If a disk is only numbered boxes, somebody must remember that your notes are in boxes 30 and 31. That record is an **inode**. It holds the file’s owner, size, dates, and the list of its blocks. Each inode has a number.',
          'Think of a clinic’s records room. The register at the door has your name and a folder number. The folder has everything else, and it stays in the same place if your name is corrected in the register. A **directory** (a folder on your screen) is that register: a list of names, each with an inode number. The name is written only there. One register can even hold two names for the same folder number, and in the same way one file can have two names.',
          'So to open a file the OS goes from the name to the inode, and from the inode to the blocks. And since a directory is itself a file with an inode and blocks, a long path is the same two moves, again and again.',
        ],
        fig: 'dk-inode',
        ask: { q: 'You rename a 2 GB video. It is finished at once. Why does it not take as long as copying 2 GB?', a: 'Because the name is only in the directory. Renaming changes one line there. The inode and the 2 GB of blocks are not touched.' },
      },
      {
        h: 'Deleting removes the name, not the bytes',
        t: [
          'Deleting a file crosses its name out of the directory. If no other name leads to the inode, and no program still has the file open, the OS marks its blocks as free. Wiping them would take time and gain nothing, so it does not. The old bytes simply lie there.',
          { t: 'What happens next depends on the drive. On a hard disk the bytes stay until some new file is written over them. On an SSD, the OS tells the drive which blocks are free. This message is called **TRIM**, and it is often sent about once a week. After it, the drive normally no longer returns the old data. That answers our question: an emptied trash can sometimes be recovered from a hard disk, and rarely from an SSD or a phone.', fig: 'dk-delete' },
          'Every change to a file is several writes: the data, the inode, and the map of free blocks. If the power fails between them, the records can disagree. A **journal** prevents that. The OS first writes a note of what it is about to change and closes it with a **commit** mark. After a crash it finishes every note that has the mark and ignores the rest. A journal keeps the *records* in agreement. It does not save text you had not yet stored, and it does not undo a deletion.',
        ],
        fig: 'dk-journal',
        ask: { q: 'You delete a private file from a hard disk and then sell the laptop. What would you have to do so that the bytes are really gone?', a: 'Overwrite them, because deleting only marked the blocks as free. Encrypting the whole disk from the start is even better: without the key, the leftover bytes mean nothing.' },
      },
    ],
    worked: {
      title: 'Find /home/ama/notes.txt, one directory at a time',
      problem: 'Nothing is in RAM yet, so every step is a disk read. We know only one thing at the start: the inode of the top directory, `/`, is number 2. How many reads does it take to reach the text?',
      fig: 'dk-worked',
      steps: [
        { do: 'Read inode 2 → its list is in block 10', why: 'The search needs a fixed starting point, so the top directory always has the same inode number. In most Unix file systems it is 2. The inode does not hold the list itself, only where it is.' },
        { do: 'Read block 10, find “home” → inode 11', why: 'Block 10 is the register of `/`. We look for the first part of the path and get a number, not a place.' },
        { do: 'Read inode 11 → block 11, then read block 11, find “ama” → inode 12', why: 'The same two moves again: inode, then list. That is four reads so far.' },
        { do: 'Read inode 12 → block 12, then read block 12, find “notes.txt” → inode 13', why: 'Two more reads make six. We now have the number of the file itself.' },
        { do: 'Read inode 13 → blocks 30 and 31', why: 'Seventh read. The OS can now check who may open the file, and it knows where the contents are. Opening a file means getting this far.' },
        { do: 'Read block 30: “Dear Kofi, ” and block 31: “see you at 4.”', why: 'Reads eight and nine, and only these two bring back any of the text.' },
        { do: '7 + 2 = 9 reads', why: 'Each directory in the path costs two reads. None of them could be done earlier, because each read tells us where the next one is.' },
      ],
      answer: 'Nine reads: seven to find the file and two for its text. Next time most of them are skipped, because the OS keeps recent directories and inodes in RAM.',
    },
    remember: 'Name → inode → blocks. Deleting removes the name. A hard disk keeps the bytes until they are overwritten; an SSD usually stops returning them after TRIM.',
  },
  lab: {
    component: 'disks', medium: '3d',
    title: 'Inside a hard disk',
    intro: 'It starts with the file we just looked for, and the head on track 53. Watch how much of the time is movement and waiting. Later, delete the file and see what is left.',
    task: 'Read, queue, delete, and pull the plug. Each part uses the same small disk.',
    goal: 'Complete all four missions.',
    data: { path: '/home/ama/notes.txt', slow: 60 },
  },
  name: {
    misconception: {
      think: 'deleting a file erases it.',
      fact: 'Deleting removes a name. On a hard disk the bytes stay until they are overwritten. On an SSD they normally become unreadable after TRIM. And a photo app’s “Recently deleted” has not deleted anything yet.',
    },
    terms: [
      { term: 'Block', kid: 'One numbered box on the disk, usually 4 KB. The smallest piece a file system hands out.', pro: 'The allocation unit of a file system; the device itself is addressed in sectors of 512 bytes or 4 KiB.' },
      { term: 'Seek and rotation', kid: 'Moving the head to the right ring, then waiting for the block to come round.', pro: 'Seek time plus rotational delay (on average half a turn: 4.17 ms at 7,200 rpm) make up most of the cost of a small random read.' },
      { term: 'Inode', kid: 'The record of one file: its owner, size, dates and blocks. It does not hold the name.', pro: 'An on-disk structure, identified by number, with a file’s metadata, link count and pointers to its data blocks or extents.' },
      { term: 'Directory', kid: 'A list of names, each with an inode number.', pro: 'A file whose contents map names to inode numbers.' },
      { term: 'Hard link', kid: 'A second name for the same file.', pro: 'Another directory entry for the same inode. The inode is freed when its link count is 0 and no process has it open.' },
      { term: 'TRIM', kid: 'The OS tells an SSD which blocks it no longer needs.', pro: 'A command that marks logical blocks as unused, so garbage collection need not copy them. What later reads return depends on the drive.' },
      { term: 'Journal', kid: 'A note of what is about to change, so a crash cannot leave the records half done.', pro: 'A write-ahead log of file-system updates, replayed after a crash if its commit record was written.' },
      { term: 'Disk scheduling', kid: 'Choosing which waiting request the head serves next.', pro: 'FCFS, SSTF, SCAN and LOOK order requests to cut head movement. It matters for hard disks, not for SSDs.' },
    ],
    body: [
      { fig: 'dk-sweep', t: '**Sweeping like a lift.** Shortest seek first is quick, but a request far away can wait for ever if near ones keep arriving. This is **starvation**. A sweep reaches everyone. **SCAN** always goes on to the edge before it turns; **LOOK** turns at the last request. Drives also reorder requests inside themselves, because only the drive knows exactly where its head is. None of this helps with finding a path: each read there says where the next one is, so there is nothing to reorder.' },
      { fig: 'm13-ssd', t: '**What an SSD does behind your back.** Flash memory cannot be overwritten in place. Cells are written in pages and can be erased only in much larger groups. So the drive writes new data somewhere else, keeps its own map of where everything is, and later clears old groups. This cleaning is **garbage collection**. TRIM helps because the drive need not copy data that nobody wants. After TRIM the old bytes may sit in the cells for a while, but the drive normally will not hand them over.' },
      { fig: 'dk-links', t: '**Two names, one file.** `ln` adds a second name. `ls -i` shows the inode number, and the second column of `ls -l` is the number of names. Remove one name and the data stays, because the inode still has another. The Unix command for deleting a file is really a request to **unlink** one name.', code: { any: `$ echo "see you at 4." > notes.txt
>> $ ln notes.txt backup.txt        # a second name, not a copy
$ ls -i notes.txt backup.txt
13 backup.txt  13 notes.txt
>> $ rm notes.txt                   # removes one name
$ cat backup.txt
see you at 4.`, label: 'Shell' } },
      { t: '**What a journal does not do.** By default the Linux file system ext4 uses **ordered** mode: the new data goes to its place first, and only the changes to the records are logged. After a crash the file is either as it was, or complete. Writing the data late, as **writeback** mode allows, can leave a file showing old contents from a reused block. Logging the data as well is safest and writes everything twice. No mode saves text that was still in your editor, brings back a deleted file, or replaces a backup when the disk itself fails.' },
    ],
    takeaway: 'A disk stores blocks, and a file system stores the records that turn blocks into files. Speed on a hard disk is about moving the head less. Safety is about changing the records in the right order.',
  },
  check: [
    { q: 'The head is at track 50. Requests wait for tracks 90, 20, 60 and 10, in that order. How far does the head travel with shortest-seek-first?', options: ['200 tracks', '140 tracks', '90 tracks', '120 tracks'], answer: 3, back: 1, why: 'Nearest each time: 60, 90, 20, 10. That is 10 + 30 + 70 + 10 = 120. Serving them in order of arrival gives 200. Going down first and on to the edge, like SCAN, gives 140.' },
    { q: 'A file has two names, `a.txt` and `b.txt`, made with a hard link. You delete `a.txt`. What happens to the data?', options: ['It is erased at once', 'Nothing: `b.txt` still leads to it', 'Its blocks are marked free but stay readable', '`b.txt` becomes empty'], answer: 1, back: 3, why: 'Deleting removed one name. The inode still has one left, so its blocks are not free. They would be marked free only after the last name is gone and no program has the file open.' },
    { q: 'ext4 in its default (ordered) mode is adding a block to a file. The new data has reached its place, but the power fails before the journal entry is committed. What do you find after restarting?', options: ['The file is as it was before, and the records agree', 'The file has the new text', 'The file system is broken and must be rebuilt', 'The file shows part of someone else’s data'], answer: 0, back: 3, why: 'Without the commit mark the note is ignored, so the change to the records never happened and nothing points at the new block. The new text is lost. The journal protected the structure, not the text.' },
  ],
  sources: ['mckusick1984', 'rosenblum1992', 'ostepJournal', 'ext4Doc', 'holepunch2024', 'ostep', 'silberschatz2018'],
  live: { query: 'file system crash consistency SSD', label: 'file systems and storage' },
  proposal: { field: 'disks', prompt: 'Give your simulator a small file system: an array of blocks, a table of inodes, and directories that map names to inode numbers. Test: opening `/home/ama/notes.txt` with nothing in memory must take 9 reads and return “Dear Kofi, see you at 4.” Then delete the name and check that blocks 30 and 31 are marked free and still hold the text.' },
};

const protection = {
  id: 'protection', part: 'u5', minutes: 50,
  title: 'Protection, virtual machines and containers',
  short: 'Who may do what, and how many programs can share one machine without hurting each other.',
  bigIdea: 'The ==kernel== decides who may touch what. A virtual machine brings ==its own kernel==, and containers ==share one==. That single difference explains their cost and their risk.',
  teach: {
    recall: 'An inode holds a file’s owner and its permissions. We walked past them on the way to the blocks. Now we stop and read them, because they decide whether you may go any further.',
    hook: {
      q: 'A house each, or flats in one building?',
      story: [
        'You have one plot of land in Accra and twenty families to house. You could build small houses, each with its own foundation, water tank and wiring. Or you could build one block of flats, where they all share those things.',
        'A company with one strong server and twenty apps has the same choice. Each app can get a complete system of its own, or they can all share one. Which fits more on the machine? And when something breaks underneath, who loses their home?',
      ],
      fig: 'm14-flats',
    },
    steps: [
      {
        h: 'The kernel checks who may do what',
        t: [
          'Before anyone builds walls between programs, there is a simpler question: may *this* user do *this* to *this* file? Every process runs as some user. When it opens a file, the kernel looks at the file’s **permissions** and says yes or no. The program cannot skip the check, because only the kernel can reach the disk.',
          'There are three things to allow: **r**ead, **w**rite and e**x**ecute (run). And there are three kinds of people: the file’s **owner**, members of its **group**, and all **others**. That gives nine letters, always in that order. A dash means “not allowed”.',
          'The kernel does not add the rights together. It takes the first kind that fits you and uses only those three letters. So an owner with fewer rights than the group is still refused. One user, **root**, passes nearly all these checks, which is why ordinary work should not be done as root.',
        ],
        fig: 'pt-perm',
        ask: { q: 'A file has `---r--r--` and you own it. A classmate who is not in the group can read it. Can you?', a: 'No. You are the owner, so only the first three letters count for you, and they are all dashes. The kernel never looks at the others. But as the owner you may change the permissions and then read it.' },
      },
      {
        h: 'A virtual machine brings its own kernel',
        t: [
          { t: 'Permissions separate users inside one system. Sometimes you want more: whole systems, side by side, that cannot see each other. A program called a **hypervisor** can make one real computer behave like several. Each pretend computer is a **virtual machine** (VM), with its own share of memory, its own virtual disk, and its own complete operating system.', fig: 'm14-server-rack' },
          'This is a house each. The kernel inside a VM is called a **guest kernel**, and it believes it has a real machine. If it crashes, only that VM stops. The next one has its own.',
          'The price is that every VM carries a whole operating system before your app gets a single byte. Ubuntu asks for at least 1 GB of memory for its server cloud image. And the houses still share one plot of land. If the **host kernel**, the one on the real machine, crashes, every VM on it stops too.',
        ],
        fig: 'pt-vms',
        ask: { q: 'A server runs 6 VMs with one app each. How many kernels are running? How many apps stop if one guest kernel crashes?', a: 'Seven kernels: six guests and the host. One app stops, because the other five stand on other guest kernels.' },
      },
      {
        h: 'Containers share one kernel',
        t: [
          { t: 'A **container** is an ordinary process, or a few, with walls around it. There is no pretend computer and no second kernel. It starts in about a second, and it needs little more memory than the app itself.', fig: 'm14-containers' },
          'The one kernel builds the walls, in two ways. **Namespaces** limit what a container can *see*: its own process list, its own files, its own network. **Control groups** limit how much it can *use*: so much memory, so much CPU. There is no memory limit unless you set one, so a greedy container can starve its neighbours.',
          'Now we can answer the opening question. In a block of flats, the foundation and pipes are the shared kernel, the walls are the namespaces, and a cap on each flat’s water is a control group. Many more fit on the plot. If one flat has a problem, the others are fine. If the foundation gives way, everyone is out. Many companies do both: containers inside a few VMs.',
        ],
        fig: 'pt-containers',
        ask: { q: 'Docker can run Linux containers on a Windows laptop. But containers share the kernel, and Windows is not Linux. How can that work?', a: 'Docker Desktop starts a small Linux VM and runs the containers inside it. They share that VM’s Linux kernel.' },
      },
    ],
    worked: {
      title: 'Read rwxr-x--- as a number, then use it',
      problem: 'The file `report.sh` belongs to ama, and its group is `src`. Its permissions are `rwxr-x---`. Ama and kofi are in the group `src`, and esi is not. What is the mode as a number, and what may each of them do?',
      fig: 'pt-worked',
      steps: [
        { do: 'rwx | r-x | ---', why: 'Cut the nine letters into three groups of three: owner, group, others.' },
        { do: 'rwx = 4 + 2 + 1 = 7', why: 'Read counts 4, write 2 and execute 1. They are the bits of a three-bit number, 111, so every combination gives a different digit.' },
        { do: 'r-x = 4 + 0 + 1 = 5', why: 'A dash counts 0. In bits this is 101.' },
        { do: '--- = 0, so the mode is 750', why: 'We write the three digits side by side. It is not the number seven hundred and fifty; it is 7, 5, 0.' },
        { do: 'ama: owner → 7 → may read, write and run', why: 'She is also in the group, but the owner fits first, so the kernel stops there.' },
        { do: 'kofi: not the owner, in src → 5 → may read and run, not write', why: 'The first kind that fits him is the group.' },
        { do: 'esi: neither → 0 → may do nothing', why: 'Only “others” is left, and it has three dashes.' },
      ],
      answer: 'The mode is 750. Ama may do everything, kofi may read and run, and esi may do nothing.',
    },
    remember: 'One group of three decides: owner, else group, else others. VMs each bring a kernel. Containers share one, so they are light, and they fall together if it falls.',
  },
  lab: {
    component: 'protection', medium: '2d',
    title: 'Who may, and who falls',
    intro: 'It starts with `report.sh` and mode 750, as in the worked example. First predict, then change the bits and watch who gains or loses. After that, pack apps onto one server and crash things.',
    task: 'Read and set permissions. Then fill a 16 GB server and find out what each crash takes with it.',
    goal: 'Complete all four missions.',
    data: { ramMiB: 16384 },
  },
  name: {
    misconception: {
      think: 'a container is a small virtual machine.',
      fact: 'A VM runs its own kernel on virtual hardware. A container is a walled-off process on a kernel it shares. So it is lighter, and usually a weaker barrier: a fault or a break-in at the kernel reaches every container on it.',
    },
    terms: [
      { term: 'Permission bits', kid: 'Nine yes-or-no answers: read, write and run, for the owner, the group and the others.', pro: 'The mode bits rwx for user, group and other, written in octal. On a directory, x means permission to pass through it.' },
      { term: 'Root', kid: 'The user who is allowed almost everything.', pro: 'User ID 0. It bypasses read and write checks, but cannot execute a file with no execute bit set at all.' },
      { term: 'Hypervisor', kid: 'The program that makes one computer look like several.', pro: 'Software that creates and runs VMs. KVM, for example, is part of the Linux kernel of the host.' },
      { term: 'Virtual machine', kid: 'A pretend computer with its own operating system.', pro: 'An isolated guest with virtual hardware and its own kernel.' },
      { term: 'Container', kid: 'A process with walls around it, on a shared kernel.', pro: 'Processes isolated by namespaces and limited by control groups, usually started from an image that holds their files.' },
      { term: 'Namespace', kid: 'The wall: what a container can see.', pro: 'A kernel feature that gives a set of processes its own view of process IDs, mounts, the network, users and more.' },
      { term: 'Control group', kid: 'The meter: how much a container can use.', pro: 'A kernel feature (cgroup) that limits and accounts for CPU, memory and I/O of a set of processes.' },
      { term: 'Password hash', kid: 'A scrambled form of a password that can be checked but not turned back.', pro: 'The output of a deliberately slow one-way function over the password and a per-user salt.' },
      { term: 'Buffer overflow', kid: 'Input longer than the space for it, spilling into the memory next door.', pro: 'A write past the end of a buffer. If it reaches control data such as a return address, it can change what the program runs.' },
    ],
    body: [
      { t: '**Permissions at the prompt.** `ls -l` shows the nine letters, then the owner and the group. The very first character is the type: `-` for a file, `d` for a directory. On a directory, `x` means “may pass through”, and without it you cannot reach anything inside, even files you own. `chmod` changes the bits. Give each user and program only what the job needs. This is the rule of **least privilege**.', code: { any: `$ ls -l report.sh
-rwxr-x--- 1 ama src 214 Mar  3 09:12 report.sh
>> $ chmod 640 report.sh         # owner reads and writes, group reads
$ ls -l report.sh
-rw-r----- 1 ama src 214 Mar  3 09:12 report.sh
$ ./report.sh
!! ./report.sh: Permission denied     # nobody has x any more`, label: 'Shell' } },
      { fig: 'pt-hash', t: '**Proving who you are.** Permissions are useless if anyone can say “I am ama”. So the system asks for something only she knows. It must not store the password itself, or one stolen file would give away everybody. It stores a **hash**: the result of a one-way calculation. A random **salt** makes two equal passwords give different hashes, so a thief cannot use one ready-made list for everyone. The hash is made slow on purpose, which hardly bothers you and greatly slows down guessing. A second factor, such as a code on your phone, helps when the password leaks anyway.' },
      { fig: 'pt-overflow', t: '**An attack that goes round the rules.** Remember the return address on the stack, which says where to continue when a function ends. If a program copies input into a small space without checking its length, the extra bytes can land on it. The defences come in layers. Check every length. Use a language that checks for you, such as Python, Java or Rust. Compilers put a secret value before the return address and stop the program if it changes (a **stack canary**). The page table marks the stack as **not executable**. And the OS puts things at **random addresses**, so an attacker cannot know where to aim. If one layer fails, least privilege and good walls limit the damage.' },
      { fig: 'pt-journey', t: '**One program, all the way.** Follow a small notes app through the course. It is stored as bits. When the computer starts, firmware loads a kernel, and the kernel starts the app as a process, inside a container. The scheduler gives it a turn. The CPU fetches its instructions one by one, overlapping them in a pipeline, and gates do the adding. Each address goes through the page table, and the cache saves most of the trips to RAM. It asks for `notes.txt` with a system call. The kernel checks the permissions, follows the inode, and lets another process run until the disk interrupts. Two threads save at once, and a lock keeps them in order. You now know what happens at every one of those steps.' },
    ],
    takeaway: 'Bits, gates, CPU, memory, processes, files, walls: each layer is simple enough to understand, and each offers the next one something easier to use. That is how one machine can safely run programs that know nothing of each other.',
  },
  check: [
    { q: 'A file has mode `r--rwx---`. You own it, and you are also in its group. Can you write to it?', options: ['Yes, because the group may write', 'Yes, because owners can always write', 'No, only the owner’s three letters count for you', 'Only if you are also counted among the others'], answer: 2, back: 1, why: 'The first kind that fits is used, not the best one. You are the owner, and the owner has `r--`. As the owner you can change the mode and then write.' },
    { q: '`config.txt` must be readable and writable by its owner, readable by its group, and closed to everyone else. Which mode?', options: ['640', '750', '644', '460'], answer: 0, back: 'worked', why: 'Owner 4+2 = 6, group 4, others 0. With 644 everyone could read it, and 460 would give the writing to the group instead of the owner.' },
    { q: 'A server runs 4 VMs with 5 containers in each. The kernel inside one VM crashes. How many of the 20 containers stop?', options: ['1', '5', '20', '0'], answer: 1, back: 3, why: 'Those 5 share that VM’s kernel, so they fall with it. The other VMs have kernels of their own. All 20 would stop only if the host’s kernel crashed.' },
  ],
  sources: ['saltzer1975', 'popek1974', 'barham2003', 'felter2015', 'containers2025', 'namespaces', 'chmod', 'bryant2015', 'silberschatz2018'],
  live: { query: 'container isolation virtual machine security', label: 'containers and virtual machines' },
  proposal: { field: 'protection', prompt: 'Add owners, groups and modes to your file system, and check them on every open. Test with mode 750, owner ama, group src: kofi may read and may not write, and esi may do neither. Then do the full run: load one program from a file, give it a page table, schedule it beside another process, let it read `notes.txt`, and print what each part did along the way.' },
};

export const U5 = [paging, disks, protection];
