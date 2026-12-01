// ─────────────────────────────────────────────────────────────
//  THE COURSE. All teaching content lives here — words, quizzes,
//  lab data, proposal prompts. Views and 3D labs only *render* it.
//
//  Inline marks used in text:  **strong**   ==highlight==   [[glossary term]]
// ─────────────────────────────────────────────────────────────

export const COURSE = {
  title: 'Research Methods for Computer Scientists',
  code: 'BTCT 303',
  credits: '(2, 0, 2)',
  description: 'This course will enable students to grasp knowledge and develop appropriate skills in computer science research.',
  objective: 'Students will be equipped with research skills, knowledge of computer science research methods, research design and planning, and referencing in computer science research.',
  delivery: 'Part of the course runs online (25%). Practical sessions run in the laboratory — the 3D labs here are built for both.',
  texts: ['melton2022', 'coe2021', 'kumar2019', 'devi2017'],
  intro: 'Short modules that follow the official BTCT 303 outline. Each one starts with a picture a 10-year-old would get, lets you **play** with a 3D model until it clicks, and only then gives you the grown-up words.',
  outcomes: [
    'Research skills: turn a CS problem into a topic, a question and a proposal',
    'Know the main computer science research methods — and when to use each',
    'Plan a research design: variables, validity, population and sampling',
    'Write up research and reference it correctly in APA, Harvard, IEEE or ACM',
  ],
  // The official course content, line by line, mapped to the modules that teach it.
  outline: [
    { unit: 'u1', items: [
      { t: 'Overview of research; the nature and importance of scientific research', m: ['what-is-research'] },
      { t: 'Methods of acquiring and validating knowledge in the scientific research process', m: ['knowing'] },
      { t: 'Research problems in computer science; formulating research topics', m: ['questions', 'literature'] },
      { t: 'Developing a research proposal for a computer science project', m: ['proposal'] },
    ] },
    { unit: 'u2', items: [
      { t: 'Computer science research and the types of research methodologies', m: ['what-is-research', 'methods'] },
      { t: 'Computer science research projects; using research methodologies', m: ['methods', 'experiments', 'qualitative'] },
    ] },
    { unit: 'u3', items: [
      { t: 'Comparing external and internal validity', m: ['validity'] },
      { t: 'Scientific research terminology', m: ['experiments', 'sampling', 'glossary'] },
      { t: 'Identifying study populations in computer science research', m: ['sampling'] },
      { t: 'Samples and sampling procedures', m: ['sampling', 'statistics'] },
    ] },
    { unit: 'u4', items: [
      { t: 'Writing a report of computer science research', m: ['writing', 'ethics-repro'] },
      { t: 'Citation and referencing formats and styles', m: ['referencing'] },
      { t: 'Generating references in computer science', m: ['referencing', 'library'] },
    ] },
  ],
  modules: [
    // ───────────────────────── 1
    {
      id: 'what-is-research', part: 'u1', minutes: 20,
      title: 'What is research? Nature & importance',
      short: 'Prove, build or observe — three doors to knowing.',
      bigIdea: 'Research is finding out something ==nobody knew yet== — and showing your work so others can check it.',
      picture: {
        story: 'Your class wants to know which paper aeroplane flies farthest. You could **argue** about it. Or you could **fold them, throw each one ten times, and measure**. The second way is research: a careful, fair way of finding out — written down so another class could do it again and get the same answer.',
        points: [
          { h: 'Three doors', t: 'Computer scientists find things out three ways: we **prove** (like a maths puzzle), we **build** (make a thing and test if it works), or we **observe** (watch what really happens).' },
          { h: 'New, true, checkable', t: 'Good research says something **new**, gives **evidence** that it is true, and shows **how** — so others can check.' },
          { h: 'Not just a project', t: 'Building an app is a project. Building an app **to answer a question**, and measuring the answer, is research.' },
        ],
        remember: 'Every claim walks through one of three doors — and each door asks for a different kind of proof.',
      },
      lab: {
        component: 'threeDoors',
        title: 'Three doors of knowing',
        task: 'A question floats in the middle. Click the island it belongs to.',
        goal: 'Sort all six questions.',
        data: {
          doors: [
            { id: 'prove', name: 'Prove', note: 'logic & maths' },
            { id: 'build', name: 'Build', note: 'make it, test it' },
            { id: 'observe', name: 'Observe', note: 'watch & measure' },
          ],
          questions: [
            { q: 'Can any algorithm sort n items with fewer than n log n comparisons?', a: 'prove', why: 'It is about **all possible** algorithms — only a proof can cover every one.' },
            { q: 'Can we design an app that helps blind travellers find the right bus stop?', a: 'build', why: 'You make a new thing (an artefact) and then evaluate whether it helps.' },
            { q: 'Do developers who write unit tests ship fewer bugs?', a: 'observe', why: 'You watch real developers and measure bugs — that is empirical data.' },
            { q: 'Prove that this voting protocol cannot be cheated by fewer than ⅓ of the computers.', a: 'prove', why: 'A guarantee for every possible attack needs a proof, not a test.' },
            { q: 'How do students really use AI chatbots when doing homework?', a: 'observe', why: 'An exploratory “how” question about people → observe them.' },
            { q: 'Can a new compiler trick make phone games use less battery?', a: 'build', why: 'You build the optimisation, then measure it: design + evaluation.' },
          ],
        },
      },
      name: {
        terms: [
          { term: 'Theoretical research', kid: 'Proving with logic, like a maths puzzle.', pro: 'Derives results deductively from definitions and axioms — algorithms, complexity bounds, semantics, cryptographic proofs. Evidence = proof.' },
          { term: 'Design science', kid: 'Building a new tool and testing if it is better.', pro: 'Creates an artefact (algorithm, system, language, interface) and evaluates its utility for a real problem (Hevner et al. 2004; Peffers et al. 2007). Evidence = demonstration + evaluation.' },
          { term: 'Empirical research', kid: 'Watching and measuring what really happens.', pro: 'Collects observations of people, programs or systems — experiments, surveys, case studies, benchmarks — to test or build theory. Evidence = data.' },
          { term: 'Scientific research', kid: 'A careful, fair way to find out something new — and show the proof.', pro: 'Kumar (2019): research is scientific when it is controlled, rigorous, systematic, valid and verifiable, empirical and critical. Its findings can be checked by others.' },
          { term: 'Contribution', kid: 'The new thing you add to what everyone knows.', pro: 'The novelty a paper claims: a new fact, technique, tool, dataset, theory or refutation. Reviewers judge papers by it.' },
          { term: 'Falsifiable', kid: 'A claim that could be shown wrong if it were wrong.', pro: 'Popper (1959): a scientific claim must forbid some outcomes. If no observation could contradict it, it cannot be tested.' },
        ],
        body: [
          'Computer science sits on three older traditions at once: **mathematics** (proof), **engineering** (design) and **natural science** (observation). Denning (2005) argued CS *is* a science because it studies information processes, natural and artificial. Tichy (1998) warned that computer scientists publish far fewer experimentally tested claims than other sciences — and urged us to ==experiment more==.',
          'Most real projects mix doors. You might build a new garbage collector (build), prove it never frees live memory (prove), and benchmark it on real programs (observe). For each **claim** in your paper, say which door it came through, because each door needs different evidence.',
          '**Why research matters.** It turns opinions into knowledge other people can build on: faster algorithms, safer systems, fairer AI, better ways to teach programming. Kumar (2019) lists what makes it scientific — it is ==systematic, controlled, empirical, critical and verifiable==. Melton (2022) shows where computing sits among the sciences: part formal, part engineering, part natural science.',
          'Hamming’s talk *You and Your Research* (1986) adds the human side: work on **important problems**, keep your door open to other people, and learn to explain your work.',
        ],
        takeaway: 'Match the evidence to the door: proofs for Prove, a working artefact plus evaluation for Build, data for Observe.',
      },
      check: [
        { q: 'A team shows their new hash table uses 30% less memory on 12 real datasets. Which door is their main evidence from?', options: ['Prove', 'Build — design and evaluate', 'None — it is just engineering', 'Opinion'], answer: 1, why: 'They created an artefact and evaluated it. The measurements *are* the evaluation of the design.' },
        { q: 'Which claim is NOT falsifiable?', options: ['Algorithm X runs in O(n log n) time', 'Linters reduce null-pointer bugs', 'Our framework is elegant and powerful', 'Cache B misses less than LRU on trace T'], answer: 2, why: 'No observation could ever prove “elegant and powerful” wrong. Turn it into something you can measure.' },
        { q: 'What turns a project into research?', options: ['Using brand-new technology', 'Answering a question with evidence others can check', 'Taking more than a month', 'Putting it on GitHub'], answer: 1, why: 'Research = a question + evidence + a method others can repeat.' },
      ],
      sources: ['kumar2019', 'melton2022', 'hamming1986', 'popper1959', 'tichy1998', 'denning2005', 'hevner2004', 'oates2022'],
      live: { query: 'research methodology computer science', label: 'research methodology in computing' },
      proposal: { field: 'title', prompt: 'Give your research idea a working title. Which door is it mainly coming through?' },
    },

    // ───────────────────────── 2
    {
      id: 'knowing', part: 'u1', minutes: 20,
      title: 'How we know: acquiring & validating knowledge',
      short: 'Five ways to believe something. Only one checks itself.',
      bigIdea: 'People “know” things in many ways, but only the ==scientific method== keeps checking itself and fixing its own mistakes.',
      picture: {
        story: 'Your friend says the pizza place on the corner is the best in town. Why believe them? Maybe **they have always said so** (habit). Maybe **a famous chef said so** (someone important). Maybe **it just sounds right** (a hunch). Maybe **they ate there once and loved it** (one experience). Or maybe a group **tasted five pizzas blind, scored each one, and invited others to repeat the test**. Only the last way can catch itself being wrong.',
        points: [
          { h: 'Many ways to know', t: 'Habit, important people, hunches and personal experience all give us beliefs — fast, but often wrong.' },
          { h: 'Science is a loop', t: '**Observe → question → hypothesis → test → analyse → share.** Then go round again.' },
          { h: 'Validated knowledge', t: 'A belief is **validated** when evidence supports it, others can check it, and it would be dropped if new evidence showed it was wrong.' },
        ],
        remember: 'Ask of any claim: what is the evidence, can others check it, and would it change if it were wrong?',
      },
      lab: {
        component: 'trustTest',
        title: 'The trust test',
        task: 'Five ways of knowing stand on pedestals. For each check, click the ones you think will **fail** — then run the check and watch who sinks.',
        goal: 'Run all three checks.',
        data: {
          ways: [
            { id: 'tenacity', name: 'Tenacity', kid: '“We’ve always believed it.”', color: 'part-listen', weak: 'Repeating a belief does not make it true.' },
            { id: 'authority', name: 'Authority', kid: '“An expert said so.”', color: 'part-think', weak: 'Only as good as the expert’s own evidence.' },
            { id: 'intuition', name: 'Intuition & reason', kid: '“It just makes sense.”', color: 'part-share', weak: 'Feels convincing, but the starting assumptions may be false.' },
            { id: 'experience', name: 'Personal experience', kid: '“It worked on my laptop.”', color: 'part-find', weak: 'One private case may not be typical.' },
            { id: 'science', name: 'Scientific method', kid: '“We tested it — you can too.”', color: 'accent', weak: '' },
          ],
          checks: [
            { id: 'evidence', q: 'Check 1 — Is the belief based on **evidence from the world**?', pass: ['experience', 'science'], result: 'Only the ways that rest on **observation** pass.',
              why: { tenacity: 'It rests on habit, not on anything observed.', authority: 'You are trusting a person, not looking at evidence yourself — and experts are sometimes wrong.', intuition: '“It makes sense” is not an observation. Logic is powerful, but its starting assumptions still have to be checked against reality.' } },
            { id: 'public', q: 'Check 2 — Can **anyone else check it** and get the same result?', pass: ['science'], result: 'Knowledge has to be **public and repeatable**, not private.',
              why: { experience: 'One person, one laptop, one day. Nobody can repeat your private experience, and it may not be typical.' } },
            { id: 'corrects', q: 'Check 3 — Would it **change if it turned out to be wrong**?', pass: ['science'], result: 'Science is built to throw out ideas that fail their tests. That is what makes it **self-correcting** (Peirce 1877).', why: {} },
          ],
          finale: 'Only the **scientific method** is still standing. Around it spins the **research cycle** — the loop that keeps testing what we think we know.',
          cycle: ['Observe', 'Question', 'Hypothesis', 'Test', 'Analyse', 'Share'],
        },
      },
      name: {
        terms: [
          { term: 'Tenacity', kid: 'Believing something because you always have.', pro: 'Peirce (1877): clinging to a belief and avoiding anything that contradicts it. Comfortable, but it can never correct itself.' },
          { term: 'Authority', kid: 'Believing because an important person or book says so.', pro: 'Accepting knowledge from experts, textbooks, documentation or tradition. Unavoidable (nobody can test everything) but only as reliable as the authority’s own evidence.' },
          { term: 'A priori method', kid: 'Believing what seems reasonable.', pro: 'Peirce’s “agreeable to reason”: accepting what seems self-evident. Proof in CS is its disciplined form — but premises that describe the real world must still be tested.' },
          { term: 'Empiricism', kid: 'Learning by watching and experiencing.', pro: 'Knowledge from observation and sense experience — the basis of empirical research. A single personal experience is an anecdote, not yet evidence.' },
          { term: 'Scientific method', kid: 'Guess, test, check and share — again and again.', pro: 'A systematic, public, self-correcting cycle: observe, question, hypothesise, test, analyse, report (Kerlinger 1986). Claims stay tentative and open to refutation (Popper 1959).' },
          { term: 'Deduction & induction', kid: 'From a rule to a case, and from cases to a rule.', pro: 'Deduction derives conclusions that must follow from premises (proofs). Induction generalises from observations (experiments, surveys). Science uses both: deduce a prediction, then test it.' },
          { term: 'Validation', kid: 'Checking that what we believe is really true.', pro: 'Establishing that knowledge is supported by evidence, through replication, peer review, triangulation and serious attempts at falsification.' },
        ],
        body: [
          'Charles Peirce (1877) described four ways people “fix” a belief: **tenacity**, **authority**, the **a priori** method and **science**. Kerlinger (1986) used them as the starting point for defining scientific research, and most textbooks add **personal experience** as a fifth.',
          'Computer scientists use all of them every day: we trust the documentation (authority), reason about code (a priori), and remember what worked last time (experience). Research begins when we ==turn a belief into a testable claim== and check it in a way others can repeat.',
          '**Validating** knowledge means gathering evidence, making the method, data and code **public**, letting others **replicate** it, putting it through **peer review**, and trying hard to **falsify** it. Whatever survives is our best current knowledge — never final.',
        ],
        takeaway: 'Evidence + checkable by others + self-correcting = scientific knowledge. Every other way of knowing is a good place to find a question.',
      },
      check: [
        { q: '“Everyone in our team knows tabs are faster than spaces. We’ve always done it this way.” Which way of knowing is this?', options: ['Authority', 'Tenacity', 'Scientific method', 'A priori'], answer: 1, why: 'Holding a belief because it is familiar and habitual is tenacity.' },
        { q: 'What makes the scientific method different from the other ways of knowing?', options: ['It is always right', 'It is self-correcting: claims are tested publicly and dropped if they fail', 'It only uses computers', 'It relies on famous scientists'], answer: 1, why: 'Science can be wrong — but it is built to find and fix its own errors.' },
        { q: 'In the research cycle, what comes straight after forming a hypothesis?', options: ['Sharing the results', 'Testing it with data or an experiment', 'Choosing a title', 'Asking an expert'], answer: 1, why: 'Observe → question → hypothesis → **test** → analyse → share.' },
        { q: '“I ran it once on my machine and it was faster, so it is faster.” What is the main weakness?', options: ['It is not peer reviewed yet', 'It is one private experience that others cannot check and may not be typical', 'It uses the wrong language', 'Nothing — that is enough evidence'], answer: 1, why: 'One run on one machine is an anecdote. Repeated runs, other machines and a published method turn it into evidence.' },
      ],
      sources: ['peirce1877', 'popper1959', 'kerlinger1986', 'devi2017', 'kumar2019'],
      live: { query: 'epistemology computer science knowledge', label: 'how computing validates knowledge' },
      proposal: { field: 'significance', prompt: 'Why does your study matter? Which belief in your area is currently taken on habit or authority, and how will your study test it?' },
    },

    // ───────────────────────── 3
    {
      id: 'questions', part: 'u1', minutes: 25,
      title: 'Research problems, topics & questions',
      short: 'Squeeze a fog of curiosity into a sharp beam.',
      bigIdea: 'A good question is a flashlight: the ==narrower the beam==, the more clearly you see.',
      picture: {
        story: '“Are video games good?” is too big — good for **whom**? good at **what**? “Do 10-year-olds who play puzzle games 20 minutes a day score higher on maths tests after a month?” is a question you could actually answer. You squeezed fog into a beam by saying **who**, **what**, and **how you will measure** it.',
        points: [
          { h: 'Who?', t: 'Pick the people, programs or systems you will study.' },
          { h: 'What?', t: 'Pick the thing you change or look at.' },
          { h: 'How will you know?', t: 'Pick something you can **count or observe**.' },
        ],
        remember: 'Who + What + Measure = a question you can actually answer.',
      },
      lab: {
        component: 'questionFunnel',
        title: 'The question funnel',
        task: 'Choose a Who, a What and a Measure. Vague choices keep the funnel wide and the beam blurry.',
        goal: 'Make the beam sharp: pick three specific parts.',
        data: {
          template: 'Does {what} change {measure} for {who}?',
          slots: [
            { id: 'who', label: 'Who', options: [
              { t: 'people', vague: true },
              { t: 'first-year CS students' },
              { t: 'open-source maintainers' },
              { t: 'smart-home devices on a home Wi-Fi network' },
            ] },
            { id: 'what', label: 'What', options: [
              { t: 'technology', vague: true },
              { t: 'an AI pair-programming assistant' },
              { t: 'a code-review checklist' },
              { t: 'an energy-aware task scheduler' },
            ] },
            { id: 'measure', label: 'Measure', options: [
              { t: 'things', vague: true },
              { t: 'the number of bugs found per hour' },
              { t: 'time to merge a pull request (hours)' },
              { t: 'battery life (hours)' },
            ] },
          ],
        },
      },
      name: {
        terms: [
          { term: 'Research problem', kid: 'Something that is wrong, unknown or puzzling.', pro: 'A gap, difficulty or contradiction worth studying — in people, programs, problems or phenomena (Kumar 2019). A good CS problem is real, specific and matters to someone.' },
          { term: 'Research topic', kid: 'The area your study is about, in a few words.', pro: 'A narrowed subject area (“AI assistants in first-year programming labs”) from which a problem statement, objectives and questions are derived.' },
          { term: 'Research question', kid: 'The exact question your study answers.', pro: 'The precise question a study is designed to answer (RQ). It fixes the method, the data and what counts as an answer.' },
          { term: 'Hypothesis', kid: 'Your best guess, written so it could be proven wrong.', pro: 'A testable prediction about a relationship (H₁), paired with a null hypothesis (H₀) of no effect.' },
          { term: 'Operationalisation', kid: 'Turning a fuzzy word into something you can count.', pro: 'Defining how an abstract construct (“productivity”) is measured (“merged PRs per week”). A poor one is a construct-validity threat.' },
          { term: 'Question types', kid: 'Different kinds of questions need different tools.', pro: 'Easterbrook et al. (2008): exploratory (what is X like?), base-rate (how often?), relationship (does X go with Y?), causal (does X cause Y?), design (what is a better way to do X?).' },
          { term: 'HARKing', kid: 'Changing your question after peeking at the answer.', pro: 'Hypothesising After the Results are Known (Kerr 1998). Makes chance findings look like discoveries. Fix: write the RQ first; preregister.' },
        ],
        body: [
          'From **topic** to **question**: pick a broad area you care about → narrow it to a **topic** → write the **problem statement** (what is wrong or unknown, and for whom) → set **objectives** (what you will do) → turn each objective into a **research question**. Kumar (2019) suggests checking interest, size, your expertise, data availability and ethics before you commit.',
          'Good places to find CS problems: the “future work” and “limitations” sections of recent papers, bug trackers and developer forums, local organisations with a real need, and claims everyone believes but nobody has tested.',
          'The *type* of question picks the method. “How do teams use feature flags?” is **exploratory** → interviews or a case study. “Do feature flags reduce rollback time?” is **causal** → an experiment or quasi-experiment.',
          'A good RQ is **FINER**: Feasible, Interesting, Novel, Ethical, Relevant. If you cannot get the data, it is not feasible. If no one would change what they do because of your answer, it is not relevant.',
          'Write the RQ ==before== you collect data, and keep it fixed. You can add new exploratory questions later — just label them honestly as exploratory.',
        ],
        takeaway: 'Say who, what and how you will measure — then let the question type choose the method.',
      },
      check: [
        { q: 'Which is the sharpest research question?', options: ['Is AI good for programmers?', 'How does AI affect software?', 'Do first-year students with an AI assistant finish lab tasks faster (in minutes) than those without?', 'What is the future of AI coding?'], answer: 2, why: 'It names who (first-year students), what (AI assistant) and a measure (minutes).' },
        { q: '“Does pair programming cause fewer defects?” is which type of question?', options: ['Exploratory', 'Base-rate', 'Causal', 'Design'], answer: 2, why: 'It asks whether X *causes* Y — that needs a design that can rule out other causes.' },
        { q: 'Measuring “developer productivity” as “lines of code per day” is risky because…', options: ['It is hard to count', 'It may not capture what productivity really means', 'It is illegal', 'It makes the RQ exploratory'], answer: 1, why: 'That is a construct-validity problem: deleting 500 lines can be the most productive thing you do all week.' },
      ],
      sources: ['kumar2019', 'easterbrook2008', 'kerr1998', 'creswell2022', 'oates2022'],
      live: { query: 'research questions empirical software engineering', label: 'how researchers frame questions' },
      proposal: { field: 'rq', prompt: 'Write your research question. Name the who, the what and the measure.' },
    },

    // ───────────────────────── 4
    {
      id: 'literature', part: 'u1', minutes: 30,
      title: 'Finding & reading the literature',
      short: 'Papers hold hands — follow them both ways.',
      bigIdea: 'Papers ==hold hands==. Follow the hands backwards and forwards and you find everything that matters.',
      picture: {
        story: 'At the end of every paper is a list that says “I learned from these”. Those are hands reaching **back in time**. Newer papers that mention it are hands reaching **forward**. Start from one good paper, follow the hands, and you can map a whole topic — like tracing a family tree.',
        points: [
          { h: 'Read in three passes', t: 'A 5-minute look first. Then an hour on the main ideas and figures. Only the best papers get a deep third pass.' },
          { h: 'Snowball', t: 'Look **back** at its references and **forward** at who cites it.' },
          { h: 'Keep a log', t: 'Write down how you searched, so someone else could find the same papers.' },
        ],
        remember: 'One strong seed paper + hands both ways + a written log = a literature review anyone can repeat.',
      },
      lab: {
        component: 'citationGraph',
        title: 'The living citation map',
        task: 'Each ball is a real paper pulled live from OpenAlex. Click one, then follow its hands: look back or look forward.',
        goal: 'Expand the map twice.',
        data: {
          seeds: [
            { label: 'Keshav 2007 — How to Read a Paper', doi: '10.1145/1273445.1273458' },
            { label: 'Wohlin 2014 — Snowballing guidelines', doi: '10.1145/2601248.2601268' },
            { label: 'Tichy 1998 — Should CS experiment more?', doi: '10.1109/2.675631' },
            { label: 'Stol & Fitzgerald 2018 — The ABC of SE research', doi: '10.1145/3241743' },
          ],
        },
      },
      name: {
        terms: [
          { term: 'Literature review', kid: 'A tour of what people already found.', pro: 'A synthesis of prior work that shows what is known, what is contested, and where your gap is.' },
          { term: 'Systematic literature review', kid: 'A search so careful anyone could repeat it.', pro: 'A protocol-driven review with fixed search strings, databases, inclusion/exclusion criteria and quality assessment (Kitchenham 2004; Kitchenham & Charters 2007).' },
          { term: 'Snowballing', kid: 'Following a paper’s hands back and forward.', pro: 'Backward (references) and forward (citations) traversal from a start set, repeated until no new relevant papers appear (Wohlin 2014).' },
          { term: 'Three-pass reading', kid: 'Skim, then read, then study.', pro: 'Keshav (2007): pass 1 ≈ 5 min for the five Cs (category, context, correctness, contributions, clarity); pass 2 ≈ 1 h for content; pass 3 to virtually re-implement it.' },
          { term: 'PRISMA flow', kid: 'A picture of how many papers you found, threw out and kept.', pro: 'The PRISMA 2020 reporting standard (Page et al. 2021): identification → screening → eligibility → included, with counts and reasons.' },
          { term: 'Research gap', kid: 'The hole in what everyone knows.', pro: 'Not “nobody did exactly this”, but: results conflict, were only shown on toy data, are outdated, or miss a population or setting.' },
        ],
        body: [
          'Search scholarly indexes, not just the web: ACM Digital Library, IEEE Xplore, DBLP, Scopus, Google Scholar, Semantic Scholar, arXiv and **OpenAlex** — the open index of hundreds of millions of works that powers the 3D map you just played with.',
          'Citation counts show what is ==popular==, not what is ==right==. A 1998 classic has had decades to collect citations; a 2025 paper with 40 may be growing faster.',
          'Keep a simple table as you read: paper, question, method, sample, main finding, limitation. When the *limitation* column starts repeating, you have found your gap.',
        ],
        takeaway: 'Start from a strong seed, snowball both ways, read in passes, and log every step.',
      },
      check: [
        { q: 'Forward snowballing means…', options: ['Reading the paper’s reference list', 'Finding newer papers that cite it', 'Googling the title', 'Reading the abstract first'], answer: 1, why: 'Forward = hands reaching to the future: who cited this paper later?' },
        { q: 'In Keshav’s first pass you should…', options: ['Re-implement the paper', 'Check every proof', 'Read title, abstract, intro, headings and conclusion in about 5 minutes', 'Email the authors'], answer: 2, why: 'Pass one is a quick bird’s-eye view to decide whether to read on.' },
        { q: 'What makes a systematic review “systematic”?', options: ['It is very long', 'A written, repeatable protocol with inclusion criteria', 'It only uses recent papers', 'It uses AI to summarise'], answer: 1, why: 'The protocol is what lets someone else repeat the search and get the same set.' },
      ],
      sources: ['keshav2007', 'kitchenham2004', 'kitchenham2007', 'wohlin2014', 'prisma2020'],
      live: { query: 'systematic literature review software engineering', label: 'systematic reviews in computing' },
      proposal: { field: 'lit', prompt: 'List three seed papers and the gap you see between them.' },
    },

    // ───────────────────────── 5
    {
      id: 'methods', part: 'u2', minutes: 25,
      title: 'Types of CS research methodology',
      short: 'Precise, realistic, general — pick two.',
      bigIdea: 'Every method is a ==trade-off==: you cannot be precise, realistic and general all at once.',
      picture: {
        story: 'Think of a camera. Zoom right in and you see tiny details sharply (**precise**) but not the whole park. Zoom out and you see everything (**general**) but it is blurry. Shoot in a real, busy park (**realistic**) and you can’t control who walks into the picture. Every research method is a camera setting.',
        points: [
          { h: 'Precise', t: 'Control everything, like a lab test. Accurate, but a bit artificial.' },
          { h: 'Realistic', t: 'Study the real world, like visiting a real company. True to life, but messy.' },
          { h: 'General', t: 'Ask lots of people, like a big survey. Wide, but shallow.' },
        ],
        remember: 'Pick the method your question needs, then say out loud what it costs you.',
      },
      lab: {
        component: 'methodSpace',
        title: 'The trade-off cube',
        task: 'Move the sliders. Pushing one up pulls the others down. The glowing ball is the method that fits what you care about.',
        goal: 'Visit at least three different methods.',
        data: {
          budget: 1.7,
          axes: [
            { id: 'g', label: 'Generality', kid: 'covers many' },
            { id: 'p', label: 'Precision', kid: 'measures exactly' },
            { id: 'r', label: 'Realism', kid: 'real-world setting' },
          ],
          // Illustrative positions after Stol & Fitzgerald (2018) / McGrath (1981).
          methods: [
            { name: 'Laboratory experiment', g: 0.25, p: 0.95, r: 0.15, kind: 'empirical', what: 'A controlled setting where you change one variable and randomly assign participants or inputs.', eg: 'Two groups of students debug the same code, with and without a new visual debugger.' },
            { name: 'Experimental simulation', g: 0.3, p: 0.72, r: 0.5, kind: 'empirical', what: 'A lab set up to feel like the real world.', eg: 'Developers do a realistic on-call incident in a mock control room.' },
            { name: 'Field experiment', g: 0.3, p: 0.55, r: 0.85, kind: 'empirical', what: 'You change something in a real setting and compare.', eg: 'A/B test of a new code-review bot in a live company.' },
            { name: 'Field study', g: 0.12, p: 0.18, r: 0.97, kind: 'empirical', what: 'You observe a real setting without changing it — case studies, ethnography.', eg: 'Six months embedded with a game-studio team.' },
            { name: 'Judgment study', g: 0.55, p: 0.5, r: 0.18, kind: 'empirical', what: 'Experts rate or rank things in a neutral setting.', eg: 'A Delphi panel of security experts ranks threat scenarios.' },
            { name: 'Sample study', g: 0.95, p: 0.3, r: 0.12, kind: 'empirical', what: 'Survey or mine many actors to describe a population.', eg: 'A survey of 2,000 maintainers, or mining 1M GitHub repos.' },
            { name: 'Formal theory', g: 0.88, p: 0.1, r: 0.55, kind: 'non-empirical', what: 'Build general theory or proofs from what is already known.', eg: 'A formal model of consensus that proves a safety property.' },
            { name: 'Computer simulation', g: 0.6, p: 0.88, r: 0.08, kind: 'non-empirical', what: 'Model a system in software and run it under controlled conditions.', eg: 'Simulating 10,000 network nodes to test a routing protocol.' },
          ],
        },
      },
      name: {
        terms: [
          { term: 'Basic vs applied research', kid: 'Finding out for its own sake, or to fix a real problem.', pro: 'Basic (pure) research extends knowledge without an immediate use; applied research solves a practical problem. Most CS projects are applied (Kumar 2019).' },
          { term: 'Quantitative vs qualitative', kid: 'Counting things, or understanding words and meanings.', pro: 'Quantitative research measures and tests with numbers; qualitative research explores meanings, experiences and reasons. Mixed methods combine them.' },
          { term: 'ABC framework', kid: 'Every method trades off three good things.', pro: 'Stol & Fitzgerald (2018), after McGrath (1981): maximise Generalisability over Actors, precision of measuring Behaviour, or realism of Context — never all three.' },
          { term: 'Case study', kid: 'Looking very closely at one real example.', pro: 'An in-depth empirical study of a contemporary phenomenon in its real context (Runeson & Höst 2009). A kind of field study.' },
          { term: 'Survey', kid: 'Asking lots of people the same questions.', pro: 'A sample study using questionnaires to describe a population; needs sampling strategy, validated instruments and response-rate reporting.' },
          { term: 'Benchmarking', kid: 'A fair race on the same track for every system.', pro: 'Evaluating systems on standard workloads and metrics so results are comparable across papers.' },
          { term: 'Mixed methods', kid: 'Using numbers and words together.', pro: 'Combining quantitative and qualitative methods in one study, often to explain (“why?”) or generalise (“how many?”) a finding.' },
          { term: 'Triangulation', kid: 'Checking the answer from more than one side.', pro: 'Using multiple methods, data sources or researchers so the weakness of one is covered by another.' },
        ],
        body: [
          'Kumar (2019) classifies research three ways. By **application**: basic or applied. By **objective**: descriptive (what is it like?), correlational (what goes together?), explanatory (why?) and exploratory (what is out there?). By **mode of inquiry**: quantitative or qualitative.',
          'In CS, those combine into familiar **research methodologies**: theoretical/formal (proofs, models), experimental (controlled tests and benchmarks), design science or build-and-evaluate (most final-year projects), simulation, surveys, case studies, and repository mining. A **CS research project** becomes research — not just a build — when it states a question and evaluates its artefact against it.',
          'In the ABC framework, gaining one dimension costs another. That is why strong research programmes use ==more than one method== — a survey to see how common something is, then a case study to see why.',
          'Computer science adds its own favourites: **benchmarking**, **design science** (build–evaluate cycles), **formal methods** (proofs, model checking) and **repository mining**.',
          'Before you start, read the ACM SIGSOFT **Empirical Standards** (Ralph et al. 2020) for your method. They list exactly what reviewers expect from a survey, a case study, an experiment and more.',
        ],
        takeaway: 'Question type → method. Name the dimension you sacrificed, and triangulate if you can.',
      },
      check: [
        { q: 'An A/B test on a live website, randomly showing half the users a new button, is a…', options: ['Laboratory experiment', 'Field experiment', 'Sample study', 'Formal theory'], answer: 1, why: 'You manipulate a variable (field + experiment) in a real setting.' },
        { q: 'Why can’t one study max out generality, precision and realism together?', options: ['It is too expensive', 'Control makes settings artificial, realism adds noise, and reaching many actors limits depth', 'Reviewers forbid it', 'It can, with enough data'], answer: 1, why: 'Each gain in one dimension physically costs another — a dilemma, not a budget issue.' },
        { q: 'You want to know how 2,000 open-source maintainers feel about burnout. Best first fit?', options: ['Laboratory experiment', 'Sample study (survey)', 'Computer simulation', 'Formal proof'], answer: 1, why: 'Many actors, a description of a population → a sample study.' },
      ],
      sources: ['kumar2019', 'melton2022', 'mcgrath1981', 'stol2018', 'easterbrook2008', 'runeson2009', 'peffers2007', 'ralph2020'],
      live: { query: 'research strategy empirical methods software engineering', label: 'choosing research methods' },
      proposal: { field: 'method', prompt: 'Which method will you use, and which dimension (G, P or R) are you giving up?' },
    },

    // ───────────────────────── 6
    {
      id: 'experiments', part: 'u2', minutes: 30,
      title: 'Experiments: fair tests',
      short: 'Change one thing. Repeat. Shuffle.',
      bigIdea: 'A fair test changes ==one thing==, keeps everything else the same — and then does it again, and again.',
      picture: {
        story: 'Two runners race once and Sam wins. But Sam ran first, when the track was dry, and Alex ran after the rain. Was Sam faster — or just lucky? A fair race uses the same track, swaps who goes first, and races many times. Computers have “weather” too: other programs running, cold caches, even the length of your username.',
        points: [
          { h: 'Change one thing', t: 'That is the **independent variable** — the thing you control.' },
          { h: 'Measure one thing', t: 'That is the **dependent variable** — the result you watch.' },
          { h: 'Beat luck', t: 'Repeat many times and **shuffle the order** so nobody always gets the dry track.' },
        ],
        remember: 'One change, many repeats, shuffled order, quiet machine — and write all of it down.',
      },
      lab: {
        component: 'benchmarkLab',
        title: 'The benchmark race',
        task: 'Race Algorithm A against B. Try one run first. Then make the test fair and see whether the “winner” changes.',
        goal: 'Run a fair test: warm-up on, order shuffled, quiet machine, at least 20 runs.',
        data: {
          trueA: 100, trueB: 104,        // ms — A is genuinely a little faster
          coldPenalty: 18,               // first run in a pair on a cold cache
          noisyLoad: { sd: 11, spikeP: 0.3, spike: 40 },
          quietLoad: { sd: 2.5 },
          fairRuns: 20,
        },
      },
      name: {
        terms: [
          { term: 'Independent variable', kid: 'The thing you change on purpose.', pro: 'The factor manipulated by the experimenter (treatment), e.g. algorithm, tool, or interface.' },
          { term: 'Dependent variable', kid: 'The result you measure.', pro: 'The outcome observed as a function of the independent variable, e.g. runtime, defects, task time.' },
          { term: 'Confounding variable', kid: 'A hidden helper that changes the result without you noticing.', pro: 'A variable linked to both treatment and outcome — e.g. run order linked to cache warmth — that creates a fake effect.' },
          { term: 'Randomisation', kid: 'Shuffling so luck is shared fairly.', pro: 'Random assignment of subjects or ordering of runs so unknown factors spread evenly across conditions.' },
          { term: 'Baseline', kid: 'The old way you compare against.', pro: 'The control condition or state-of-the-art method a new technique must beat to be interesting.' },
          { term: 'Quasi-experiment', kid: 'Like an experiment, but you can’t shuffle who gets what.', pro: 'Compares pre-existing groups (e.g. teams that already chose a tool); weaker causal claims (Cook & Campbell 1979).' },
        ],
        body: [
          'Mytkowicz et al. (2009) showed that just changing the size of UNIX environment variables or the link order of object files could swing measured speed-ups enough to ==flip conclusions==. Georges, Buytaert & Eeckhout (2007) showed Java benchmark results need many runs, warm-up and confidence intervals to be trusted.',
          'With people, the same logic holds: randomly assign participants, **counterbalance** task order (people learn as they go), and keep instructions identical. Wohlin et al. (2000; 2nd ed. 2012) is the standard guide for software-engineering experiments; Basili et al. (1986) laid the foundation.',
          'Always report the setup: hardware, OS, versions, compiler flags, dataset, number of runs, warm-up policy and how outliers were handled.',
        ],
        takeaway: 'Control what you can, randomise what you can’t, repeat until the noise settles — and report the setup.',
      },
      check: [
        { q: 'You always run compiler A first, when caches are cold. Run order is a…', options: ['Dependent variable', 'Confounding variable', 'Control group', 'Hypothesis'], answer: 1, why: 'Order is tied to both the treatment (always A first) and the outcome (slower) — a confounder.' },
        { q: 'Why randomise the order of runs or participants?', options: ['To make analysis harder', 'So unknown factors spread evenly instead of favouring one condition', 'To make effects bigger', 'Because reviewers like it'], answer: 1, why: 'You can’t control what you don’t know about — shuffling shares it out fairly.' },
        { q: 'You compare existing companies that use Rust vs C++. You can’t assign them. This is a…', options: ['True experiment', 'Quasi-experiment', 'Formal proof', 'Mapping study'], answer: 1, why: 'Without random assignment, other differences between the companies might explain the result.' },
      ],
      sources: ['kumar2019', 'basili1986', 'cook1979', 'georges2007', 'mytkowicz2009', 'wohlin2012'],
      live: { query: 'benchmarking methodology performance evaluation reproducibility', label: 'experiment & benchmark design' },
      proposal: { field: 'design', prompt: 'Name your independent variable(s), dependent variable(s), and two confounders you will control.' },
    },

    // ───────────────────────── 7
    {
      id: 'qualitative', part: 'u2', minutes: 25,
      title: 'Qualitative research: listening well',
      short: 'Numbers say how much. Words say why.',
      bigIdea: 'Numbers tell you ==how much==. Words tell you ==why==.',
      picture: {
        story: 'Your school asks “Do you like lunch?” and 70% say no. Useful — but why? Ask ten kids and listen: “the queue is too long”, “it is cold”, “my friends eat at a different time”. Sort what they said into piles. The piles are **themes** — and now you know what to fix.',
        points: [
          { h: 'Collect words', t: 'Interviews, open survey answers, chat logs, observations.' },
          { h: 'Label pieces', t: 'Give each important bit a short tag — a **code**.' },
          { h: 'Group into themes', t: 'Codes that belong together become a theme: the story in the data.' },
        ],
        remember: 'Collect words → label them → group the labels → show quotes as proof.',
      },
      lab: {
        component: 'affinity',
        title: 'The theme wall',
        task: 'Twelve sticky notes from (made-up) developer interviews about code review. Click a note, then the theme it belongs to.',
        goal: 'Code all twelve notes.',
        data: {
          themes: [
            { id: 'time', label: 'Time pressure' },
            { id: 'learn', label: 'Learning' },
            { id: 'social', label: 'Social friction' },
            { id: 'tool', label: 'Tools & process' },
          ],
          notes: [
            { t: 'I approve big PRs without really reading them when the sprint ends on Friday.', ref: 'time' },
            { t: 'My best lessons about our codebase came from review comments.', ref: 'learn' },
            { t: 'Some reviewers nitpick style just to show they are senior.', ref: 'social' },
            { t: 'CI takes 40 minutes, so I batch everything into one huge PR.', ref: 'tool' },
            { t: 'I wait two days for a review and lose all my context.', ref: 'time' },
            { t: 'I feel nervous asking questions in threads everyone can see.', ref: 'social' },
            { t: 'Auto-formatting ended most of our style arguments.', ref: 'tool' },
            { t: 'Reading seniors’ code shows me patterns I would never think of.', ref: 'learn' },
            { t: 'There is no checklist, so every reviewer looks for different things.', ref: 'tool' },
            { t: 'I skip tests for the review because the deadline is tomorrow.', ref: 'time' },
            { t: 'One blunt comment made me avoid that reviewer for months.', ref: 'social' },
            { t: 'Pairing on a review with my mentor taught me how to read diffs.', ref: 'learn' },
          ],
        },
      },
      name: {
        terms: [
          { term: 'Coding', kid: 'Putting short labels on bits of what people said.', pro: 'Assigning labels to segments of qualitative data; codes can be inductive (from the data) or deductive (from a codebook).' },
          { term: 'Thematic analysis', kid: 'Sorting labels into piles that tell a story.', pro: 'Braun & Clarke (2006): familiarise → generate codes → construct themes → review → define & name → write up.' },
          { term: 'Grounded theory', kid: 'Letting the explanation grow out of the data.', pro: 'Glaser & Strauss (1967): build theory from data through constant comparison and theoretical sampling until saturation.' },
          { term: 'Saturation', kid: 'When new interviews stop telling you new things.', pro: 'The point where additional data no longer yields new codes or themes — a common stopping rule.' },
          { term: 'Cohen’s kappa', kid: 'How much two people agree, beyond luck.', pro: 'κ = (pₒ − pₑ)/(1 − pₑ). 0 = chance agreement, 1 = perfect (Cohen 1960).' },
          { term: 'Reflexivity', kid: 'Noticing how you yourself shape what you see.', pro: 'Explicit reflection on the researcher’s position, assumptions and influence on data and interpretation.' },
        ],
        body: [
          'Qualitative research is not “research without maths” — it is research about ==meaning==. It is the right door for exploratory “how” and “why” questions, like *how do on-call engineers decide to wake up a colleague?*',
          'Rigour comes from transparency: an interview guide, an audit trail from codes to themes, quotes as evidence, and reflexivity. Agreement statistics like Cohen’s κ help when coding against a fixed codebook, but Braun & Clarke (2019) note that reflexive thematic analysis does not require them.',
          '**Mixed methods** combine the two: a survey shows *how many* developers distrust AI suggestions; interviews explain *why*.',
        ],
        takeaway: 'Words → codes → themes → quotes as evidence, with a clear trail anyone can audit.',
      },
      check: [
        { q: 'Best method for “Why do junior developers avoid asking for code review?”', options: ['Benchmark', 'Semi-structured interviews', 'Formal proof', 'Randomised lab experiment'], answer: 1, why: 'A “why” question about experience → listen to people.' },
        { q: 'In thematic analysis, a “code” is…', options: ['Source code', 'A short label for a meaningful piece of data', 'A p-value', 'A survey question'], answer: 1, why: 'Codes are the building blocks that themes are made from.' },
        { q: 'Cohen’s κ = 0 means…', options: ['Perfect agreement', 'Agreement no better than chance', 'Total disagreement is impossible', 'One coder did all the work'], answer: 1, why: 'κ subtracts the agreement you would expect by luck alone.' },
      ],
      sources: ['glaser1967', 'cohen1960', 'lincoln1985', 'braun2006', 'braun2019'],
      live: { query: 'qualitative research thematic analysis software developers interviews', label: 'qualitative computing research' },
      proposal: { field: 'data', prompt: 'What data will you collect, from whom, and how many (people, runs, repos)?' },
    },

    // ───────────────────────── 8
    {
      id: 'validity', part: 'u3', minutes: 20,
      title: 'Validity: internal vs external',
      short: 'Hit the same spot — and make it the bullseye.',
      bigIdea: '==Reliable== means you hit the same spot every time. ==Valid== means that spot is the bullseye.',
      picture: {
        story: 'Throw darts. If they land in a tight bunch in the corner, you are **reliable but wrong** — something is pushing you off. If they are spread all over, you are **unreliable**. Good research is a tight bunch right on the bullseye. Threats to validity are the winds that push your darts.',
        points: [
          { h: 'Bias pushes', t: 'A systematic error moves every dart the same way.' },
          { h: 'Noise scatters', t: 'Random error spreads the darts out.' },
          { h: 'Name the winds', t: 'Good papers list their threats — and what they did about each one.' },
        ],
        remember: 'Name the threat, say how you reduced it, admit what is left.',
      },
      lab: {
        component: 'dartboard',
        title: 'The validity dartboard',
        task: 'Set bias (push) and noise (scatter), then throw a round. Land one round in each of the four corners.',
        goal: 'Find all four combinations.',
        data: {
          quadrants: [
            { id: 'vr', label: 'Valid & reliable', note: 'Tight and centred — the goal.' },
            { id: 'r', label: 'Reliable, not valid', note: 'Tight but off-centre — a systematic bias.' },
            { id: 'v', label: 'Valid on average, not reliable', note: 'Centred but scattered — too much noise.' },
            { id: 'none', label: 'Neither', note: 'Off-centre and scattered.' },
          ],
        },
      },
      name: {
        terms: [
          { term: 'Reliability', kid: 'Getting the same answer when you do it again.', pro: 'Consistency of a measurement across repetitions, raters or instruments.' },
          { term: 'Internal validity', kid: 'Did X really cause Y — or did something else?', pro: 'Confidence that a causal claim is not due to confounds: history, maturation, selection, instrumentation, testing effects (Cook & Campbell 1979).' },
          { term: 'External validity', kid: 'Would it work somewhere else too?', pro: 'Generalisability to other people, settings, systems and times.' },
          { term: 'Construct validity', kid: 'Did you measure what you meant to measure?', pro: 'Fit between the theoretical construct and its operational measure (is “code quality” really a linter score?).' },
          { term: 'Conclusion validity', kid: 'Is the maths right?', pro: 'Appropriate statistical tests, adequate power, no fishing or p-hacking.' },
        ],
        body: [
          '**Internal vs external validity** (Campbell 1957). *Internal*: inside your study, did X really cause the change in Y, or did something else? *External*: outside your study, would the result hold for other people, systems, settings and times? They often ==pull against each other==: tight lab control raises internal validity but makes the setting artificial; a messy real-world study generalises better but has more rival explanations.',
          'Wohlin et al. (2012) organise threats into these ==four classic types== for software engineering. Qualitative research uses parallel ideas — credibility, transferability, dependability, confirmability (Lincoln & Guba 1985).',
          'A **Threats to Validity** section is not a confession box — it is a map. For each threat say what it is, how you mitigated it, and what risk remains.',
          'Studies that use LLMs add new threats: models change silently, outputs vary run to run, and benchmarks may have leaked into training data (Sallou, Durieux & Panichella 2024).',
        ],
        takeaway: 'Reliable is not enough. Aim for tight *and* centred — and map every threat honestly.',
      },
      check: [
        { q: 'A tightly controlled lab experiment on 20 volunteers shows a new IDE plug-in speeds up debugging. Which is most likely strong — and which weak?', options: ['Both strong', 'Internal strong, external weak', 'External strong, internal weak', 'Both weak'], answer: 1, why: 'Control and random assignment protect internal validity; 20 volunteers in an artificial lab limit generalisation.' },
        { q: 'Your tool is tested only on 5 Java projects from one company. Biggest worry?', options: ['Internal validity', 'External validity', 'Conclusion validity', 'Reliability'], answer: 1, why: 'Would it work on other languages, companies or project sizes? That is generalisation.' },
        { q: 'You measure “developer happiness” by counting emoji in commit messages. Which validity is shaky?', options: ['External', 'Conclusion', 'Construct', 'Reliability'], answer: 2, why: 'Emoji count may not capture happiness at all — the measure doesn’t fit the idea.' },
        { q: 'A tight cluster far from the bullseye means…', options: ['Valid and reliable', 'Reliable but biased', 'Valid but unreliable', 'Pure chance'], answer: 1, why: 'Consistent (reliable) but systematically pushed off target (not valid).' },
      ],
      sources: ['campbell1957', 'shadish2002', 'coe2021', 'cook1979', 'lincoln1985', 'runeson2009', 'wohlin2012', 'sallou2024'],
      live: { query: 'threats to validity software engineering research', label: 'threats to validity' },
      proposal: { field: 'threats', prompt: 'List your top three threats to validity and how you will reduce each one.' },
    },

    // ───────────────────────── 9
    {
      id: 'sampling', part: 'u3', minutes: 30,
      title: 'Populations, samples & sampling',
      short: 'Taste the soup without drinking the whole pot.',
      bigIdea: 'A ==sample== is only part of the population. Chosen well, it tells you about the whole. Chosen badly, it lies.',
      picture: {
        story: 'To check whether a big pot of soup needs salt, you don’t drink the whole pot. You **stir it** and taste **one spoonful**. The pot is the **population**; the spoonful is the **sample**. If you forget to stir and only skim the top, your spoonful might be all oil — a **biased** sample.',
        points: [
          { h: 'Population', t: 'Everyone (or everything) you want to know about — all CS students, all Android apps, all GitHub repositories.' },
          { h: 'Sample', t: 'The part you actually study, because studying everyone costs too much.' },
          { h: 'Stir first', t: 'Choosing at random gives everyone a fair chance. Picking whoever is nearest does not.' },
        ],
        remember: 'Name your population, say what list you picked from, explain how you chose — and admit who you might have missed.',
      },
      lab: {
        component: 'sampling',
        title: 'The sampling hall',
        task: '360 students fill 12 lab rooms, coloured by year group. Pick a procedure and draw a sample — then compare its year mix and average weekly coding hours with the whole population.',
        goal: 'Try four procedures, from both families.',
        data: {
          strata: [
            { name: 'Year 1', share: 0.4, hours: 4, spread: 2.5, color: 'part-think' },
            { name: 'Year 2', share: 0.3, hours: 7, spread: 3, color: 'part-find' },
            { name: 'Year 3', share: 0.2, hours: 11, spread: 3.5, color: 'part-listen' },
            { name: 'Year 4', share: 0.1, hours: 15, spread: 4, color: 'part-test' },
          ],
          procedures: [
            { id: 'random', family: 'probability', name: 'Simple random', how: 'Every student has the same chance — like drawing names from a hat.', lesson: 'Small samples can still be unlucky, but there is **no systematic bias**.' },
            { id: 'systematic', family: 'probability', name: 'Systematic', how: 'Take every *k*-th name on the list after a random start (*k* = N ÷ n).', lesson: 'Easy and fair — unless the list has a repeating pattern that lines up with *k*.' },
            { id: 'stratified', family: 'probability', name: 'Stratified', how: 'Split the population into groups (**strata** — here, year groups) and randomly sample each one in proportion.', lesson: 'Every subgroup is guaranteed its fair share — usually the most accurate.' },
            { id: 'cluster', family: 'probability', name: 'Cluster', how: 'Randomly pick whole groups (**clusters** — here, lab rooms) and study everyone inside them.', lesson: 'Cheap when people are spread out — but rooms differ, so results swing more from draw to draw. Draw again and see.' },
            { id: 'convenience', family: 'non-probability', name: 'Convenience', how: 'Ask whoever is easiest to reach — here, the students nearest you.', lesson: 'Fast and very common in student projects — but the front rooms are full of first-years, so the answer is **biased**.' },
            { id: 'purposive', family: 'non-probability', name: 'Purposive', how: 'Hand-pick people who fit a purpose, such as experienced coders for expert interviews.', lesson: 'Right for qualitative depth or expert opinion — wrong for estimating an average.' },
            { id: 'snowball', family: 'non-probability', name: 'Snowball', how: 'Start with a few people and ask each one to refer friends, who refer their friends… (Goodman 1961).', lesson: 'Great for hidden or hard-to-reach groups — but friends resemble each other, so the snowball stays in its bubble. Same idea as **snowballing** through citations in the literature module.' },
            { id: 'quota', family: 'non-probability', name: 'Quota', how: 'Fill a quota for each group (e.g. 40% Year 1) — but pick conveniently within each group.', lesson: 'The mix looks right, yet *who* you picked inside each group is still convenient, not random.' },
          ],
        },
      },
      name: {
        terms: [
          { term: 'Population', kid: 'Everyone you want to learn about.', pro: 'The complete set of units — people, programs, systems, artefacts — a study aims to describe or generalise to. Define it precisely: who, where, when.' },
          { term: 'Sampling frame', kid: 'The list you actually pick from.', pro: 'The concrete list or source the sample is drawn from (a class register, an app store, a GitHub search). Gaps between frame and population cause coverage bias.' },
          { term: 'Sample', kid: 'The part of the population you actually study.', pro: 'A subset of the population selected for study. Its **statistics** estimate the population’s **parameters**.' },
          { term: 'Probability sampling', kid: 'Everyone has a known chance to be picked.', pro: 'Simple random, systematic, stratified and cluster sampling. Lets you estimate sampling error and generalise statistically (Cochran 1977).' },
          { term: 'Non-probability sampling', kid: 'Picking by convenience or judgement.', pro: 'Convenience, purposive, snowball and quota sampling. Often unavoidable in CS, but limits statistical generalisation (Baltes & Ralph 2022).' },
          { term: 'Sampling bias', kid: 'When your sample is not like the whole group.', pro: 'A systematic difference between sample and population caused by how units were selected. A bigger sample does not fix it.' },
          { term: 'Sample size', kid: 'How many you pick.', pro: 'Larger random samples shrink sampling error (roughly with 1/√n). Choose n with a power analysis or a precision target, not by habit.' },
        ],
        body: [
          'The key research terms start here. A **population** has **parameters** (the true average, the true proportion); a **sample** gives **statistics** that estimate them. Kumar (2019) and Cochran (1977) split sampling designs into ==probability== (random) and ==non-probability== designs.',
          'Computer science has an unusual problem: often there is ==no list of the whole population==. Nobody has a register of all developers or all apps. Baltes & Ralph (2022) found that most software-engineering studies use convenience or purposive samples — so state your sampling frame honestly and do not overclaim.',
          'Software and data can be populations too: repositories, apps, bug reports, network traces. The same rules apply. Mining “the 100 most-starred repos” is a purposive sample, not a random one.',
        ],
        takeaway: 'Define the population, choose the procedure on purpose, report the frame, and match your claims to how you sampled.',
      },
      check: [
        { q: 'What is a sample in research?', options: ['The whole target population', 'A piece of food you get to try', 'An educated guess', 'Only part of the target population'], answer: 3, why: 'A sample is a **subset** of the target population, studied to learn about the whole. (“An educated guess” is a hypothesis.)' },
        { q: 'You split students into year groups and randomly pick from each group in proportion. This is…', options: ['Cluster sampling', 'Stratified sampling', 'Quota sampling', 'Snowball sampling'], answer: 1, why: 'Random selection **within** every subgroup is stratified. Quota sampling fills groups too, but not at random.' },
        { q: 'You want to interview people who run secret crypto-mining rigs. Which procedure fits best?', options: ['Simple random', 'Snowball', 'Systematic', 'Cluster'], answer: 1, why: 'A hidden population with no list — referrals from participants are often the only way in.' },
        { q: 'You survey the 50 students in your own tutorial and report about “all CS students”. The main problem is…', options: ['The sample is too large', 'Convenience sampling bias, so weak external validity', 'Too many strata', 'Nothing'], answer: 1, why: 'Easy-to-reach people may differ systematically from the population, so the result may not generalise.' },
      ],
      sources: ['cochran1977', 'goodman1961', 'kumar2019', 'coe2021', 'baltes2022'],
      live: { query: 'sampling software engineering research', label: 'sampling in computing research' },
      proposal: { field: 'sample', prompt: 'Define your population and sampling frame. Which procedure will you use, how many units, and who might you miss?' },
    },

    // ───────────────────────── 10
    {
      id: 'statistics', part: 'u3', minutes: 30,
      title: 'Measuring & statistics',
      short: 'One try is a guess. Many tries make a shape.',
      bigIdea: 'One measurement is a guess. Many measurements make a ==shape== — and the shape tells the truth.',
      picture: {
        story: 'Drop one marble through a board of pins and it lands anywhere — pure luck. Drop a thousand and they pile into a hill: tall in the middle, low at the edges. That hill is how nature hides the real answer inside lots of noisy tries. Statistics is just the maths of reading hills.',
        points: [
          { h: 'Average', t: 'The middle of the hill — your best guess.' },
          { h: 'Spread', t: 'How wide the hill is — how much the tries disagree.' },
          { h: 'Confidence', t: 'With more marbles you become surer where the middle really is.' },
        ],
        remember: 'Report the middle, the spread, and how sure you are.',
      },
      lab: {
        component: 'galton',
        title: 'The marble board',
        task: 'Drop marbles and watch the hill grow. Then switch to Detective mode: the board has a secret tilt. Drop enough to be sure before you guess.',
        goal: 'Solve the secret tilt.',
        data: { rows: 12, secretTilts: [0.5, 0.5, 0.57, 0.43, 0.62, 0.38] },
      },
      name: {
        terms: [
          { term: 'Mean and median', kid: 'The middle of the hill.', pro: 'Mean = sum/n; median = middle value. The median resists outliers — useful for long-tailed runtimes.' },
          { term: 'Standard deviation', kid: 'How wide the hill is.', pro: 'The typical distance of values from the mean; σ for a population, s for a sample.' },
          { term: 'Confidence interval', kid: 'A range that probably holds the true answer.', pro: 'A 95% CI procedure captures the true value in 95% of repeated samples. Its width shrinks roughly with 1/√n.' },
          { term: 'p-value', kid: 'How surprising your result would be if nothing were going on.', pro: 'P(data at least this extreme | H₀). It is NOT the probability that H₀ is true (ASA statement, Wasserstein & Lazar 2016).' },
          { term: 'Effect size', kid: 'How big the difference is — not just whether there is one.', pro: 'Cohen’s d, Cliff’s δ or Vargha–Delaney A₁₂. Report it next to every test (Cohen 1988; Arcuri & Briand 2011).' },
          { term: 'Statistical power', kid: 'The chance your test notices a real effect.', pro: '1 − β; grows with effect size, sample size and α. Underpowered studies flood the literature with false positives (Ioannidis 2005).' },
        ],
        body: [
          'The **Central Limit Theorem** is why the marble hill appears: add up lots of small random nudges and you get an approximately normal (bell-shaped) distribution — whatever the nudges look like.',
          'Computer-science data is often ==not normal==: runtimes have long tails, Likert answers are ordered categories. Plot first. When in doubt, use non-parametric tests (Mann–Whitney U, Wilcoxon) with effect sizes like Cliff’s δ or A₁₂ (Arcuri & Briand 2011).',
          'A tiny p-value with a tiny effect means “we are very sure of a difference nobody will notice”. Report **effect size + confidence interval**, and decide your analysis before you see the data.',
        ],
        takeaway: 'Effect size with a confidence interval beats a lonely p-value.',
      },
      check: [
        { q: 'You collect 4× as many samples. The confidence interval gets roughly…', options: ['4× narrower', '2× narrower', 'The same', 'Wider'], answer: 1, why: 'Width ∝ 1/√n, and √4 = 2.' },
        { q: 'p = 0.03 means…', options: ['There is a 3% chance H₀ is true', 'If there were no real effect, data this extreme would turn up about 3% of the time', 'The effect is 3% big', '97% of studies will replicate'], answer: 1, why: 'A p-value is about the data assuming H₀ — not the probability of H₀ itself.' },
        { q: 'Runtimes with a few very slow outliers. Which summary is more robust?', options: ['Mean', 'Median', 'Maximum', 'Sum'], answer: 1, why: 'One 10-second hiccup drags the mean; the median barely moves.' },
      ],
      sources: ['cohen1988', 'ioannidis2005', 'georges2007', 'arcuri2011', 'wasserstein2016'],
      live: { query: 'statistical analysis empirical software engineering effect size', label: 'statistics in CS research' },
      proposal: { field: 'analysis', prompt: 'How will you analyse your data? Which test, which effect size, and how many samples?' },
    },

    // ───────────────────────── 11
    {
      id: 'writing', part: 'u4', minutes: 25,
      title: 'Writing the research report',
      short: 'A paper is an hourglass.',
      bigIdea: 'A paper is an ==hourglass==: start wide, squeeze down to your exact contribution, then open back up to why it matters.',
      picture: {
        story: 'When you tell a friend about a film, you don’t start at minute 47. You say what kind of film it is, what the problem was, what the hero did, how it ended, and why it was great. A paper tells the same story: **problem → gap → what we did → what we found → why it matters**.',
        points: [
          { h: 'Lead with one idea', t: 'Write the paper to tell **one** clear idea.' },
          { h: 'Contributions up front', t: 'List exactly what is new, early, as bullet points.' },
          { h: 'Readers skim', t: 'Title, abstract, figures and conclusion must make sense on their own.' },
        ],
        remember: 'Wide → narrow → wide. One idea. Figures carry the evidence.',
      },
      lab: {
        component: 'paperShape',
        title: 'The hourglass paper',
        task: 'The sentences of an abstract got shuffled. Click them in the right order — each one lights up its part of the hourglass.',
        goal: 'Rebuild the abstract.',
        data: {
          sections: [
            { id: 'title', name: 'Title', w: 5.2, about: 'The one idea, in a phrase. Specific beats clever.' },
            { id: 'intro', name: 'Introduction', w: 4.4, about: 'Problem, why it matters, why it is hard, your key idea, your contributions.' },
            { id: 'related', name: 'Related work', w: 3.3, about: 'Compare and contrast — show the gap you fill. Never just a list.' },
            { id: 'method', name: 'Method / design', w: 2.0, about: 'Exactly what you built or did, in enough detail to repeat.' },
            { id: 'results', name: 'Results', w: 2.0, about: 'Evidence: figures, tables, numbers with uncertainty.' },
            { id: 'discussion', name: 'Discussion & threats', w: 3.4, about: 'What it means, where it may not hold.' },
            { id: 'conclusion', name: 'Conclusion', w: 4.6, about: 'The take-home message and what comes next.' },
          ],
          // Fictional example abstract (order = correct order).
          sentences: [
            { t: 'Code review is central to software quality, yet reviewers spend hours on changes that turn out to be trivial.', role: 'Context', section: 'intro' },
            { t: 'Existing triage tools rank changes by size alone, ignoring who wrote them and what they touch.', role: 'Gap', section: 'related' },
            { t: 'We present ReviewRank, which predicts review effort from change history, and evaluate it on 41,000 pull requests from 12 open-source projects.', role: 'Approach', section: 'method' },
            { t: 'ReviewRank cuts time-to-first-review by 23% (95% CI 18–28%) compared with size-based ordering.', role: 'Result', section: 'results' },
            { t: 'Teams can adopt effort-aware triage today; our tool and dataset are openly available.', role: 'Implication', section: 'conclusion' },
          ],
        },
      },
      name: {
        terms: [
          { term: 'IMRaD', kid: 'The usual order of a paper’s parts.', pro: 'Introduction, Methods, Results and Discussion — the dominant structure for empirical papers.' },
          { term: 'Abstract', kid: 'The whole story in five sentences.', pro: 'Context → gap → approach → key result (with numbers) → implication. Often the only part people read.' },
          { term: 'Contribution statement', kid: 'A list of exactly what is new.', pro: 'An explicit, bulleted list of claims in the introduction, each backed by a section of the paper.' },
          { term: 'Peer review', kid: 'Other experts checking your work before it is published.', pro: 'Single-, double-blind or open review; CS conferences add rebuttals and artifact evaluation.' },
          { term: 'Preprint', kid: 'An early public copy that hasn’t been checked yet.', pro: 'A version shared on e.g. arXiv before or during peer review — fast, but read critically.' },
        ],
        body: [
          'A CS project report or thesis usually runs: **title page, abstract, introduction** (problem, objectives, questions, significance), **literature review**, **methodology** (design, population and sample, instruments, analysis), **results**, **discussion**, **conclusion and recommendations**, **references** and **appendices**. It is the last of Kumar’s (2019) eight steps — and it mirrors the proposal you are building.',
          'Zobel’s *Writing for Computer Science* (1997; 3rd ed. 2014) and Simon Peyton Jones’s talk *How to Write a Great Research Paper* are the two classic guides. Whitesides (2004) suggests outlining your ==figures and tables first== — they are the evidence.',
          'Write the introduction to answer four questions: What is the problem? Why is it interesting? Why is it hard (why do naive approaches fail)? What is our key idea, and what did we show?',
          'In CS, top conferences (ICSE, CHI, NeurIPS, SOSP, STOC…) are often as prestigious as journals. Preprints spread results fast but have not been peer reviewed yet.',
        ],
        takeaway: 'Tell one idea, state contributions early, and let figures carry the evidence.',
      },
      check: [
        { q: 'What comes first in a good abstract?', options: ['Result numbers', 'Context / problem', 'Threats to validity', 'Future work'], answer: 1, why: 'Readers need to know why they should care before what you found.' },
        { q: 'A related-work section should…', options: ['List every paper you read', 'Compare and contrast to position your contribution', 'Be skipped if space is short', 'Only go in an appendix'], answer: 1, why: 'Its job is to show the gap you fill.' },
        { q: 'A preprint on arXiv is…', options: ['Always peer reviewed', 'A public version that may not yet be peer reviewed', 'Not allowed to be cited', 'A kind of journal'], answer: 1, why: 'Useful and fast, but not yet checked by reviewers.' },
      ],
      sources: ['kumar2019', 'hamming1986', 'peytonjones2004', 'whitesides2004', 'zobel2014'],
      live: { query: 'scientific writing computer science paper', label: 'writing research papers' },
      proposal: { field: 'abstract', prompt: 'Draft your five-sentence abstract: context, gap, approach, expected result, implication.' },
    },

    // ───────────────────────── 12
    {
      id: 'referencing', part: 'u4', minutes: 25,
      title: 'Citing & referencing',
      short: 'Give credit — in the exact shape your reader expects.',
      bigIdea: 'A citation is a ==signpost==: a short mark in your text that points to a full reference, so any reader can find exactly what you used.',
      picture: {
        story: 'When you tell a friend a surprising fact, they ask “says who?”. A citation answers: **(Runeson & Höst, 2009)**. The reference list at the end gives the full address — like a library card — so they can go and read it. Different schools write the address in a different order, but every address has the **same parts**: who, when, what, and where.',
        points: [
          { h: 'Two halves', t: 'A short **in-text citation** where you use the idea, and a full **reference** at the end.' },
          { h: 'Same parts, new order', t: 'Authors, year, title, where it was published, and a DOI link. Styles only rearrange them.' },
          { h: 'Two families', t: '**Author–date** styles (APA, Harvard) put names and years in the text. **Numbered** styles (IEEE, ACM) use [1].' },
        ],
        remember: 'Every borrowed idea gets a signpost, and every signpost points to a full reference.',
      },
      lab: {
        component: 'referenceBuilder',
        title: 'The reference builder',
        task: 'A reference has been broken into bricks. Choose a style, then click the bricks in the order that style needs. Italic parts lean.',
        goal: 'Build the reference in APA and in IEEE.',
        data: {
          example: { type: 'article', authors: [{ given: 'P.', family: 'Runeson' }, { given: 'M.', family: 'Höst' }], etal: false, year: 2009, title: 'Guidelines for conducting and reporting case study research in software engineering', venue: 'Empirical Software Engineering', volume: '14', issue: '2', pages: '131–164', doi: '10.1007/s10664-008-9102-8' },
          goalStyles: ['apa', 'ieee'],
          hints: {
            apa: { authors: 'Every reference starts with the **authors**: surname, then initials.', year: 'In APA the **year** comes straight after the authors, in brackets.', title: 'After the year comes the **title** of the article.', venue: 'Next: the **journal name**, in italics.', vol: 'Then the **volume** (italic) and issue.', pages: 'Then the **page range**.', doi: 'Finish with the **DOI** link.' },
            harvard: { authors: 'Start with the **authors**.', year: 'Harvard is author–date too: the **year** follows the authors.', title: 'Then the article **title**, in single quotes.', venue: 'Then the **journal**, in italics.', vol: 'Then volume(issue).', pages: 'Then **pp.** and the pages.', doi: 'End with the **DOI**.' },
            ieee: { authors: 'Start with the **authors** — initials first in IEEE.', title: 'IEEE puts the **title**, in quotes, straight after the authors. The year waits until near the end.', venue: 'After the title: the **journal**, in italics.', vol: 'Then **vol.** and **no.**', pages: 'Then **pp.** — the pages.', year: 'In IEEE the **year** comes after the pages.', doi: 'Finish with the **DOI**.' },
            acm: { authors: 'Start with the **authors**.', year: 'ACM puts the **year** right after the authors.', title: 'Then the **title**.', venue: 'Then the **journal**, in italics.', vol: 'Then volume, issue (year).', pages: 'Then the **pages**.', doi: 'Finish with the **DOI** link.' },
          },
        },
      },
      name: {
        terms: [
          { term: 'Citation', kid: 'A short note in your text saying where an idea came from.', pro: 'An in-text pointer to a source: (Author, Year) in author–date styles, [n] in numbered styles. Needed for quotes, paraphrases, data, figures and reused code.' },
          { term: 'Reference list', kid: 'The full list of sources at the end.', pro: 'Complete details of every work cited — and only works cited. A bibliography may also list background reading.' },
          { term: 'APA style', kid: 'Names and year in brackets.', pro: 'American Psychological Association, 7th ed. (2020). Author–date; alphabetical list; “&” between authors; DOI written as a URL.' },
          { term: 'IEEE style', kid: 'Numbers in square brackets.', pro: 'Numbered [1] in order of first citation; initials before surnames; article titles in quotes. Standard at IEEE venues and common across CS.' },
          { term: 'Harvard style', kid: 'Like APA, with small differences.', pro: 'A family of author–date styles with no single official manual; (Author Year) in text. Check your institution’s version.' },
          { term: 'DOI', kid: 'A permanent ID number for a paper.', pro: 'Digital Object Identifier, e.g. 10.1145/…; https://doi.org/ + DOI keeps working even if the publisher’s website moves. Crossref holds the metadata.' },
          { term: 'Plagiarism', kid: 'Using someone else’s work as if it were yours.', pro: 'Presenting others’ words, ideas, code or data without credit — including self-plagiarism and undisclosed AI-generated text. A serious academic offence.' },
          { term: 'Reference manager', kid: 'An app that stores your sources and formats them for you.', pro: 'Zotero, Mendeley, JabRef or BibTeX/BibLaTeX store metadata once and print it in any style. Always proof-read the output.' },
        ],
        body: [
          'Cite whenever you **quote**, **paraphrase**, or use someone’s **data, figures, code or idea**. You do not need to cite common knowledge (“Python is a programming language”). When in doubt, cite.',
          'Most CS venues use ==numbered styles==: IEEE for IEEE conferences and journals, the ACM Reference Format for ACM venues. Many departments ask for ==APA or Harvard== in project reports and theses. The parts never change — a reference manager can switch style in one click.',
          '**Generate** references from the DOI whenever you can: publisher metadata beats retyping. Then proof-read — name particles (van, de), capital letters and missing page numbers often need a manual fix.',
        ],
        takeaway: 'Same parts, different arrangement. Use the style your department or venue asks for, generate it from the DOI, then proof-read.',
      },
      check: [
        { q: 'Which is an APA in-text citation for a 2009 paper by Runeson and Höst?', options: ['[1]', '(Runeson & Höst, 2009)', 'Runeson, P. and Höst, M. 2009', '(2009, Runeson)'], answer: 1, why: 'APA is author–date, with “&” between two authors and a comma before the year.' },
        { q: 'In an IEEE reference list, the references are ordered…', options: ['Alphabetically by author', 'By year, newest first', 'In the order they are first cited in the text', 'By journal'], answer: 2, why: 'Numbered styles number sources [1], [2]… as they first appear.' },
        { q: 'What does a DOI give you?', options: ['The paper’s word count', 'A permanent link to the work that survives website changes', 'The author’s email address', 'Proof that it was peer reviewed'], answer: 1, why: 'A DOI is a persistent identifier: https://doi.org/ + DOI always resolves to the work.' },
        { q: 'You paraphrase an idea from a blog post without naming the blog. This is…', options: ['Fine — paraphrasing changes the words', 'Plagiarism — ideas need credit, not just words', 'Only a problem in APA', 'Common knowledge'], answer: 1, why: 'Credit is owed for ideas as well as wording.' },
      ],
      sources: ['apa2020', 'zobel2014', 'kumar2019', 'devi2017'],
      live: { query: 'citation practices references computer science', label: 'citation and referencing practice' },
      proposal: { field: 'refs', prompt: 'List your key references in the style your department uses. Generate them from DOIs in the lab, then proof-read.' },
    },

    // ───────────────────────── 13
    {
      id: 'ethics-repro', part: 'u4', minutes: 25,
      title: 'Ethics, reproducibility & open science',
      short: 'If no one can build it again, it isn’t finished.',
      bigIdea: 'If nobody else can ==build it again==, it isn’t finished.',
      picture: {
        story: 'You bake an amazing cake and give your friend the recipe: “flour, eggs, some sugar, bake it”. Their cake flops. Which flour? How much sugar? How hot? Research is a recipe: share the **exact ingredients** (code and data), the **oven** (computer setup) and the **steps** — and be kind to everyone who helped, like asking before you use their photo.',
        points: [
          { h: 'Be fair to people', t: 'Ask permission, protect privacy, do no harm.' },
          { h: 'Share the full recipe', t: 'Code, data, versions, seeds and instructions.' },
          { h: 'Be honest about tools', t: 'Say when and how you used AI.' },
        ],
        remember: 'Protect people. Share the whole recipe. Disclose your tools.',
      },
      lab: {
        component: 'reproTower',
        title: 'The reproducibility tower',
        task: 'Each block is something you can share. Choose blocks, then hand your tower to another lab and see if it stands.',
        goal: 'Earn the “Results Reproduced” badge.',
        data: {
          blocks: [
            { id: 'method', name: 'Clear method write-up', fixed: true },
            { id: 'code', name: 'Source code' },
            { id: 'data', name: 'Datasets' },
            { id: 'license', name: 'Open licence + archived DOI' },
            { id: 'env', name: 'Environment (versions / container)' },
            { id: 'readme', name: 'Step-by-step README & scripts' },
            { id: 'seeds', name: 'Random seeds & configs' },
            { id: 'hw', name: 'Hardware & runtime notes' },
            { id: 'llm', name: 'Model versions & prompts (AI used)' },
          ],
          badges: [
            { id: 'available', name: 'Artifacts Available', needs: ['code', 'data', 'license'] },
            { id: 'functional', name: 'Artifacts Functional', needs: ['code', 'data', 'license', 'env', 'readme'] },
            { id: 'reusable', name: 'Artifacts Reusable', needs: ['code', 'data', 'license', 'env', 'readme', 'seeds', 'hw'] },
            { id: 'reproduced', name: 'Results Reproduced', needs: ['code', 'data', 'license', 'env', 'readme', 'seeds', 'hw', 'llm'] },
          ],
        },
      },
      name: {
        terms: [
          { term: 'Informed consent', kid: 'Asking properly, and people saying yes knowing what it means.', pro: 'Participants voluntarily agree after understanding purpose, risks, data use and their right to withdraw.' },
          { term: 'Belmont principles', kid: 'Respect people, help not harm, be fair.', pro: 'Respect for persons, beneficence and justice (Belmont Report 1979) — the basis of ethics boards (IRB/REC).' },
          { term: 'Reproducibility', kid: 'Someone else using your recipe gets your cake.', pro: 'ACM (v1.1, 2020): repeatability = same team, same setup; reproducibility = different team, same setup/artefacts; replicability = different team, different setup.' },
          { term: 'FAIR data', kid: 'Data people can find and use.', pro: 'Findable, Accessible, Interoperable, Reusable (Wilkinson et al. 2016).' },
          { term: 'Preregistration', kid: 'Writing your plan down before you start, so you can’t change it secretly.', pro: 'Publicly time-stamping hypotheses, design and analysis plan before data collection; also “registered reports”.' },
          { term: 'AI disclosure', kid: 'Telling people when a robot helped.', pro: 'ACM (2023): generative AI cannot be an author; its use must be disclosed. LLM-study guidelines (Baltes, Wagner et al. 2025) ask for model, version, settings and prompts.' },
        ],
        body: [
          'Collberg & Proebsting (2016) tried to build the code behind hundreds of systems papers; a large share could not be built even with the authors’ help. Baker’s (2016) *Nature* survey found that ==more than 70%== of researchers had failed to reproduce another scientist’s experiment.',
          'ACM **Artifact Review and Badging** puts visible badges on papers: Available, Functional, Reusable, Results Reproduced, Results Replicated. Many CS conferences now run artifact-evaluation tracks.',
          'Ethics is not only about human participants. Mining GitHub, scraping social media, testing live systems for security bugs and dual-use AI all raise questions of consent, privacy, harm and responsible disclosure. The ACM Code of Ethics (2018) is the professional baseline; your institution’s ethics board is the formal one.',
        ],
        takeaway: 'A result only counts when someone else can rebuild it — and nobody was harmed along the way.',
      },
      check: [
        { q: 'In ACM terms, a different team using the authors’ own artefacts gets the same results. That is…', options: ['Repeatability', 'Reproducibility', 'Replicability', 'Reliability'], answer: 1, why: 'Different team + same artefacts/setup = reproducibility (ACM v1.1).' },
        { q: 'Which is NOT a Belmont principle?', options: ['Respect for persons', 'Beneficence', 'Justice', 'Profitability'], answer: 3, why: 'The three principles protect participants — money is not one of them.' },
        { q: 'Under ACM’s 2023 policy, can an AI chatbot be listed as a co-author?', options: ['Yes, if it wrote most of it', 'Yes, with the editor’s permission', 'No — AI tools can’t be authors; disclose their use instead', 'Only for the code'], answer: 2, why: 'Authors must take responsibility for the work — tools can’t.' },
      ],
      sources: ['belmont1979', 'baker2016', 'collberg2016', 'fair2016', 'acmcode2018', 'acmbadges2020', 'acmai2023', 'baltes2025'],
      live: { query: 'reproducibility artifact evaluation computer science', label: 'reproducibility & open science' },
      proposal: { field: 'ethics', prompt: 'What ethical risks does your study have, and what will you share so others can reproduce it?' },
    },
  ],

  // Capstone: fields are filled module by module.
  proposal: [
    { field: 'title', label: 'Working title', from: 'what-is-research' },
    { field: 'abstract', label: 'Abstract', from: 'writing' },
    { field: 'significance', label: 'Background & significance', from: 'knowing' },
    { field: 'rq', label: 'Problem, objectives & research questions', from: 'questions' },
    { field: 'lit', label: 'Literature review & gap', from: 'literature' },
    { field: 'method', label: 'Methodology & trade-off', from: 'methods' },
    { field: 'design', label: 'Variables & controls', from: 'experiments' },
    { field: 'sample', label: 'Population & sampling', from: 'sampling' },
    { field: 'data', label: 'Data collection', from: 'qualitative' },
    { field: 'analysis', label: 'Analysis plan', from: 'statistics' },
    { field: 'threats', label: 'Validity (internal & external)', from: 'validity' },
    { field: 'ethics', label: 'Ethics & reproducibility', from: 'ethics-repro' },
    { field: 'refs', label: 'References', from: 'referencing' },
  ],
};

// Convenience lookups (derived, never duplicated by hand)
export const MODULES = COURSE.modules.map((m, i) => ({ ...m, n: i + 1 }));
export const moduleById = (id) => MODULES.find((m) => m.id === id);
export const GLOSSARY = MODULES.flatMap((m) => m.name.terms.map((t) => ({ ...t, module: m.id, n: m.n })))
  .sort((a, b) => a.term.localeCompare(b.term));
