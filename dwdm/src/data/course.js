// ─────────────────────────────────────────────────────────────
//  THE COURSE. All teaching content lives here — words, quizzes,
//  lab data, project prompts. Views and 3D labs only *render* it.
//
//  Inline marks used in text:  **strong**   ==highlight==   [[glossary term]]
// ─────────────────────────────────────────────────────────────

export const COURSE = {
  title: 'Data Warehousing & Data Mining',
  code: 'DWDM',
  credits: '(3, 0, 3)',
  hero: ['Data warehousing', '& data mining'],
  description: 'How organisations collect scattered data into one trustworthy warehouse, analyse it from every angle with OLAP, and mine it for patterns, predictions, groups and oddities — responsibly.',
  objective: 'Students design and build a small dimensional warehouse, query it with OLAP, and apply the core mining techniques (association rules, classification, clustering, outlier detection), evaluating results and respecting privacy.',
  delivery: 'Lectures plus lab practicals. Every 3D lab here also works on a projector for class demonstrations.',
  texts: ['han2022', 'tan2019', 'kimball2013', 'inmon2005'],
  intro: 'Short modules, each starting with a picture a 10-year-old would get. Then you **play** with a 3D model until it clicks, and only then learn the technical words.',
  outcomes: [
    'Explain why warehouses exist and how they differ from everyday (OLTP) databases',
    'Design an ETL flow and a star schema with a clear grain',
    'Answer business questions with OLAP: roll-up, drill-down, slice, dice, pivot',
    'Choose storage and platforms: column stores, materialised views, lakes, lakehouses',
    'Prepare data and mine it: association rules, decision trees, clustering, outliers',
    'Evaluate models honestly and protect people’s privacy in mined data',
  ],
  outlineTitle: 'Course outline',
  // Line-by-line outline mapped to the modules that teach it. Swap in the official outline when one is supplied.
  outline: [
    { unit: 'u1', items: [
      { t: 'Introduction to data warehousing; OLTP vs OLAP; Inmon’s definition', m: ['what-is-dw'] },
      { t: 'Warehouse architecture: sources, staging, warehouse, data marts; ETL and ELT', m: ['etl'] },
      { t: 'Data quality, cleaning and integration', m: ['etl', 'preprocess'] },
      { t: 'Dimensional modelling: facts, dimensions, grain; star, snowflake, galaxy schemas', m: ['star'] },
    ] },
    { unit: 'u2', items: [
      { t: 'The multidimensional data model and the data cube', m: ['olap'] },
      { t: 'OLAP operations: roll-up, drill-down, slice, dice, pivot; ROLAP / MOLAP / HOLAP', m: ['olap'] },
      { t: 'Warehouse implementation: indexing, materialised views, column stores', m: ['storage'] },
      { t: 'Modern platforms: cloud warehouses, data lakes, lakehouses, medallion layers', m: ['lakehouse'] },
    ] },
    { unit: 'u3', items: [
      { t: 'Introduction to data mining; the KDD process and CRISP-DM', m: ['preprocess'] },
      { t: 'Data preprocessing: missing values, noise, normalisation, reduction', m: ['preprocess'] },
      { t: 'Frequent patterns and association rules: support, confidence, lift; Apriori, FP-growth', m: ['association'] },
    ] },
    { unit: 'u4', items: [
      { t: 'Classification: decision trees, information gain, Gini; overfitting and pruning', m: ['trees'] },
      { t: 'Other classifiers (k-NN, naive Bayes, ensembles) and model evaluation', m: ['evaluation'] },
      { t: 'Cluster analysis: k-means, hierarchical, density-based (DBSCAN)', m: ['clustering'] },
    ] },
    { unit: 'u5', items: [
      { t: 'Outlier and anomaly detection', m: ['outliers'] },
      { t: 'Privacy, ethics and law in data mining; trends and applications', m: ['privacy', 'capstone'] },
    ] },
  ],
  liveCount: { query: 'data warehouse OR data mining', text: 'new works on data warehousing and data mining' },
  libraryTitle: 'From Codd to the lakehouse',

  capstone: {
    nav: 'Your project',
    eyebrow: 'Capstone · built one module at a time',
    title: 'Your warehouse & mining project',
    lede: 'Pick one real organisation — a supermarket, a hospital, a mobile money operator, your university. Each module’s “Your turn” box designs one part of its warehouse and mining plan. Everything saves in this browser.',
    untitled: 'Untitled warehouse & mining project',
    filename: 'dwdm-project.md',
    fields: [
      { field: 'business', label: 'Organisation & the questions it can’t answer yet', from: 'what-is-dw' },
      { field: 'sources', label: 'Source systems & ETL plan', from: 'etl' },
      { field: 'schema', label: 'Grain, facts & dimensions (star schema)', from: 'star' },
      { field: 'olap', label: 'OLAP questions', from: 'olap' },
      { field: 'performance', label: 'Storage & speed choices', from: 'storage' },
      { field: 'platform', label: 'Platform & data layers', from: 'lakehouse' },
      { field: 'prep', label: 'Mining goal & preprocessing', from: 'preprocess' },
      { field: 'rules', label: 'Association analysis', from: 'association' },
      { field: 'classify', label: 'Prediction target & classifier', from: 'trees' },
      { field: 'evaluate', label: 'Evaluation plan', from: 'evaluation' },
      { field: 'clusters', label: 'Segmentation plan', from: 'clustering' },
      { field: 'outliers', label: 'Anomaly detection plan', from: 'outliers' },
      { field: 'ethics', label: 'Privacy, fairness & the law', from: 'privacy' },
    ],
  },

  modules: [
    // ───────────────────────── 1
    {
      id: 'what-is-dw', part: 'u1', minutes: 20,
      title: 'Why a data warehouse?',
      short: 'The shop counter and the library: two jobs, two kinds of database.',
      bigIdea: 'A shop’s till is built to ==record one sale fast==. A warehouse is built to ==answer big questions about all the sales ever==.',
      picture: {
        story: 'Auntie Akos runs a busy provision shop in Kumasi. Her **till** writes down every sale in a second, so the queue keeps moving. One evening she wonders: *“Which items sell best in the rainy season, and in which of my three shops?”* Asking the till would freeze the queue for an hour, and it only remembers this month anyway. So every night she copies the day’s sales into a big, tidy **storeroom of records**, sorted by item, shop and date. That storeroom is a data warehouse.',
        points: [
          { h: 'Two different jobs', t: 'The **till** (OLTP) handles many tiny writes: one sale, one payment. The **warehouse** (OLAP) handles a few huge reads: totals over years.' },
          { h: 'Copied, cleaned, kept', t: 'Data from many systems is **copied in**, **cleaned up** so it agrees, and **kept for years**. Nobody edits history in a warehouse.' },
          { h: 'Organised by topic', t: 'The till thinks in receipts. The warehouse thinks in **subjects**: sales, customers, products, time.' },
        ],
        remember: 'Run the business on the till. Understand the business with the warehouse.',
      },
      lab: {
        component: 'twoHouses',
        title: 'Till or warehouse?',
        task: 'A request appears. Click the building that should handle it: the **Till** (OLTP) or the **Warehouse** (OLAP).',
        goal: 'Route all eight requests.',
        data: {
          houses: [
            { id: 'oltp', name: 'Till · OLTP', note: 'many small, fast writes', color: 'part-test' },
            { id: 'olap', name: 'Warehouse · OLAP', note: 'few big reads over history', color: 'part-think' },
          ],
          tasks: [
            { q: 'Record that Kwame just paid GH₵ 45 for rice by mobile money.', a: 'oltp', why: 'One new row, written in milliseconds while the customer waits — a transaction.' },
            { q: 'Compare sales of umbrellas in the rainy vs dry season over the last five years.', a: 'olap', why: 'Reads millions of old rows and adds them up by season — an analytical query over history.' },
            { q: 'Update a customer’s phone number in their account.', a: 'oltp', why: 'Changing current data for one person is an everyday operational update.' },
            { q: 'Which of our 40 branches grew fastest since 2020, by product category?', a: 'olap', why: 'Aggregates across branches, categories and years — exactly what the warehouse is shaped for.' },
            { q: 'Check whether a seat on tomorrow’s 7am bus to Tamale is still free, and book it.', a: 'oltp', why: 'Must see the live state and lock it at once so two people can’t book the same seat.' },
            { q: 'Build a monthly report for the board combining sales, stock and HR data.', a: 'olap', why: 'Needs data integrated from several systems and kept over time.' },
            { q: 'Reduce stock by one when an item is scanned at the till.', a: 'oltp', why: 'A tiny write that must be correct right now.' },
            { q: 'Find customers whose spending dropped sharply in the last 3 months.', a: 'olap', why: 'A trend across time for every customer — scanning history, not a single record.' },
          ],
        },
      },
      name: {
        terms: [
          { term: 'Data warehouse', kid: 'A big, tidy storeroom of copies of all your old records, sorted so you can ask big questions.', pro: 'Inmon (2005): a subject-oriented, integrated, time-variant and non-volatile collection of data in support of management’s decision-making.' },
          { term: 'OLTP', kid: 'The till: lots of quick little writes.', pro: 'Online Transaction Processing. Many short read/write transactions on current data, normalised schemas, ACID guarantees, millisecond latency.' },
          { term: 'OLAP', kid: 'The thinking room: a few big questions over lots of history.', pro: 'Online Analytical Processing. Complex, read-mostly queries that aggregate large volumes of historical data across many dimensions (Codd et al. 1993).' },
          { term: 'Subject-oriented', kid: 'Sorted by topic, not by which machine made the data.', pro: 'Organised around business subjects (customer, product, sales) rather than applications (billing, POS, CRM).' },
          { term: 'Time-variant', kid: 'Remembers how things were, not just how they are now.', pro: 'Every record is tied to a time period, so history can be compared; warehouses typically keep 5–10+ years.' },
          { term: 'Non-volatile', kid: 'Once written, history isn’t rubbed out.', pro: 'Data is loaded and read, not updated in place; changes arrive as new loads, preserving past states.' },
          { term: 'Business intelligence', kid: 'Using the storeroom to make smarter decisions.', pro: 'The tools and practices (reports, dashboards, OLAP, mining) that turn warehouse data into decisions.' },
        ],
        body: [
          '**Why not just query the operational database?** Three reasons. Analytical queries scan huge amounts of data and would slow down the systems the business runs on. Operational data is scattered across many systems that disagree (one says “Gt. Accra”, another “Greater Accra”). And operational systems overwrite the past: change a price, and yesterday’s price is gone.',
          'Chaudhuri & Dayal (1997) sum it up: OLTP and OLAP have different workloads, so they need different designs. OLTP schemas are **normalised** to make writes safe. Warehouses are **denormalised** into stars and cubes to make reads fast.',
          '**Inmon vs Kimball.** Bill Inmon’s *top-down* approach builds one integrated, normalised enterprise warehouse first and feeds departmental **data marts** from it. Ralph Kimball’s *bottom-up* approach builds dimensional marts one business process at a time, joined by shared (“conformed”) dimensions. Most real systems mix both.',
          'Today, warehouses often live in the cloud (Snowflake, BigQuery, Redshift, Synapse) or inside a **lakehouse**. The ideas in this course are the same everywhere.',
        ],
        takeaway: 'OLTP records the business; OLAP understands it. A warehouse is integrated, historical, organised by subject and never edited in place.',
      },
      check: [
        { q: 'Which is NOT one of Inmon’s four properties of a data warehouse?', options: ['Subject-oriented', 'Time-variant', 'Real-time updatable', 'Non-volatile'], answer: 2, why: 'Warehouses are non-volatile: they are loaded and read, not updated in place. The four are subject-oriented, integrated, time-variant and non-volatile.' },
        { q: 'Why not run a 5-year sales analysis directly on the shop’s live till database?', options: ['SQL can’t add numbers', 'It would slow the till, the data is scattered, and old values were overwritten', 'Tills can’t store numbers', 'It is illegal'], answer: 1, why: 'Workload clash, missing integration and lost history are the three classic reasons for a separate warehouse.' },
        { q: 'Kimball’s approach to building a warehouse is best described as…', options: ['Top-down: one normalised enterprise model first', 'Bottom-up: dimensional marts per business process, joined by conformed dimensions', 'No modelling at all', 'Only for small companies'], answer: 1, why: 'Kimball builds marts process by process; Inmon builds the enterprise warehouse first.' },
      ],
      sources: ['inmon2005', 'kimball2013', 'codd1970', 'codd1993', 'chaudhuri1997', 'han2022'],
      live: { query: 'data warehouse architecture', label: 'data warehouse architecture' },
      proposal: { field: 'business', prompt: 'Pick your organisation. Name three questions its managers can’t answer today because the data is scattered or overwritten.' },
    },

    // ───────────────────────── 2
    {
      id: 'etl', part: 'u1', minutes: 25,
      title: 'Architecture & ETL: getting data in',
      short: 'Extract, clean, conform, load — or the warehouse fills with rubbish.',
      bigIdea: 'Data from different systems ==never agrees on its own==. ETL is the kitchen where it gets washed, chopped and put on one plate.',
      picture: {
        story: 'Three friends send you their football scores for the season. One writes dates as **03/04/25**, another as **April 3rd**. One writes **“Gt. Accra”**, another **“Greater Accra”**. One sent the same match **twice**. One forgot to say who played. Before you can make a league table, you must **collect** the lists, **fix** them so they agree, and **copy** them into one clean table. That is ETL.',
        points: [
          { h: 'Extract', t: 'Pull data out of each source system: the till, the mobile money app, the spreadsheet in the manager’s laptop.' },
          { h: 'Transform', t: 'Clean and **conform** it: one date format, one currency, one spelling of each region, no duplicates, no missing keys.' },
          { h: 'Load', t: 'Write the clean rows into the warehouse — usually every night, or in small batches all day.' },
        ],
        remember: 'Rubbish in, rubbish out. The warehouse is only as trustworthy as its ETL.',
      },
      lab: {
        component: 'etlPipeline',
        title: 'The ETL kitchen',
        task: 'Records from three sources ride a conveyor into the warehouse. Turn on the **transform steps** you need, then press **Run load**. Dirty records land red.',
        goal: 'Run a load with zero dirty records in the warehouse.',
        data: {
          sources: [
            { id: 'pos', name: 'Shop till (POS)', color: 'part-test' },
            { id: 'momo', name: 'Mobile money', color: 'part-listen' },
            { id: 'web', name: 'Online shop sheet', color: 'part-share' },
          ],
          steps: [
            { id: 'dedupe', short: 'Dedupe', label: 'Remove duplicates', fixes: 'dup', note: 'same receipt sent twice' },
            { id: 'dates', short: 'Dates', label: 'Standardise dates', fixes: 'date', note: '03/04/25 → 2025-04-03' },
            { id: 'money', short: 'Currency', label: 'Convert to GH₵', fixes: 'money', note: 'pesewas & USD → cedis' },
            { id: 'conform', short: 'Names', label: 'Conform names', fixes: 'name', note: '“Gt. Accra” → Greater Accra' },
            { id: 'quarantine', short: 'Keys', label: 'Quarantine missing keys', fixes: 'key', note: 'no product ID → set aside' },
          ],
          records: [
            { src: 'pos', text: 'R-1001 · 2025-04-03 · GH₵ 120 · Greater Accra', issue: null },
            { src: 'pos', text: 'R-1002 · 03/04/25 · GH₵ 45 · Ashanti', issue: 'date' },
            { src: 'pos', text: 'R-1002 · 03/04/25 · GH₵ 45 · Ashanti', issue: 'dup' },
            { src: 'momo', text: 'M-77 · 2025-04-03 · 1250 pesewas · Volta', issue: 'money' },
            { src: 'momo', text: 'M-78 · 2025-04-03 · GH₵ 60 · Gt. Accra', issue: 'name' },
            { src: 'momo', text: 'M-79 · 2025-04-04 · GH₵ 15 · product: —', issue: 'key' },
            { src: 'web', text: 'W-5 · April 4th · USD 20 · Northern', issue: 'date' },
            { src: 'web', text: 'W-6 · 2025-04-04 · USD 12 · Central', issue: 'money' },
            { src: 'web', text: 'W-7 · 2025-04-05 · GH₵ 200 · G. Accra', issue: 'name' },
            { src: 'pos', text: 'R-1003 · 2025-04-05 · GH₵ 80 · Western', issue: null },
            { src: 'web', text: 'W-8 · 2025-04-05 · GH₵ 35 · product: —', issue: 'key' },
            { src: 'momo', text: 'M-80 · 2025-04-05 · GH₵ 90 · Bono', issue: null },
          ],
        },
      },
      name: {
        terms: [
          { term: 'ETL', kid: 'Collect, clean, copy in.', pro: 'Extract–Transform–Load: data is extracted from sources, transformed in a staging area (cleaned, conformed, keyed), then loaded into the warehouse (Kimball & Caserta 2004).' },
          { term: 'ELT', kid: 'Copy in first, clean inside the warehouse.', pro: 'Extract–Load–Transform: raw data is loaded first and transformed with SQL inside a scalable cloud warehouse or lakehouse (e.g. with dbt).' },
          { term: 'Staging area', kid: 'The kitchen table where you wash things before serving.', pro: 'Intermediate storage where extracted data is cleaned and integrated before loading; not queried by end users.' },
          { term: 'Data mart', kid: 'A small shelf of the storeroom for one department.', pro: 'A subject- or department-specific subset of warehouse data (e.g. a sales mart), dependent on or independent of an enterprise warehouse.' },
          { term: 'Conformed dimension', kid: 'Everyone agrees “Greater Accra” is spelled one way.', pro: 'A dimension (customer, product, date) with identical keys and attributes shared across facts and marts, enabling drill-across.' },
          { term: 'Data quality', kid: 'How much you can trust the data.', pro: 'Dimensions include accuracy, completeness, consistency, timeliness and uniqueness (Batini et al. 2009).' },
          { term: 'Change data capture', kid: 'Only copying what changed since last time.', pro: 'CDC extracts inserts/updates/deletes from source logs so loads are incremental rather than full reloads.' },
        ],
        body: [
          'A classic **three-tier architecture** has a bottom tier (warehouse database, fed by ETL from operational sources and external data), a middle tier (OLAP server) and a top tier (reports, dashboards, mining tools). Metadata — what each column means and where it came from — runs alongside every tier.',
          'Rahm & Do (2000) split data-quality problems into **single-source** issues (typos, missing values, duplicates, wrong formats) and **multi-source** issues (different names for the same thing, conflicting units, overlapping records). Integration problems only appear when sources meet — which is exactly when you load a warehouse.',
          'Good ETL never silently drops bad data. Records that can’t be fixed (for example, a sale with no product ID) go to a **quarantine** or error table with a reason, so someone can fix the source. Every load writes an **audit** row: how many records came in, were loaded and were rejected.',
          'Modern teams often prefer **ELT**: land raw data cheaply first, then transform with SQL in the warehouse. The cleaning steps are the same; only the place changes.',
        ],
        takeaway: 'Extract from every source, transform until they agree, load with an audit trail — and quarantine what you can’t fix rather than hiding it.',
      },
      check: [
        { q: 'One system writes “Gt. Accra”, another “Greater Accra”. Which transform fixes it?', options: ['Deduplication', 'Conforming / standardising values', 'Currency conversion', 'Compression'], answer: 1, why: 'Mapping different spellings to one agreed value is conforming — a multi-source integration fix.' },
        { q: 'A sale arrives with no product ID. Best practice is to…', options: ['Load it and hope', 'Delete it silently', 'Quarantine it with a reason and report it', 'Invent a product ID'], answer: 2, why: 'Quarantine keeps the warehouse clean while making the problem visible so the source can be fixed.' },
        { q: 'What is the main difference between ETL and ELT?', options: ['ELT skips cleaning', 'Where the transformation happens: before loading vs inside the warehouse', 'ELT only works for text', 'ETL is newer'], answer: 1, why: 'Both clean data. ELT loads raw data first and transforms it inside a scalable warehouse.' },
      ],
      sources: ['kimball2004', 'rahm2000', 'vassiliadis2009', 'batini2009', 'chaudhuri1997', 'inmon2005'],
      live: { query: 'ETL data integration data quality', label: 'ETL & data quality' },
      proposal: { field: 'sources', prompt: 'List your organisation’s source systems. For each, name one data-quality problem you expect and the transform that fixes it.' },
    },

    // ───────────────────────── 3
    {
      id: 'star', part: 'u1', minutes: 25,
      title: 'Dimensional modelling: stars & snowflakes',
      short: 'Facts in the middle, the who-what-where-when around them.',
      bigIdea: 'Put the ==numbers you add up== in the middle, and the ==words you group by== around them. That is a star.',
      picture: {
        story: 'Think of a **receipt**. The middle of it is numbers: *3 items, GH₵ 45, GH₵ 5 discount*. Everything else **describes** those numbers: **what** was bought (Milo, 400g, Nestlé), **where** (Osu branch, Accra), **when** (Saturday 3 May), **who** (a loyalty customer aged 25–34). A star schema puts the numbers in one table in the centre — the **fact** table — and each kind of description in its own table around it — the **dimensions**.',
        points: [
          { h: 'Facts are numbers', t: 'Things you **add up** or average: quantity, amount, profit.' },
          { h: 'Dimensions are describers', t: 'Things you **group and filter by**: product, store, date, customer.' },
          { h: 'Grain first', t: 'Decide what **one row** means before anything else: one item on one receipt? One day’s total per shop?' },
        ],
        remember: 'Numbers in the middle, describers around them, and the grain decides what one row means.',
      },
      lab: {
        component: 'starSchema',
        title: 'Build the star',
        task: 'Columns from a messy sales receipt drop in one at a time. Send each one to the **fact table** (a measure) or to the right **dimension**. Then try **Snowflake** mode.',
        goal: 'Place all twelve columns correctly.',
        data: {
          grain: 'One row = one product line on one receipt',
          dims: [
            { id: 'product', name: 'Product', color: 'part-think' },
            { id: 'store', name: 'Store', color: 'part-find' },
            { id: 'date', name: 'Date', color: 'part-listen' },
            { id: 'customer', name: 'Customer', color: 'part-share' },
          ],
          columns: [
            { name: 'Quantity', a: 'fact', why: 'A number you add up: total units sold.' },
            { name: 'Sales amount (GH₵)', a: 'fact', why: 'The main additive measure.' },
            { name: 'Product name', a: 'product', why: 'Describes what was sold.' },
            { name: 'Store city', a: 'store', why: 'Describes where.' },
            { name: 'Month', a: 'date', why: 'Describes when — great for roll-ups.' },
            { name: 'Discount (GH₵)', a: 'fact', why: 'Additive: you can sum discounts.' },
            { name: 'Category', a: 'product', why: 'A higher level of the product hierarchy.', snow: 'Category' },
            { name: 'Customer age band', a: 'customer', why: 'Describes who.' },
            { name: 'Region', a: 'store', why: 'Store → city → region is a hierarchy.', snow: 'Region' },
            { name: 'Is public holiday?', a: 'date', why: 'A date attribute you will want to filter by.' },
            { name: 'Brand', a: 'product', why: 'Another product attribute.', snow: 'Brand' },
            { name: 'Loyalty tier', a: 'customer', why: 'Describes the customer.' },
          ],
        },
      },
      name: {
        terms: [
          { term: 'Fact table', kid: 'The middle table full of numbers.', pro: 'Stores measurements of a business process at a declared grain, with foreign keys to each dimension and numeric measures.' },
          { term: 'Dimension table', kid: 'A side table of describing words.', pro: 'Holds descriptive attributes (often wide and denormalised) used to filter, group and label facts; usually far fewer rows than the fact table.' },
          { term: 'Grain', kid: 'What one row means.', pro: 'The level of detail of a fact row, declared before choosing dimensions or facts (Kimball & Ross 2013). Atomic grain gives the most flexibility.' },
          { term: 'Star schema', kid: 'One number table with describer tables around it like points of a star.', pro: 'A fact table joined directly to denormalised dimension tables; simple for users and fast to query.' },
          { term: 'Snowflake schema', kid: 'A star whose points split into smaller pieces.', pro: 'Dimensions are normalised into sub-dimensions (product → category). Saves a little space but needs more joins.' },
          { term: 'Fact constellation', kid: 'Several stars sharing the same points.', pro: 'Also called a galaxy schema: multiple fact tables (sales, shipments) sharing conformed dimensions.' },
          { term: 'Surrogate key', kid: 'A simple number tag the warehouse gives each row.', pro: 'A meaningless integer key for a dimension row, independent of source-system keys; essential for tracking history.' },
          { term: 'Slowly changing dimension', kid: 'What to do when a customer moves town.', pro: 'SCD techniques: Type 1 overwrite, Type 2 add a new row with validity dates (keeps history), Type 3 add a “previous value” column.' },
          { term: 'Additive measure', kid: 'A number you can safely add up in every direction.', pro: 'Additive across all dimensions (sales amount); semi-additive across some (account balance — not over time); non-additive (ratios, percentages).' },
        ],
        body: [
          'Kimball’s **four-step design process**: (1) choose the business process (e.g. retail sales), (2) declare the grain, (3) identify the dimensions, (4) identify the facts. Getting the grain wrong is the most common modelling mistake.',
          '**Star or snowflake?** Stars repeat values (“Beverages” appears on every drink product row) but are easy to read and quick to join. Snowflakes remove that repetition at the cost of more joins. Disk is cheap and users matter, so Kimball recommends stars unless there is a strong reason.',
          'Dimensions often form **hierarchies**: day → month → quarter → year; store → city → region → country. These hierarchies are what OLAP roll-ups and drill-downs walk along (next module).',
          'When a customer moves from Kumasi to Accra, a **Type 2 SCD** adds a new customer row with a new surrogate key and valid-from/valid-to dates. Old sales stay linked to Kumasi; new ones to Accra. History stays true.',
        ],
        takeaway: 'Choose the process, declare the grain, then put additive numbers in the fact table and describing words in the dimensions.',
      },
      check: [
        { q: 'In a retail sales star schema, “Brand” belongs in…', options: ['The fact table', 'The product dimension', 'The date dimension', 'A separate fact table'], answer: 1, why: 'Brand describes the product; you group and filter by it.' },
        { q: 'A bank’s account balance is…', options: ['Fully additive', 'Semi-additive: you can sum across accounts but not across days', 'Not a measure', 'A dimension'], answer: 1, why: 'Adding Monday’s and Tuesday’s balance is meaningless; adding balances across accounts on one day is fine.' },
        { q: 'A customer moves town and you must keep old sales tied to the old town. Which technique?', options: ['SCD Type 1 (overwrite)', 'SCD Type 2 (new row with dates)', 'Delete the customer', 'Snowflake the customer'], answer: 1, why: 'Type 2 keeps full history by adding a new versioned row.' },
      ],
      sources: ['kimball2013', 'inmon2005', 'chaudhuri1997', 'linstedt2015', 'han2022'],
      live: { query: 'dimensional modeling star schema', label: 'dimensional modelling' },
      proposal: { field: 'schema', prompt: 'Declare the grain of your main fact table. List its measures and at least four dimensions, with two attributes each.' },
    },

    // ───────────────────────── 4
    {
      id: 'olap', part: 'u2', minutes: 30,
      title: 'The data cube & OLAP operations',
      short: 'Roll up, drill down, slice, dice, pivot — on live World Bank data.',
      bigIdea: 'Picture your data as a ==Rubik’s cube of numbers==. OLAP is turning, cutting and zooming that cube to see the answer.',
      picture: {
        story: 'Imagine a giant **box of sweets** sorted three ways: by **region** left to right, by **year** front to back, by **flavour** bottom to top. Each little compartment holds a number. Want the total per region? **Squash** the years together (roll-up). Want to look inside one region, country by country? **Zoom in** (drill-down). Only care about mango flavour? **Cut out** that one layer (slice). Want only two regions and two years? **Cut out a small block** (dice). Want to see it from the side? **Turn the box** (pivot).',
        points: [
          { h: 'Cells hold numbers', t: 'Each cell is one combination — *Sub-Saharan Africa · 2015–19 · Services* — holding a measure.' },
          { h: 'Hierarchies let you zoom', t: 'Country → region → world. Year → 5-year period → all years.' },
          { h: 'Five moves', t: '**Roll-up**, **drill-down**, **slice**, **dice**, **pivot**. Every dashboard is built from these.' },
        ],
        remember: 'Roll up to see the big picture, drill down to find the reason, slice and dice to focus, pivot to see it from another side.',
      },
      lab: {
        component: 'olapCube',
        title: 'The world economy cube',
        task: 'This cube holds **real World Bank data**: value added (US$ billions) by **region × time × sector**. Complete each mission using the OLAP moves in the panel. Click any cell to read it.',
        goal: 'Complete all five missions.',
        data: {
          periods: [[2000, 2004], [2005, 2009], [2010, 2014], [2015, 2019], [2020, 2023]],
          focusRegion: 'SSF',
          focusCountry: 'GHA',
          shortRegion: { LCN: 'Lat. Am. & Carib.', MEA: 'Mid. East & N. Africa', SSF: 'Sub-Saharan Africa', ECS: 'Europe & C. Asia', EAS: 'East Asia & Pacific', SAS: 'South Asia', NAC: 'North America' },
          missions: [
            { id: 'rollup', op: 'Roll-up', text: 'Roll **time** up to *All years*. Which region added the most value overall?' },
            { id: 'drill', op: 'Drill-down', text: 'Drill **geography** down into *Sub-Saharan Africa*. Find Ghana.' },
            { id: 'slice', op: 'Slice', text: 'Slice the cube to show **Agriculture** only.' },
            { id: 'dice', op: 'Dice', text: 'Dice: keep only **2–3 regions** and **2–3 periods**.' },
            { id: 'pivot', op: 'Pivot', text: 'Pivot the cube to swap which dimensions lie on which axes.' },
          ],
        },
      },
      name: {
        terms: [
          { term: 'Data cube', kid: 'A box of numbers sorted three (or more) ways.', pro: 'A multidimensional view where each cell holds aggregated measures for one combination of dimension values. Gray et al. (1997) defined CUBE as all group-bys at once.' },
          { term: 'Cuboid', kid: 'One way of squashing the box.', pro: 'One group-by of the cube. n dimensions (no hierarchies) give 2ⁿ cuboids, from the base cuboid to the apex (grand total).' },
          { term: 'Roll-up', kid: 'Squash detail together to see totals.', pro: 'Aggregate by climbing a hierarchy (city → region) or removing a dimension.' },
          { term: 'Drill-down', kid: 'Zoom in to see the pieces.', pro: 'The reverse of roll-up: go to finer granularity (region → country, year → month).' },
          { term: 'Slice', kid: 'Cut out one layer.', pro: 'Fix one dimension to a single value, producing a sub-cube with one fewer dimension.' },
          { term: 'Dice', kid: 'Cut out a smaller block.', pro: 'Select a sub-cube by choosing ranges or sets of values on two or more dimensions.' },
          { term: 'Pivot', kid: 'Turn the box to look from another side.', pro: 'Rotate the axes of the view (rows ↔ columns) without changing the data.' },
          { term: 'ROLAP / MOLAP / HOLAP', kid: 'Different ways to store the box.', pro: 'Relational OLAP (cube as SQL over star schemas), Multidimensional OLAP (pre-computed arrays), Hybrid (both).' },
        ],
        body: [
          'In SQL, roll-up and cube are built in: `GROUP BY ROLLUP(region, country)` gives country rows, region subtotals and a grand total; `GROUP BY CUBE(region, year, sector)` gives every combination. That is Gray et al.’s (1997) operator, now in every major warehouse.',
          'A cube with many dimensions has a lot of cuboids. Computing all of them is expensive, so systems **materialise** only the most useful ones and derive the rest (Harinarayan, Rajaraman & Ullman 1996). More on that in the next module.',
          '**Watch out for measure types.** Value added is a flow, so summing over years is fine. Population is a stock — summing 2020 and 2021 populations counts everyone twice. Use averages or the last value for semi-additive measures.',
          'The data in this lab is live from the World Bank’s World Development Indicators (indicators NV.AGR / NV.IND / NV.SRV .TOTL.CD). Missing country-years are left out of the totals, as a real warehouse would report them.',
        ],
        takeaway: 'OLAP = moving through a cube along hierarchies: roll-up and drill-down change detail, slice and dice change scope, pivot changes the view.',
      },
      check: [
        { q: 'Going from “sales per city” to “sales per region” is a…', options: ['Drill-down', 'Roll-up', 'Slice', 'Pivot'], answer: 1, why: 'Climbing a hierarchy to coarser detail is a roll-up.' },
        { q: '“Show only the year 2023” on a region × year × product cube is a…', options: ['Slice', 'Dice', 'Drill-down', 'Pivot'], answer: 0, why: 'Fixing one dimension to a single value is a slice.' },
        { q: 'A cube has 4 dimensions and no hierarchies. How many cuboids (group-bys) are there?', options: ['4', '8', '16', '24'], answer: 2, why: '2⁴ = 16, from the 4-D base cuboid down to the 0-D apex (grand total).' },
      ],
      sources: ['codd1993', 'gray1997', 'harinarayan1996', 'chaudhuri1997', 'han2022', 'kimball2013'],
      live: { query: 'OLAP data cube query', label: 'OLAP & data cubes' },
      proposal: { field: 'olap', prompt: 'Write five questions your managers would ask, and name the OLAP move (roll-up, drill-down, slice, dice, pivot) each one needs.' },
    },

    // ───────────────────────── 5
    {
      id: 'storage', part: 'u2', minutes: 25,
      title: 'Fast warehouses: columns, indexes & views',
      short: 'Read less data and answer faster.',
      bigIdea: 'The fastest data to read is the data you ==don’t have to read at all==.',
      picture: {
        story: 'Your teacher wants the **average maths score** of the whole school. In one office, each student’s file is a folder holding *everything* about them — name, address, every subject. To get maths, you open **every whole folder**. In the other office, there is one folder per **subject**: a single list of all maths scores. You open **one folder**. Even better: someone already wrote the average on the front of it.',
        points: [
          { h: 'Rows vs columns', t: 'A **row store** keeps each record together — great for the till. A **column store** keeps each column together — great for adding up one column over millions of rows.' },
          { h: 'Squash repeats', t: 'Columns hold similar values (“Ashanti, Ashanti, Ashanti…”), so they **compress** very well.' },
          { h: 'Pre-cook answers', t: 'A **materialised view** stores a summary you ask for often, so the answer is ready.' },
        ],
        remember: 'Store by column, compress, and pre-compute what people ask for most.',
      },
      lab: {
        component: 'columnStore',
        title: 'Rows vs columns on disk',
        task: 'Each block is one value in a 12-row sales table, grouped into disk pages. Pick a **layout**, then run each **query** and count how many pages light up.',
        goal: 'Run both queries in both layouts, then try compression and the materialised view.',
        data: {
          cols: ['Order', 'Date', 'Region', 'Product', 'Qty', 'Amount'],
          regions: ['Ashanti', 'Ashanti', 'Ashanti', 'Ashanti', 'Greater Accra', 'Greater Accra', 'Greater Accra', 'Greater Accra', 'Northern', 'Northern', 'Volta', 'Volta'],
          queries: [
            { id: 'agg', label: 'Total amount by region', sql: 'SELECT region, SUM(amount) … GROUP BY region', cols: ['Region', 'Amount'], rows: 'all' },
            { id: 'one', label: 'Everything about order #1007', sql: 'SELECT * FROM sales WHERE order = 1007', cols: 'all', rows: [6] },
          ],
        },
      },
      name: {
        terms: [
          { term: 'Row store', kid: 'Each student’s whole folder kept together.', pro: 'Stores complete tuples contiguously; ideal for OLTP point reads and writes.' },
          { term: 'Column store', kid: 'One folder per subject.', pro: 'Stores each attribute contiguously; queries read only needed columns, and similar values compress well (Stonebraker et al. 2005; Abadi et al. 2013).' },
          { term: 'Compression', kid: 'Writing “Ashanti ×4” instead of four Ashantis.', pro: 'Run-length, dictionary and bit-packing encodings shrink columns, cutting I/O; column stores can often query compressed data directly.' },
          { term: 'Bitmap index', kid: 'A yes/no list for each value.', pro: 'One bit-vector per distinct value of a low-cardinality column; AND/OR of bitmaps answers multi-condition filters very fast.' },
          { term: 'Materialised view', kid: 'An answer cooked in advance.', pro: 'A stored query result (e.g. sales by region by month) refreshed on load; the optimiser can answer matching queries from it.' },
          { term: 'Partitioning', kid: 'Shelves labelled by month, so you only open the right shelf.', pro: 'Splitting a table by a key (usually date) so queries skip irrelevant partitions (partition pruning).' },
          { term: 'MPP', kid: 'Many computers each adding up their own share.', pro: 'Massively parallel processing: data is distributed across nodes that scan and aggregate in parallel.' },
        ],
        body: [
          'Analytical queries usually touch **a few columns of very many rows**. A row store must read every column of every row; a column store reads only the columns named in the query. With 100-column fact tables, that can cut I/O by 10–100×.',
          'Sorting a column (e.g. by region, then date) creates long runs of equal values, so **run-length encoding** shrinks them dramatically. Abadi et al. (2013) describe how modern engines add **vectorised execution** (processing batches of values at once) and **late materialisation** (stitching rows together only at the end).',
          'Column stores are poor at the till’s job: inserting one row means touching every column file. That is why OLTP and OLAP still use different engines — or hybrid ones that keep a row-oriented write buffer.',
          'You can try all of this on your laptop with **DuckDB** (Raasveldt & Mühleisen 2019), a free, embedded column-store warehouse.',
        ],
        takeaway: 'Row stores win for single-record work; column stores, compression, partitions and materialised views win for analytics.',
      },
      check: [
        { q: 'A query sums one column over 50 million rows of a 60-column table. Which layout reads less data?', options: ['Row store', 'Column store', 'Both the same', 'Neither can do it'], answer: 1, why: 'The column store reads one column (plus any filter columns); the row store reads all 60.' },
        { q: 'Which column compresses best with run-length encoding?', options: ['A unique order ID', 'A sorted “region” column with 16 distinct values', 'A random price', 'A free-text comment'], answer: 1, why: 'Sorted, low-cardinality columns form long runs of equal values.' },
        { q: 'A materialised view of sales by region by month mainly trades…', options: ['Accuracy for speed', 'Storage and refresh work for query speed', 'Security for speed', 'Nothing — it is free'], answer: 1, why: 'You store and refresh a pre-computed result so matching queries are answered instantly.' },
      ],
      sources: ['stonebraker2005', 'abadi2013', 'harinarayan1996', 'melnik2010', 'raasveldt2019', 'chaudhuri1997'],
      live: { query: 'column store analytical database query processing', label: 'column stores & query processing' },
      proposal: { field: 'performance', prompt: 'Which two queries will your users run most? What partitioning, columns or materialised views would make them fast?' },
    },

    // ───────────────────────── 6
    {
      id: 'lakehouse', part: 'u2', minutes: 25,
      title: 'Lakes, lakehouses & the cloud',
      short: 'Bronze, silver, gold: refining raw data in layers.',
      bigIdea: 'Keep ==everything raw== somewhere cheap, then ==refine it in layers== until it is good enough to trust.',
      picture: {
        story: 'Gold miners near Obuasi don’t throw rock away. They dig up **raw ore** and keep it (**bronze**). They crush and wash it to remove the mud (**silver**). Then they melt it into bars of known purity that anyone can trade (**gold**). A lakehouse treats data the same way: keep the raw data, clean it into tables, then shape it into trusted business-ready tables.',
        points: [
          { h: 'Data lake', t: 'Cheap storage for **any** data, raw: logs, images, JSON, CSV. Flexible, but easily becomes a **swamp**.' },
          { h: 'Lakehouse', t: 'A lake plus **warehouse powers**: tables, transactions, schemas and fast SQL, on open file formats.' },
          { h: 'Medallion layers', t: '**Bronze** = raw as received. **Silver** = cleaned and joined. **Gold** = business-ready aggregates.' },
        ],
        remember: 'Bronze keeps the truth, silver makes it clean, gold makes it useful.',
      },
      lab: {
        component: 'medallion',
        title: 'The data refinery',
        task: 'Raw events pour into the lake. Press **Refine** to push them up through bronze → silver → gold. Then send each request to the layer that should serve it.',
        goal: 'Refine a batch to gold and route all five requests.',
        data: {
          layers: [
            { id: 'bronze', name: 'Bronze', note: 'raw, as received', color: 'bronze' },
            { id: 'silver', name: 'Silver', note: 'cleaned, deduplicated, joined', color: 'silver' },
            { id: 'gold', name: 'Gold', note: 'business-ready aggregates', color: 'gold' },
          ],
          requests: [
            { q: 'CEO dashboard: daily revenue per region.', a: 'gold', why: 'A trusted, pre-aggregated business metric — gold.' },
            { q: 'Auditor: exactly what did the payment app send on 3 May, byte for byte?', a: 'bronze', why: 'Only bronze keeps the untouched original.' },
            { q: 'Analyst: join clean customers to clean orders to study churn.', a: 'silver', why: 'Silver holds cleaned, conformed, detailed tables — ideal for exploration.' },
            { q: 'A bug was found in the cleaning code. Rebuild everything correctly.', a: 'bronze', why: 'Replay from bronze: raw data lets you re-run fixed transforms.' },
            { q: 'Marketing report: monthly sign-ups per campaign.', a: 'gold', why: 'A stable business aggregate — serve it from gold.' },
          ],
        },
      },
      name: {
        terms: [
          { term: 'Data lake', kid: 'A big cheap pond where you keep every kind of data, raw.', pro: 'Low-cost object storage (e.g. S3, ADLS) holding raw structured, semi-structured and unstructured data; schema-on-read.' },
          { term: 'Lakehouse', kid: 'A pond with a library built on it.', pro: 'Armbrust et al. (2021): warehouse features (ACID transactions, schemas, indexing, SQL performance) implemented directly on open lake formats (Delta Lake, Apache Iceberg, Hudi).' },
          { term: 'Medallion architecture', kid: 'Bronze, silver, gold layers.', pro: 'A layering pattern: bronze (raw ingest), silver (validated, conformed), gold (aggregated, business-level) tables.' },
          { term: 'Schema-on-read', kid: 'Decide what the data means when you use it.', pro: 'Structure is applied at query time (lakes), versus schema-on-write where it is enforced at load (warehouses).' },
          { term: 'Separation of storage and compute', kid: 'The shelves and the workers are rented separately.', pro: 'Cloud warehouses keep data in shared storage and spin up independent compute clusters on demand (Dageville et al. 2016).' },
          { term: 'Data vault', kid: 'A careful filing system that never loses where data came from.', pro: 'Linstedt’s hub–link–satellite model for an auditable, easily extended integration layer.' },
          { term: 'Table format', kid: 'Rules that turn a pile of files into a proper table.', pro: 'Metadata layers (Delta, Iceberg, Hudi) adding transactions, time travel and schema evolution over Parquet files (Armbrust et al. 2020).' },
        ],
        body: [
          'Around 2010, companies kept a **two-tier** setup: raw data in a lake for data science, a copy loaded into a warehouse for BI. Armbrust et al. (2021) list the problems: two copies that drift apart, stale data, double cost, and lock-in to closed formats.',
          'The **lakehouse** answer: keep one copy in open columnar files (Parquet), add a transactional table format on top, and let both SQL engines and ML tools read the same tables. Delta Lake (2020) showed this can be competitive with cloud warehouses.',
          '**Cloud warehouses** — Snowflake, BigQuery (built on Dremel, Melnik et al. 2010), Redshift — separate storage from compute, so ten teams can query the same data on ten clusters and pay per second.',
          'None of this removes the ideas from earlier modules. Gold tables are usually **star schemas**, built by **ELT** from silver. And the newest trend — LLMs that write SQL or help clean data (Fernandez et al. 2023) — still needs a well-modelled warehouse underneath.',
        ],
        takeaway: 'Keep raw data (bronze), clean it (silver), model it for the business (gold) — one copy, open formats, compute on demand.',
      },
      check: [
        { q: 'A transform bug corrupted silver tables last week. How do you recover?', options: ['Impossible', 'Re-run the fixed transforms from bronze', 'Edit gold by hand', 'Ask users to re-enter data'], answer: 1, why: 'Bronze keeps raw data exactly as received, so you can replay corrected pipelines.' },
        { q: 'Which is the core idea of a lakehouse?', options: ['Delete the lake', 'Warehouse features (transactions, schema, fast SQL) on open lake storage', 'Only store images', 'Use spreadsheets'], answer: 1, why: 'One copy of data in open formats with warehouse-grade management on top.' },
        { q: 'Which layer usually holds star-schema tables for dashboards?', options: ['Bronze', 'Silver', 'Gold', 'Staging'], answer: 2, why: 'Gold is business-ready and is typically modelled dimensionally.' },
      ],
      sources: ['armbrust2021', 'armbrust2020', 'dageville2016', 'melnik2010', 'linstedt2015', 'fernandez2023'],
      live: { query: 'lakehouse data lake architecture', label: 'lakes, lakehouses & cloud warehouses' },
      proposal: { field: 'platform', prompt: 'Would you use a classic warehouse, a cloud warehouse or a lakehouse? Name what goes into your bronze, silver and gold layers.' },
    },

    // ───────────────────────── 7
    {
      id: 'preprocess', part: 'u3', minutes: 30,
      title: 'Data mining & preprocessing (KDD)',
      short: 'Most of mining is cleaning. Watch messy data turn into clear groups.',
      bigIdea: 'Data mining finds ==useful patterns hidden in lots of data== — but only after the data is cleaned and put on a fair scale.',
      picture: {
        story: 'You empty a big jar of mixed beans on the table to sort them. Some beans are **missing** (just empty shells), some are **stones** that sneaked in, some beans were **counted twice**, and one bean is painted to look **a hundred times bigger** than it is. If you start sorting straight away, you get nonsense. First you **pick out stones, fill the gaps, and look at every bean at the same size**. Then the groups jump out.',
        points: [
          { h: 'Mining = finding patterns', t: '**Rules** (things bought together), **predictions** (will this customer leave?), **groups** (kinds of customers), **oddities** (fraud).' },
          { h: 'KDD is a journey', t: '**Select → clean → transform → mine → interpret.** The mining step is just one stop.' },
          { h: 'Fair scales', t: 'Income in cedis (thousands) will drown age in years (tens) unless you **normalise** them.' },
        ],
        remember: 'Clean, fill, de-duplicate, rescale — then mine. Most of the work is before the mining.',
      },
      lab: {
        component: 'preprocess',
        title: 'From mess to clusters',
        task: 'Each ball is a customer: **income**, **age** and **visits per month**, drawn on equal scales — exactly how a distance-based algorithm “sees” them. k-means (k = 3) re-runs after every step — its colours show the groups it finds. Apply the preprocessing steps in order.',
        goal: 'Apply all four steps until k-means finds the three real customer groups (≥ 90% match).',
        data: {
          axes: ['Income (GH₵ / month)', 'Age (years)', 'Visits / month'],
          groups: [
            { name: 'Students', n: 26, mean: [900, 21, 14], sd: [250, 2, 3] },
            { name: 'Professionals', n: 26, mean: [5200, 38, 6], sd: [900, 5, 2] },
            { name: 'Retirees', n: 26, mean: [1300, 67, 3], sd: [350, 4, 1] },
          ],
          missing: 7, duplicates: 6, outliers: [[95000, 35, 6], [3000, 240, 4]],
          steps: [
            { id: 'missing', label: 'Fill missing values', note: 'blank age → median age', kid: 'Some customers left their age blank. A blank was read as 0.' },
            { id: 'dups', label: 'Remove duplicates', note: 'same customer loaded twice', kid: 'Duplicates over-weight some customers.' },
            { id: 'noise', label: 'Fix outliers & errors', note: 'GH₵ 95,000 typo, age 240', kid: 'Typos stretch the whole picture.' },
            { id: 'scale', label: 'Normalise (min–max)', note: 'every axis → 0…1', kid: 'Now income no longer shouts over age and visits.' },
          ],
        },
      },
      name: {
        terms: [
          { term: 'Data mining', kid: 'Digging through lots of data for useful patterns.', pro: 'The step of KDD that applies algorithms to extract patterns: associations, classifications, clusters, anomalies (Fayyad et al. 1996; Han et al. 2022).' },
          { term: 'KDD process', kid: 'The whole trip from raw data to knowledge.', pro: 'Knowledge Discovery in Databases: selection → preprocessing → transformation → data mining → interpretation/evaluation (Fayyad et al. 1996).' },
          { term: 'CRISP-DM', kid: 'A six-step recipe for mining projects.', pro: 'Business understanding, data understanding, data preparation, modelling, evaluation, deployment — iterative (Chapman et al. 2000).' },
          { term: 'Missing value imputation', kid: 'Filling a blank with a sensible guess.', pro: 'Replacing missing values with the mean/median/mode, a model prediction, or flagging them; deletion biases results if data are not missing at random.' },
          { term: 'Normalisation', kid: 'Putting every measurement on the same-size ruler.', pro: 'Min–max scaling x′ = (x − min)/(max − min), or z-score x′ = (x − μ)/σ, so distance-based methods weigh attributes fairly.' },
          { term: 'Discretisation', kid: 'Turning numbers into bands, like age groups.', pro: 'Binning continuous attributes into intervals (equal-width, equal-frequency, entropy-based) for rules and trees.' },
          { term: 'Dimensionality reduction', kid: 'Keeping the few directions that matter most.', pro: 'Reducing attributes via feature selection or projection (e.g. PCA, Jolliffe & Cadima 2016) to fight noise and the curse of dimensionality.' },
          { term: 'Noise', kid: 'Random mistakes mixed into the data.', pro: 'Random error or variance in a measured variable; handled by binning, regression smoothing or outlier treatment.' },
        ],
        body: [
          'Surveys of practitioners keep finding that **data preparation takes most of a mining project’s time**. Han, Pei & Tong (2022) group preprocessing into four tasks: **cleaning** (missing values, noise, inconsistencies), **integration** (merging sources — your ETL), **reduction** (fewer rows or columns) and **transformation** (normalisation, discretisation, new features).',
          'Distance-based methods — k-means, k-NN, DBSCAN — are hit hardest by scale. On raw data, a GH₵ 100 difference in income outweighs a 50-year difference in age. In the lab, the groups only appear after normalising.',
          'Be careful with imputation: filling every blank age with the median shrinks the spread and can hide real differences. Record which values were imputed, so later analysis can check whether it mattered.',
          'Data mining is not just “running an algorithm”. CRISP-DM starts with **business understanding** — what decision will this pattern change? — and ends with **deployment** and monitoring.',
        ],
        takeaway: 'Mining is one step in KDD. Clean, integrate, reduce and transform first — especially normalise before any distance-based method.',
      },
      check: [
        { q: 'Before running k-means on income (GH₵) and age (years), you should usually…', options: ['Do nothing', 'Normalise both attributes to comparable scales', 'Delete age', 'Sort by income'], answer: 1, why: 'Otherwise income’s large numbers dominate every distance.' },
        { q: 'Which order matches the KDD process?', options: ['Mine → clean → select', 'Select → preprocess → transform → mine → interpret', 'Interpret → mine → load', 'Transform → select → mine'], answer: 1, why: 'Fayyad et al. (1996): selection, preprocessing, transformation, data mining, interpretation/evaluation.' },
        { q: 'Min–max normalising the value 60 when min = 20 and max = 120 gives…', options: ['0.4', '0.5', '0.6', '60'], answer: 0, why: '(60 − 20) / (120 − 20) = 40 / 100 = 0.4.' },
      ],
      sources: ['fayyad1996', 'chapman2000', 'han2022', 'tan2019', 'wickham2014', 'jolliffe2016', 'batini2009'],
      live: { query: 'data preprocessing data mining missing values', label: 'data preprocessing' },
      proposal: { field: 'prep', prompt: 'State one mining goal for your organisation (a decision it will change). Which preprocessing steps will your data need?' },
    },

    // ───────────────────────── 8
    {
      id: 'association', part: 'u3', minutes: 30,
      title: 'Frequent patterns & association rules',
      short: 'Bread → Milo? Support, confidence, lift and the Apriori trick.',
      bigIdea: 'Find things that ==happen together more often than luck would explain== — and skip checking combinations that can’t possibly be common.',
      picture: {
        story: 'A supermarket in Tema notices that people who buy **bread** often also buy **Milo**. Should they put them next to each other? First ask: **how often** do bread and Milo appear together at all (support)? **When** someone buys bread, how often do they also buy Milo (confidence)? And is that more than you’d expect anyway, since *everybody* buys Milo (lift)? There’s a shortcut too: if **sardines** are rarely bought, then sardines-plus-anything is even rarer — so don’t bother counting those.',
        points: [
          { h: 'Support', t: 'What share of all baskets contain the items. **Common enough to care about?**' },
          { h: 'Confidence & lift', t: 'Confidence: of baskets with A, how many have B. Lift: is that **more than chance**? Lift > 1 means yes.' },
          { h: 'Apriori shortcut', t: 'If a set is rare, **every bigger set containing it is rarer**. Prune early.' },
        ],
        remember: 'Support = common? Confidence = reliable? Lift = more than chance? And rare sets have no common supersets.',
      },
      lab: {
        component: 'apriori',
        title: 'The itemset tower',
        task: 'Twenty market baskets. Each sphere is an itemset: singles at the bottom, pairs in the middle, triples on top. Set **minimum support**, then **run Apriori level by level** and watch it prune. Then pick a rule.',
        goal: 'Find a rule with confidence ≥ 70% and lift ≥ 1.4.',
        data: {
          items: ['Bread', 'Milo', 'Sugar', 'Milk', 'Rice', 'Tomato paste', 'Sardines'],
          baskets: [
            ['Bread', 'Milo', 'Sugar', 'Milk'], ['Bread', 'Milo', 'Milk'], ['Rice', 'Tomato paste', 'Sardines'], ['Bread', 'Milo', 'Sugar'],
            ['Rice', 'Tomato paste'], ['Bread', 'Milk'], ['Milo', 'Sugar', 'Milk'], ['Rice', 'Tomato paste', 'Sugar'],
            ['Bread', 'Milo', 'Sugar', 'Milk'], ['Rice', 'Sardines'], ['Bread', 'Sugar'], ['Bread', 'Milo', 'Milk'],
            ['Rice', 'Tomato paste', 'Milk'], ['Milo', 'Milk'], ['Bread', 'Milo', 'Sugar'], ['Rice', 'Tomato paste', 'Sardines'],
            ['Bread', 'Rice'], ['Bread', 'Milo', 'Milk', 'Sugar'], ['Tomato paste', 'Rice', 'Bread'], ['Milk', 'Sugar'],
          ],
          minConf: 0.7, minLift: 1.4,
        },
      },
      name: {
        terms: [
          { term: 'Itemset', kid: 'A group of items, like {bread, Milo}.', pro: 'A set of items; a k-itemset has k items. A transaction database is a list of itemsets (baskets).' },
          { term: 'Support', kid: 'How often the items appear together in all baskets.', pro: 'supp(X) = |{T : X ⊆ T}| / N. A frequent itemset has support ≥ min_sup.' },
          { term: 'Confidence', kid: 'When A is bought, how often B is too.', pro: 'conf(A → B) = supp(A ∪ B) / supp(A): an estimate of P(B | A).' },
          { term: 'Lift', kid: 'Is it more than luck? Above 1 means yes.', pro: 'lift(A → B) = conf(A → B) / supp(B) = P(A,B) / (P(A)P(B)). 1 = independent, > 1 positive correlation, < 1 negative (Brin et al. 1997).' },
          { term: 'Apriori property', kid: 'If a small group is rare, any bigger group with it is rarer.', pro: 'Downward closure / anti-monotonicity: all subsets of a frequent itemset are frequent, so candidates with any infrequent subset are pruned (Agrawal & Srikant 1994).' },
          { term: 'FP-growth', kid: 'Squash all baskets into one tree and read patterns from it.', pro: 'Builds a compressed FP-tree and mines it recursively without candidate generation (Han, Pei & Yin 2000).' },
          { term: 'Association rule', kid: 'An “if this, then that” pattern.', pro: 'An implication A → B (A ∩ B = ∅) that meets min_sup and min_conf; mined in two steps: find frequent itemsets, then generate rules.' },
        ],
        body: [
          'Agrawal, Imieliński & Swami (1993) started this field with supermarket data. With just 100 products there are 2¹⁰⁰ possible itemsets — far too many to count. **Apriori** (1994) counts level by level and only builds size-k candidates whose every (k−1)-subset was frequent.',
          '**Confidence can mislead.** If 90% of all baskets contain milk, the rule “bread → milk” has high confidence even if bread buyers are *less* likely than average to buy milk. Always check **lift** (or similar interest measures) before believing a rule.',
          '**FP-growth** avoids generating candidates at all. It usually beats Apriori on dense data, and it is what most libraries use today (for example Spark MLlib’s FPGrowth).',
          'Uses go beyond shelves: web pages visited together, drug combinations with side-effects, symptoms that co-occur, software modules changed together. But a rule shows co-occurrence, **not cause**.',
        ],
        takeaway: 'Find frequent itemsets with Apriori-style pruning, generate rules, then keep those with enough confidence **and** lift above 1.',
      },
      check: [
        { q: 'In the lab’s 20 baskets, Bread appears in 11 and {Bread, Milo} in 7. What is the confidence of Bread → Milo?', options: ['0.35', '0.64', '0.78', '0.55'], answer: 1, why: 'conf = supp(Bread, Milo) / supp(Bread) = 7/11 ≈ 0.64. (The reverse rule, Milo → Bread, is 7/9 ≈ 0.78.)' },
        { q: '{Sardines} has support below the minimum. What does Apriori conclude about {Rice, Sardines}?', options: ['It must be frequent', 'It cannot be frequent, so it is pruned without counting', 'It must be counted anyway', 'Nothing'], answer: 1, why: 'Anti-monotonicity: a superset of an infrequent set is infrequent.' },
        { q: 'A rule has confidence 0.9 but lift 0.95. This means…', options: ['A strong, useful rule', 'B is common anyway; A slightly lowers the chance of B', 'An error in the data', 'Lift must be wrong'], answer: 1, why: 'Lift below 1 means A and B occur together slightly less than if independent.' },
      ],
      sources: ['agrawal1993', 'agrawal1994', 'brin1997', 'han2000', 'tan2019', 'han2022'],
      live: { query: 'frequent pattern mining association rules', label: 'frequent patterns & association rules' },
      proposal: { field: 'rules', prompt: 'What are the “baskets” and “items” in your organisation? Write one rule you expect to find and how you would act on it.' },
    },

    // ───────────────────────── 9
    {
      id: 'trees', part: 'u4', minutes: 30,
      title: 'Classification with decision trees',
      short: 'Twenty questions for data — and why a tree can learn too much.',
      bigIdea: 'A decision tree learns ==a list of yes/no questions== that sort examples into the right group. Ask too many and it memorises instead of learning.',
      picture: {
        story: 'A savings group in Tamale decides who can get a small loan. Over the years they noticed: people who **earn more than GH₵ 3,000** a month usually repay. Of those who earn less, people who have been **members for more than 2 years** usually repay too. That is a **tree of questions**. Now imagine adding a question for every single past borrower — *“Is your name Abu and did you borrow on a Tuesday?”* That fits the past perfectly, but it is useless for new people.',
        points: [
          { h: 'Questions split groups', t: 'Each question cuts the data into purer groups — more repayers on one side, more defaulters on the other.' },
          { h: 'Pick the best question', t: 'Try every cut and choose the one that makes the groups **least mixed** (information gain, Gini).' },
          { h: 'Stop in time', t: 'Too deep a tree **overfits**: perfect on old data, worse on new. Test on data the tree has never seen.' },
        ],
        remember: 'Split to make groups purer, test on unseen data, and stop before the tree memorises noise.',
      },
      lab: {
        component: 'decisionTree',
        title: 'Grow a loan tree',
        task: 'Each ball is a past borrower: **income** across, **years as member** deep. Green repaid, red defaulted. Hollow balls are **test** data the tree never sees. Make splits by hand, or grow automatically and watch train vs test accuracy.',
        goal: 'Reach at least 85% test accuracy, and see overfitting happen.',
        data: {
          features: [{ name: 'Monthly income', unit: 'GH₵ k', max: 10 }, { name: 'Years as member', unit: 'yrs', max: 10 }],
          classes: [{ name: 'Repaid', color: 'good' }, { name: 'Defaulted', color: 'bad' }],
          nTrain: 120, nTest: 80, noise: 0.1, seed: 7, target: 0.85,
        },
      },
      name: {
        terms: [
          { term: 'Classification', kid: 'Putting new things into the right group, using examples.', pro: 'Supervised learning of a model that maps attribute vectors to a discrete class label from labelled training data.' },
          { term: 'Decision tree', kid: 'A flowchart of yes/no questions.', pro: 'A tree whose internal nodes test attributes, branches are outcomes, and leaves hold class labels; induced top-down, greedily (ID3, C4.5, CART).' },
          { term: 'Entropy', kid: 'How mixed up a group is.', pro: 'H(D) = −Σ pᵢ log₂ pᵢ. 0 for a pure node, 1 bit for a 50/50 two-class node.' },
          { term: 'Information gain', kid: 'How much a question un-mixes the groups.', pro: 'Gain(A) = H(D) − Σ (|Dⱼ|/|D|) H(Dⱼ). ID3 splits on the attribute with the highest gain (Quinlan 1986).' },
          { term: 'Gini index', kid: 'Another way to measure mixed-up-ness.', pro: 'Gini(D) = 1 − Σ pᵢ². CART chooses binary splits that most reduce weighted Gini (Breiman et al. 1984).' },
          { term: 'Overfitting', kid: 'Learning the old examples by heart, including their mistakes.', pro: 'A model fits training noise; training accuracy rises while accuracy on unseen data falls.' },
          { term: 'Pruning', kid: 'Cutting off branches that don’t help.', pro: 'Pre-pruning (max depth, min samples per leaf) or post-pruning (e.g. cost-complexity) to improve generalisation.' },
          { term: 'Train / test split', kid: 'Keep some examples hidden for the final exam.', pro: 'Hold-out evaluation: fit on the training set, report accuracy on a separate test set never used for fitting or tuning.' },
        ],
        body: [
          'Tree induction is **greedy**: at each node it picks the best split right now and never looks back. That makes it fast and the result easy to read — you can print the tree and show it to a loan officer.',
          'With **numeric** attributes, the algorithm sorts the values and tries cut points between neighbours. The lab does exactly this with Gini.',
          '**Overfitting** is the central danger. A tree grown until every leaf is pure gets 100% training accuracy by carving out tiny regions around noisy points. In the lab, watch test accuracy peak at a small depth and then drop.',
          'Single trees are unstable: change a few rows and the tree changes. **Random forests** (Breiman 2001) average hundreds of randomised trees, and **gradient boosting** such as XGBoost (Chen & Guestrin 2016) adds trees that fix earlier errors. These ensembles still lead on most tabular data.',
        ],
        takeaway: 'Trees split greedily to reduce impurity. Judge them on unseen test data, and limit depth or prune so they generalise.',
      },
      check: [
        { q: 'A node has 5 repaid and 5 defaulted borrowers. Its entropy is…', options: ['0', '0.5', '1 bit', '2 bits'], answer: 2, why: 'A 50/50 two-class split has maximum entropy: −(0.5·log₂0.5 + 0.5·log₂0.5) = 1.' },
        { q: 'Training accuracy is 100% but test accuracy is 68%. The most likely problem is…', options: ['Underfitting', 'Overfitting', 'Too little training accuracy', 'A perfect model'], answer: 1, why: 'A big train–test gap means the model memorised training noise.' },
        { q: 'Which split does a decision tree prefer?', options: ['The one producing the purest child groups', 'The one with the most branches', 'Alphabetically first attribute', 'A random one'], answer: 0, why: 'It maximises impurity reduction (information gain or Gini decrease).' },
      ],
      sources: ['quinlan1986', 'breiman1984', 'breiman2001', 'chen2016', 'domingos2012', 'han2022', 'tan2019'],
      live: { query: 'decision tree classification interpretable', label: 'decision trees & interpretable classification' },
      proposal: { field: 'classify', prompt: 'What will you predict (the class label)? Which attributes might predict it, and why is a tree (or forest) a good first model?' },
    },

    // ───────────────────────── 10
    {
      id: 'evaluation', part: 'u4', minutes: 30,
      title: 'Evaluating classifiers (and other classifiers)',
      short: 'Why 95% accuracy can be useless — precision, recall and ROC.',
      bigIdea: 'When the thing you’re hunting is ==rare==, “accuracy” lies. Count what you ==caught== and what you ==falsely accused==.',
      picture: {
        story: 'A mobile money company has 1,000 transfers; 50 are fraud. A lazy detector says **“nothing is fraud”**. It’s right 950 times out of 1,000 — **95% accurate** — and it catches **zero** fraudsters. A good detector must catch most of the fraud (**recall**) without accusing lots of honest people (**precision**). Moving the “how suspicious before we block it?” bar trades one for the other.',
        points: [
          { h: 'Four boxes', t: 'Caught fraud (**TP**), honest and let through (**TN**), honest but blocked (**FP**), fraud that slipped past (**FN**).' },
          { h: 'Precision vs recall', t: 'Precision: of those we blocked, how many were fraud? Recall: of all fraud, how much did we catch?' },
          { h: 'Move the bar', t: 'A lower threshold catches more fraud but blocks more honest people. The **ROC curve** shows every trade-off at once.' },
        ],
        remember: 'Read the confusion matrix, not just accuracy. Choose the threshold by what a mistake costs.',
      },
      lab: {
        component: 'confusion',
        title: 'The fraud threshold',
        task: 'Each tower is a stack of transfers by **fraud score** — honest (blue) and fraud (orange). Drag the **threshold**: everything to its right is blocked. Watch the confusion matrix and the metrics change.',
        goal: 'Spot the accuracy trap, then reach recall ≥ 80% with precision ≥ 50%.',
        data: {
          nLegit: 950, nFraud: 50, bins: 24,
          legit: { mean: 0.3, sd: 0.13 }, fraud: { mean: 0.72, sd: 0.12 },
          targetRecall: 0.8, targetPrecision: 0.5,
        },
      },
      name: {
        terms: [
          { term: 'Confusion matrix', kid: 'A 2 × 2 table of right and wrong guesses.', pro: 'Counts of TP, FP, TN, FN for a binary classifier at a given threshold; all common metrics derive from it.' },
          { term: 'Precision', kid: 'Of those we flagged, how many were really guilty?', pro: 'TP / (TP + FP): the positive predictive value.' },
          { term: 'Recall', kid: 'Of all the guilty ones, how many did we catch?', pro: 'TP / (TP + FN): sensitivity, true positive rate.' },
          { term: 'F1 score', kid: 'One number that is only high if precision and recall both are.', pro: 'Harmonic mean 2PR / (P + R).' },
          { term: 'ROC curve & AUC', kid: 'A picture of every possible threshold.', pro: 'Plots TPR vs FPR across thresholds; AUC = probability a random positive scores above a random negative (Fawcett 2006). With rare positives, also use precision–recall curves (Saito & Rehmsmeier 2015).' },
          { term: 'Cross-validation', kid: 'Taking turns being the test group.', pro: 'k-fold CV: split into k folds, train on k−1, test on the remaining one, rotate and average; stratified 10-fold is a common default (Kohavi 1995).' },
          { term: 'k-nearest neighbours', kid: 'Ask your k closest neighbours and copy the majority.', pro: 'A lazy learner classifying by majority vote of the k closest training examples (Cover & Hart 1967); needs normalised attributes.' },
          { term: 'Naive Bayes', kid: 'Multiply simple clues together, pretending they are independent.', pro: 'Applies Bayes’ theorem assuming attributes are conditionally independent given the class; fast and strong for text.' },
          { term: 'Class imbalance', kid: 'When one group is much rarer than the other.', pro: 'Skewed class priors; handle with suitable metrics, resampling (e.g. SMOTE), class weights or threshold moving.' },
        ],
        body: [
          'Accuracy = (TP + TN) / all. With 5% fraud, “always legit” scores 95%. That is why fraud, disease and fault detection report **precision, recall, F1** and **PR curves** instead.',
          'Most classifiers output a **score** (a probability, a vote share, a distance). Turning it into a decision needs a **threshold**, and the right threshold depends on **cost**: blocking an honest customer’s school-fees transfer costs something different from missing a fraudster.',
          'Never tune the threshold or the model on the test set. Use **cross-validation** or a separate validation set, and keep the test set for one final, honest score.',
          'Many classifiers exist — **k-NN**, **naive Bayes**, logistic regression, SVMs, neural networks, ensembles. Hand (2006) warns that on real problems, simple models often do nearly as well as complex ones, so evaluation matters more than which algorithm you pick.',
        ],
        takeaway: 'Choose metrics that match the cost of mistakes; on imbalanced data use precision, recall and PR/ROC curves, and keep the test set untouched.',
      },
      check: [
        { q: 'A model flags 40 transfers; 30 are fraud. There were 50 frauds in total. Precision and recall are…', options: ['P = 0.75, R = 0.60', 'P = 0.60, R = 0.75', 'P = 0.30, R = 0.40', 'P = 0.80, R = 0.75'], answer: 0, why: 'Precision = 30/40 = 0.75. Recall = 30/50 = 0.60.' },
        { q: 'Lowering the fraud threshold usually…', options: ['Raises recall, lowers precision', 'Raises precision, lowers recall', 'Changes nothing', 'Raises both'], answer: 0, why: 'More transfers are flagged: you catch more fraud but accuse more honest users.' },
        { q: 'Why not tune your model on the test set?', options: ['It is slower', 'The final score would be optimistically biased', 'Test sets are too small', 'It is illegal'], answer: 1, why: 'Choices fitted to the test set leak it into training; the reported score is no longer honest.' },
      ],
      sources: ['fawcett2006', 'saito2015', 'kohavi1995', 'cover1967', 'hand2006', 'lundberg2017', 'han2022'],
      live: { query: 'imbalanced classification evaluation precision recall', label: 'classifier evaluation & imbalance' },
      proposal: { field: 'evaluate', prompt: 'Which mistake costs more in your problem — a false positive or a false negative? Which metric and validation scheme will you use?' },
    },

    // ───────────────────────── 11
    {
      id: 'clustering', part: 'u4', minutes: 30,
      title: 'Cluster analysis: k-means & DBSCAN',
      short: 'Grouping without labels — and why shape matters.',
      bigIdea: 'Clustering puts ==similar things together== without being told the groups. Different methods see different shapes.',
      picture: {
        story: 'Tip a bag of marbles onto a big table at a Kumasi school fair. Nobody tells you the colours — you just see **heaps**. One way to group them: drop **k flags**, give each marble to its nearest flag, move each flag to the middle of its marbles, and repeat (**k-means**). Another way: start at any marble in a **crowded spot** and keep collecting neighbours while the crowd continues; lonely marbles are left as **noise** (**DBSCAN**). Round heaps suit the first way. Rings and snakes need the second.',
        points: [
          { h: 'No labels', t: 'Unlike classification, nobody tells the computer the right answer. It finds structure on its own.' },
          { h: 'k-means', t: 'Choose k, assign to the nearest centre, move the centres, repeat. Fast, but likes **round, similar-sized** groups.' },
          { h: 'DBSCAN', t: 'Grows clusters through **dense** neighbourhoods. Finds **any shape** and marks noise. No k needed.' },
        ],
        remember: 'k-means for round blobs when you know k; density methods for odd shapes and noise.',
      },
      lab: {
        component: 'clustering',
        title: 'Blobs and rings',
        task: 'Pick a dataset and an algorithm. Step **k-means** and watch the centres move, or tune **DBSCAN’s radius**. The true groups are hidden — the score tells you how well you match them.',
        goal: 'Get k-means right on the blobs, then separate the two rings with DBSCAN.',
        data: { blobs: { k: 3, n: 50 }, rings: { n: 200 }, target: 0.9 },
      },
      name: {
        terms: [
          { term: 'Cluster analysis', kid: 'Grouping things that are alike, without being told the groups.', pro: 'Unsupervised partitioning of objects so intra-cluster similarity is high and inter-cluster similarity is low.' },
          { term: 'k-means', kid: 'k flags that keep moving to the middle of their marbles.', pro: 'Lloyd’s algorithm: assign each point to its nearest centroid, recompute centroids, repeat until stable; minimises within-cluster sum of squares (MacQueen 1967; Lloyd 1982).' },
          { term: 'Centroid', kid: 'The middle point of a group.', pro: 'The mean vector of a cluster’s points.' },
          { term: 'k-means++', kid: 'Placing the starting flags far apart.', pro: 'Seeding that picks initial centres with probability ∝ squared distance, improving speed and quality (Arthur & Vassilvitskii 2007).' },
          { term: 'DBSCAN', kid: 'Grow groups through crowded spots; lonely points are noise.', pro: 'Density-based clustering with radius ε and minPts: core points have ≥ minPts neighbours within ε; clusters are density-connected core points plus border points (Ester et al. 1996).' },
          { term: 'Hierarchical clustering', kid: 'Merge the closest pair again and again, making a family tree.', pro: 'Agglomerative (bottom-up) or divisive (top-down) clustering producing a dendrogram; linkage = single, complete, average or Ward.' },
          { term: 'Silhouette', kid: 'How snugly each point fits its own group.', pro: 's = (b − a) / max(a, b), with a = mean intra-cluster distance and b = mean distance to the nearest other cluster; ranges −1…1 (Rousseeuw 1987).' },
        ],
        body: [
          'k-means always converges, but maybe to a poor local optimum, so run it several times or use k-means++. Choose k with the **elbow** of within-cluster error, the **silhouette**, or business sense (“we can run 4 campaigns”).',
          'k-means draws straight borders halfway between centres, so it **cannot** separate rings, moons or long snakes. DBSCAN can, because it follows density. But one ε must suit every cluster, so DBSCAN struggles when clusters differ greatly in density (OPTICS and HDBSCAN address this).',
          '**Hierarchical** clustering needs no k up front: cut the dendrogram at the level you want. It is slower — O(n²) memory — so it suits smaller datasets.',
          'In business, clustering is mostly used for **customer segmentation**: group customers by recency, frequency and monetary value (RFM), then design a different offer for each segment. Always describe each cluster in plain words; a cluster nobody can explain is not useful.',
        ],
        takeaway: 'Pick the method that matches the shape: k-means for compact blobs, DBSCAN for arbitrary shapes and noise, hierarchical for a tree of groupings.',
      },
      check: [
        { q: 'Your data forms two interlocking crescent moons. Which method will likely separate them?', options: ['k-means with k = 2', 'DBSCAN with a suitable ε', 'Neither', 'Sorting by x'], answer: 1, why: 'Density-based clustering follows arbitrary shapes; k-means splits with a straight line.' },
        { q: 'One k-means iteration consists of…', options: ['Merging the two closest clusters', 'Assigning points to the nearest centroid, then recomputing centroids', 'Counting neighbours within ε', 'Splitting on Gini'], answer: 1, why: 'Assign, update, repeat — Lloyd’s algorithm.' },
        { q: 'A silhouette score near −1 for a point means…', options: ['It fits its cluster perfectly', 'It is probably in the wrong cluster', 'It is a centroid', 'Nothing'], answer: 1, why: 'Negative silhouette: it is on average closer to another cluster than to its own.' },
      ],
      sources: ['macqueen1967', 'lloyd1982', 'arthur2007', 'ester1996', 'rousseeuw1987', 'han2022', 'tan2019'],
      live: { query: 'clustering algorithm customer segmentation', label: 'clustering & segmentation' },
      proposal: { field: 'clusters', prompt: 'Which entities would you cluster (customers, branches, products)? Which attributes, which method, and how would you name and use each cluster?' },
    },

    // ───────────────────────── 12
    {
      id: 'outliers', part: 'u5', minutes: 25,
      title: 'Outliers & anomaly detection',
      short: 'Odd ones out are easy to isolate. That is the whole trick.',
      bigIdea: 'An outlier is a point that ==doesn’t fit the crowd== — and odd points are ==easy to cut off== from everyone else.',
      picture: {
        story: 'Play a game: someone picks one person in a crowded lorry station, and you find them by drawing random lines on the ground — *“left or right of this line?”* If they picked someone **in the middle of the crowd**, you need lots of lines. If they picked the one person **standing alone by the gate**, two or three lines are enough. Points that are **quick to isolate are odd**. That is the Isolation Forest idea.',
        points: [
          { h: 'Many kinds of odd', t: 'A **huge** amount (point anomaly). A normal amount at **3 a.m.** from a new town (contextual). Many small transfers in a row (collective).' },
          { h: 'Simple rules miss things', t: 'A z-score on amount alone catches big transfers but misses **normal amounts at odd times and places**.' },
          { h: 'Isolate, don’t profile', t: 'Isolation Forest scores each point by how **few random cuts** isolate it.' },
        ],
        remember: 'Odd = quick to isolate. Look at all the attributes together, not one at a time.',
      },
      lab: {
        component: 'outliers',
        title: 'Isolate the odd transfer',
        task: 'Each ball is a mobile money transfer: **amount**, **hour of day**, **distance from home**. Click a ball to isolate it with random cuts and count them. Then compare **z-score** with **Isolation Forest** and set how many to flag.',
        goal: 'Isolate a normal and an odd point, then catch ≥ 80% of the planted frauds while flagging ≤ 6% of transfers.',
        data: { n: 240, planted: 12, seed: 11, trees: 100, sample: 128 },
      },
      name: {
        terms: [
          { term: 'Outlier', kid: 'The odd one out.', pro: 'An observation that deviates so much from others that it seems generated by a different mechanism (Hawkins); may be an error or the most interesting point.' },
          { term: 'Point / contextual / collective anomaly', kid: 'Odd alone, odd in its setting, or odd as a group.', pro: 'Chandola et al. (2009): an individual anomalous instance; anomalous only given context (time, place); a set of related instances anomalous together.' },
          { term: 'z-score', kid: 'How many “typical steps” from average.', pro: 'z = (x − μ)/σ; |z| > 3 is a common univariate outlier rule. Sensitive to the outliers themselves and blind to multi-attribute oddness.' },
          { term: 'Isolation Forest', kid: 'Odd points need fewer random cuts to be alone.', pro: 'An ensemble of random isolation trees; anomaly score from the average path length to isolate a point, normalised by c(n) (Liu, Ting & Zhou 2008).' },
          { term: 'Local Outlier Factor', kid: 'Lonely compared with its own neighbours.', pro: 'LOF compares a point’s local reachability density with its neighbours’; LOF ≫ 1 marks local outliers (Breunig et al. 2000).' },
          { term: 'Novelty vs outlier detection', kid: 'Spotting new kinds of odd vs odd in old data.', pro: 'Outlier detection finds anomalies within the training data; novelty detection trains on clean normal data and flags new deviations.' },
        ],
        body: [
          'Outliers are a problem in preprocessing (a typo of GH₵ 95,000) and the goal in **fraud, intrusion and fault detection**. Never delete them automatically. Check first whether they are errors or real events.',
          'Methods come in families (Chandola et al. 2009): **statistical** (z-score, Grubbs, boxplots), **distance-based** (far from k nearest neighbours), **density-based** (LOF), **clustering-based** (points in no cluster — DBSCAN noise) and **isolation-based** (Isolation Forest).',
          'Isolation Forest is fast and needs no distance computations: build ~100 trees on random sub-samples of 256 points, cutting on random attributes at random values. Anomalies sit near the root.',
          'Labels are rare in anomaly detection, so the output is usually a **ranked list** for humans to review. Precision at the top of the list (precision@k) is what an investigator cares about.',
        ],
        takeaway: 'Look at attributes together, prefer isolation or density methods for multi-dimensional data, and send ranked anomalies to people, not straight to the bin.',
      },
      check: [
        { q: 'A GH₵ 80 transfer (a normal amount) at 3 a.m. from 400 km away is best described as…', options: ['A point anomaly', 'A contextual anomaly', 'Not an anomaly', 'A collective anomaly'], answer: 1, why: 'The amount is normal; the context (time, place) makes it odd.' },
        { q: 'In an Isolation Forest, an anomaly typically has…', options: ['A long average path length', 'A short average path length', 'No path', 'The same path as normal points'], answer: 1, why: 'Odd points are separated by few random cuts, so they sit close to the root.' },
        { q: 'Why can a z-score on amount alone miss fraud?', options: ['It is too slow', 'It looks at one attribute and ignores time, place and their combination', 'It only works on text', 'It has no threshold'], answer: 1, why: 'Univariate rules cannot see unusual combinations of individually normal values.' },
      ],
      sources: ['chandola2009', 'liu2008', 'breunig2000', 'han2022', 'tan2019'],
      live: { query: 'anomaly detection fraud transactions', label: 'anomaly & fraud detection' },
      proposal: { field: 'outliers', prompt: 'What would an anomaly look like in your organisation’s data? Which attributes reveal it, and who reviews the flagged cases?' },
    },

    // ───────────────────────── 13
    {
      id: 'privacy', part: 'u5', minutes: 30,
      title: 'Privacy, ethics & the law',
      short: 'Hide each person in a crowd — and know what the law asks.',
      bigIdea: 'Removing names is ==not enough==. Age, town and gender together can point to one person. Hide everyone in a crowd.',
      picture: {
        story: 'A hospital shares records “without names” for research. But you know your neighbour **Ama is 34, lives in Cape Coast, and is female**. In the shared table there is exactly **one** such row — and now you know her diagnosis. The fix: make rows less exact, like *age 30–39* and *Central Region*, until every row looks like **at least k people**. But if all k people in that crowd share the **same** diagnosis, you still learn it. So the crowd also needs **variety**.',
        points: [
          { h: 'Quasi-identifiers', t: 'Age, town, gender — harmless alone, identifying together. Sweeney showed ZIP + birth date + sex identifies most Americans.' },
          { h: 'k-anonymity & ℓ-diversity', t: 'Every combination is shared by **≥ k** people, and each group has **≥ ℓ** different sensitive values.' },
          { h: 'The law', t: 'Ghana’s **Data Protection Act 2012 (Act 843)** and the EU **GDPR**: collect for a stated purpose, keep only what you need, protect it.' },
        ],
        remember: 'Generalise until everyone hides in a crowd of k, keep the crowd diverse — and only collect what you need.',
      },
      lab: {
        component: 'anonymity',
        title: 'Hide in the crowd',
        task: 'Each card is a patient record. Cards with identical quasi-identifiers stack together. **Generalise** age, place and gender until the attacker can’t single anyone out — without throwing away all the detail.',
        goal: 'Reach k ≥ 3 and ℓ ≥ 2 while losing at most 60% of the detail.',
        data: {
          attacker: { age: 34, town: 'Cape Coast', gender: 'F', name: 'Ama' },
          records: [
            { age: 34, town: 'Cape Coast', gender: 'F', dx: 'Malaria' },
            { age: 37, town: 'Elmina', gender: 'F', dx: 'Diabetes' },
            { age: 31, town: 'Cape Coast', gender: 'M', dx: 'Malaria' },
            { age: 39, town: 'Winneba', gender: 'M', dx: 'Hypertension' },
            { age: 23, town: 'Kumasi', gender: 'F', dx: 'Asthma' },
            { age: 27, town: 'Obuasi', gender: 'F', dx: 'Malaria' },
            { age: 22, town: 'Kumasi', gender: 'M', dx: 'Typhoid' },
            { age: 28, town: 'Ejisu', gender: 'M', dx: 'Malaria' },
            { age: 45, town: 'Accra', gender: 'F', dx: 'Hypertension' },
            { age: 48, town: 'Tema', gender: 'M', dx: 'Diabetes' },
            { age: 41, town: 'Accra', gender: 'M', dx: 'Asthma' },
            { age: 44, town: 'Madina', gender: 'F', dx: 'Hypertension' },
          ],
          regions: { 'Cape Coast': 'Central', Elmina: 'Central', Winneba: 'Central', Kumasi: 'Ashanti', Obuasi: 'Ashanti', Ejisu: 'Ashanti', Accra: 'Greater Accra', Tema: 'Greater Accra', Madina: 'Greater Accra' },
          targetK: 3, targetL: 2, maxLoss: 0.6,
          lossWeights: { age: 0.4, place: 0.4, gender: 0.2 },
        },
      },
      name: {
        terms: [
          { term: 'Quasi-identifier', kid: 'Facts that are harmless alone but point to you together.', pro: 'Attributes (age, ZIP/town, gender, dates) that can be linked with external data to re-identify individuals (Sweeney 2002).' },
          { term: 'k-anonymity', kid: 'Everyone looks like at least k people.', pro: 'Each combination of quasi-identifier values appears in ≥ k records, via generalisation and suppression.' },
          { term: 'ℓ-diversity', kid: 'Each crowd has at least ℓ different secrets.', pro: 'Each equivalence class has ≥ ℓ well-represented sensitive values, defeating homogeneity attacks (Machanavajjhala et al. 2007).' },
          { term: 'Differential privacy', kid: 'Adding just enough noise that no one person changes the answer much.', pro: 'A mechanism is ε-DP if adding or removing one person changes output probabilities by at most a factor e^ε (Dwork et al. 2006). Used by the US Census 2020.' },
          { term: 'Re-identification', kid: 'Working out who an “anonymous” row is.', pro: 'Linking de-identified data to auxiliary information; e.g. Netflix ratings matched to IMDb profiles (Narayanan & Shmatikov 2008).' },
          { term: 'Data minimisation', kid: 'Only collect what you really need.', pro: 'A principle of GDPR Art. 5 and Ghana’s Act 843: personal data must be adequate, relevant and limited to the stated purpose.' },
          { term: 'Algorithmic fairness', kid: 'Making sure a model treats groups fairly.', pro: 'Criteria such as demographic parity and equalised odds; bias can enter via data, labels or deployment (Mehrabi et al. 2021).' },
        ],
        body: [
          'Sweeney (2002) re-identified the Governor of Massachusetts’ medical records from “anonymous” hospital data using only ZIP code, birth date and sex from a public voter list. **Removing names is not anonymisation.**',
          'k-anonymity protects against identity disclosure but not against **homogeneity** (everyone in the group has the same diagnosis) or **background knowledge**. ℓ-diversity and t-closeness tighten this. **Differential privacy** gives a mathematical guarantee by adding calibrated noise to query answers instead of releasing rows.',
          '**Law.** Ghana’s Data Protection Act 2012 (Act 843) requires data controllers to register with the Data Protection Commission, process data lawfully for a specific purpose, keep it accurate and secure, and respect data subjects’ rights of access and correction. GDPR adds rights about purely automated decisions — relevant whenever a mined model approves loans or flags fraud.',
          '**Fairness.** A credit model trained on past decisions can copy past discrimination. Check error rates per group (e.g. gender, region), explain decisions (e.g. with SHAP values, Lundberg & Lee 2017), and keep humans in the loop for high-stakes outcomes.',
        ],
        takeaway: 'Treat quasi-identifiers as identifying: generalise to k-anonymity with ℓ-diversity (or use differential privacy), minimise data, follow Act 843/GDPR, and test models for fairness.',
      },
      check: [
        { q: 'A released table has names removed but keeps exact birth date, town and gender. The main risk is…', options: ['None — names are gone', 'Re-identification by linking quasi-identifiers', 'The data is too small', 'Compression errors'], answer: 1, why: 'Quasi-identifiers can be linked with other data (voter lists, social media) to find the person.' },
        { q: 'A group satisfies 4-anonymity, but all four records have “HIV positive”. Which property fails?', options: ['k-anonymity', 'ℓ-diversity', 'Normalisation', 'Support'], answer: 1, why: 'Homogeneity: the group has one sensitive value, so membership reveals it.' },
        { q: 'Under Ghana’s Act 843 and GDPR, “data minimisation” means…', options: ['Compressing files', 'Collecting only the personal data needed for the stated purpose', 'Deleting all data yearly', 'Using smaller fonts'], answer: 1, why: 'Collect and keep only what is adequate, relevant and necessary for the purpose.' },
      ],
      sources: ['sweeney2002', 'machanavajjhala2007', 'dwork2006', 'narayanan2008', 'ghana2012', 'gdpr2016', 'mehrabi2021', 'lundberg2017'],
      live: { query: 'privacy preserving data mining', label: 'privacy-preserving data mining' },
      proposal: { field: 'ethics', prompt: 'Which personal data does your project use? How will you anonymise it, comply with Act 843, and check your models for unfair outcomes?' },
    },
  ],
};

// Convenience lookups (derived, never duplicated by hand)
export const MODULES = COURSE.modules.map((m, i) => ({ ...m, n: i + 1 }));
export const moduleById = (id) => MODULES.find((m) => m.id === id);
export const GLOSSARY = MODULES.flatMap((m) => m.name.terms.map((t) => ({ ...t, module: m.id, n: m.n })))
  .sort((a, b) => a.term.localeCompare(b.term));
