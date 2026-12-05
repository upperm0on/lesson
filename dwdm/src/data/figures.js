// ─────────────────────────────────────────────────────────────
//  EVERY FIGURE in the course: real photos (credited) and drawings.
//  Lessons refer to these ids from course.js. Each caption says which
//  claim the picture proves. Photos live in assets/img/ and were fetched
//  with ~/.claude/skills/lesson/scripts/commons.mjs (free licences only).
//  Drawings are functions in src/figures/ (token colours only).
// ─────────────────────────────────────────────────────────────
const commons = (file) => `https://commons.wikimedia.org/wiki/File:${file}`;
const photo = (src, alt, caption, by, license, file, extra = {}) => ({ kind: 'photo', src: `assets/img/${src}`, alt, caption, credit: { by, license, url: commons(file) }, ...extra });
const draw = (name, alt, caption, args) => ({ kind: 'svg', draw: name, alt, caption, ...(args ? { args } : {}) });

export const FIGURES = {
  // ── 1 · Why a data warehouse? ───────────────────────────
  'provision-shop': photo('provision-shop.jpg', 'Shelves of a Ghanaian provision shop stacked with tins, packets and drinks', 'A provision shop sells hundreds of small items a day. Each sale is one quick record.', 'Dnshitobu', 'CC BY-SA 4.0', 'A_provision_shop_display.jpg'),
  'till': photo('till.jpg', 'A cashier ringing up a customer at a supermarket till', 'The till is built for one job: record this sale **now**, while the customer waits.', 'Stilfehler', 'CC BY-SA 3.0', 'Wegmans_Cash_Register.jpg'),
  'datacentre': photo('datacentre.jpg', 'Rows of server racks in a data centre', 'A warehouse is real hardware: years of copied records live on servers like these, away from the tills.', 'Carl Lender', 'CC BY 2.0', 'Datacenter_Server_Racks_(22370909788).jpg'),
  'two-jobs': draw('twoJobs', 'Many small writes on the till versus one big read over the warehouse', 'Same data, two opposite workloads.'),
  'nightly-copy': draw('nightlyCopy', 'The till sends a copy to the warehouse every night', 'The warehouse is filled by copying, not by the customer.'),
  'by-subject': draw('bySubject', 'Receipts on the till versus subject areas in the warehouse', 'Receipts are reorganised by subject.'),
  'overwrite': draw('overwrite', 'A price change overwrites the till row, while the warehouse keeps both prices with dates', 'Why the till can’t answer history questions: it overwrites. The warehouse keeps every version.'),
  'inmon-kimball': draw('inmonKimball', 'Inmon builds one enterprise warehouse first; Kimball builds marts joined by shared dimensions', 'Two ways to build the same thing.'),

  // ── 2 · ETL ─────────────────────────────────────────────
  'three-lists': draw('threeLists', 'Three friends’ score lists with different date formats, spellings, a duplicate and a missing team', 'Three sources, three ways of writing the same facts.'),
  'etl-e': draw('etlFlow', 'Extract: data is pulled from the till, mobile money and a spreadsheet', 'Extract', { hi: 'e' }),
  'etl-t': draw('etlFlow', 'Transform: data is cleaned in a staging area', 'Transform', { hi: 't' }),
  'etl-l': draw('etlFlow', 'Load: clean rows are written into the warehouse', 'Load', { hi: 'l' }),
  'cocoa-sacks': photo('cocoa-sacks.jpg', 'Workers loading sacks of cocoa beans', 'A cocoa buyer records every sack at the depot, the warehouse and the port, often in three different systems. ETL makes those records agree.', 'Ei’eke', 'CC BY-SA 4.0', 'Workers_loading_cocoa_sacks.jpg'),
  'ledger': photo('ledger.jpg', 'A page of a handwritten ledger', 'Some sources are still on paper. Every one has its own habits for dates, names and amounts.', 'Unknown (via DPLA)', 'Public domain', 'Minute_Book_of_Zion_Lodge_No._81_-_DPLA_-_ac2a91208089bf397e0ef9d5ff398ac5_(page_31).jpg', { fit: 'contain' }),
  'three-tier': draw('threeTier', 'Sources feed ETL into a warehouse and marts, served by an OLAP server to reports, dashboards and mining', 'The classic three-tier warehouse architecture.'),
  'quality-problems': draw('qualityProblems', 'Duplicates, blanks and typos inside one source; different names and units when sources meet', 'Rahm & Do’s two kinds of data-quality problem.'),
  'quarantine': draw('quarantine', 'Ten clean rows load; two rows go to quarantine with a reason; an audit row records the counts', 'Bad rows are set aside with a reason, never silently dropped.'),
  'etl-vs-elt': draw('etlVsElt', 'ETL transforms before loading; ELT loads raw data then transforms with SQL inside the warehouse', 'ETL and ELT do the same cleaning in a different place.'),

  // ── 3 · Star schema ─────────────────────────────────────
  'receipt': photo('receipt.png', 'A printed supermarket receipt listing items, prices and a total', 'A real receipt. Find the numbers you would add up, and the words that describe them.', 'Struthious Bandersnatch', 'CC0', 'Alexander%27s_Supermarket_receipt,_late_twentieth_century.tif', { fit: 'contain' }),
  'receipt-facts': draw('receiptParts', 'Receipt with quantities and amounts highlighted', 'The numbers: quantity, amount, total.', { hi: 'facts' }),
  'receipt-dims': draw('receiptParts', 'Receipt with shop, date, products and customer highlighted', 'The describers: what, where, when, who.', { hi: 'dims' }),
  'receipt-grain': draw('receiptParts', 'Receipt with one product line highlighted as the grain', 'Grain: one row = one line like this.', { hi: 'grain' }),
  'four-steps': draw('fourSteps', 'Kimball’s four steps: process, grain, dimensions, facts', 'Kimball’s design order. The grain comes before everything else.'),
  'star-vs-snow': draw('starVsSnow', 'A star schema with four dimensions next to a snowflake where product and store split into category and region', 'Star vs snowflake: the same facts, different numbers of joins.'),
  'hierarchies': draw('hierarchies', 'Day to month to quarter to year, and store to city to region to country', 'Hierarchies inside dimensions are the paths OLAP walks along.'),
  'scd2': draw('scd2', 'Customer Ama has two rows: Kumasi until August 2024 and Accra from September 2024', 'A Type 2 slowly changing dimension keeps both towns.'),

  // ── 4 · OLAP ────────────────────────────────────────────
  'rubiks': photo('rubiks.jpg', 'A Rubik’s cube', 'Like a Rubik’s cube, a data cube has three directions you can turn and cut it along.', 'Lars Karlsson (Keqs)', 'CC BY-SA 3.0', 'Rubiks_cube_by_keqs.jpg'),
  'cube-cell': draw('cubeCell', 'A 3 by 3 by 3 cube with one cell highlighted', 'One cell = one region, one period, one sector.'),
  'geo-hierarchy': draw('geoHierarchy', 'World splits into regions, regions into countries such as Ghana, Nigeria and Kenya', 'The geography hierarchy in the lab.'),
  'five-moves': draw('fiveMoves', 'Small pictures of roll-up, drill-down, slice, dice and pivot', 'The five OLAP moves, before and after.'),
  'rollup-table': draw('rollupTable', 'A GROUP BY ROLLUP result with country rows, region subtotals and a grand total', 'What `GROUP BY ROLLUP` returns.'),
  'cuboid-lattice': draw('cuboidLattice', 'Eight group-bys from the empty grand total up to region, time and sector', 'Three dimensions give 2³ = 8 cuboids.'),
  'flow-stock': draw('flowStock', 'Adding value added over three years makes sense; adding population over three years does not', 'Know your measure: flows add up over time, stocks don’t.'),
  'ghana-sectors': draw('ghanaSectors', 'Stacked bars of Ghana’s agriculture, industry and services value added from 2000 to 2023', 'Real numbers from the same World Bank data the lab uses. Each bar is one roll-up of the cube to Ghana × year.'),

  // ── 5 · Storage ─────────────────────────────────────────
  'balme': photo('balme.jpg', 'The Balme Library at the University of Ghana, Legon', 'A big library is fast to use because of **how** it is arranged, not because it is small. Warehouses work the same way.', 'Rjruiziii', 'CC BY-SA 3.0', 'Balme_Library_of_University_of_Ghana.jpg'),
  'card-catalog': photo('card-catalog.jpg', 'A drawer of library catalogue cards', 'An index is a card catalogue: look up the key, then go straight to the right shelf instead of walking every aisle.', 'TBurmeister (WMF)', 'CC BY-SA 4.0', 'Inside_a_card_catalog_at_the_Indiana_State_Library_-_ask_the_librarian.jpg'),
  'hdd': photo('hdd.jpg', 'The inside of a hard disk: platters and the read arm', 'Data is read from disk a page at a time. Fewer pages read = a faster query.', 'Eric Gaba (Sting)', 'CC BY-SA 3.0', 'Seagate_ST33232A_hard_disk_inner_view.jpg'),
  'row-vs-col': draw('rowVsCol', 'A row store must read every page to sum one column; a column store reads only the amount page', 'Summing one column: 4 pages vs 1.'),
  'rle': draw('rle', 'A sorted region column of seven values stored as three value-and-count pairs', 'Sorted columns compress well.'),
  'mat-view': draw('matView', 'A nightly summary table answers the query without touching 50 million rows', 'A materialised view pre-cooks the answer.'),
  'insert-cost': draw('insertCost', 'One insert touches one page in a row store but five in a column store', 'Why the till stays on a row store.'),

  // ── 6 · Lakehouse ───────────────────────────────────────
  'gold-ore': photo('gold-ore.jpg', 'Workers processing gold ore in a 1950s plant', 'Raw ore is kept and processed in stages. Data refining works the same way.', 'Unknown author (Touring Club Italiano)', 'CC BY-SA 4.0', 'Photo_Gold_mining_industry_-_Ore_processing._1954_-_Touring_Club_Italiano_BBs_245.jpg'),
  'gold': photo('gold.jpg', 'Two gold bars', 'Gold: refined to a known purity that anyone can trust and trade, like a gold table.', 'Szaaman', 'Public domain', 'Gold_Ingots_on_white_background.jpg'),
  'volta': photo('volta.jpg', 'Lake Volta at sunset with a cyclist on the shore', 'A lake takes in every stream exactly as it arrives. A data lake does the same with files.', 'A.r.a.k.e.l.s.h.o.t.s', 'CC BY-SA 4.0', 'The_Volta_Lake_@_Ghana.jpg'),
  'medallion': draw('medallion', 'Bronze holds raw JSON including a duplicate and a broken value; silver holds clean typed rows; gold holds totals per region', 'The same events in each medallion layer.'),
  'lakehouse-stack': draw('lakehouseStack', 'SQL, Python and streaming tools all read one table format on open Parquet files', 'One copy, many tools.'),
  'two-tier': draw('twoTierVsLakehouse', 'A lake plus a separate warehouse copy versus one lakehouse', 'Why lakehouses replaced the two-copy setup.'),
  'storage-compute': draw('storageCompute', 'Three teams with their own compute clusters reading one shared storage layer', 'Cloud warehouses separate storage from compute.'),

  // ── 7 · Preprocessing ───────────────────────────────────
  'beans': draw('beans', 'A tray of beans with an empty shell, a stone, a bean counted twice and a bean painted huge', 'Missing, wrong, duplicated and out of scale: the four problems in the lab.'),
  'four-tasks': draw('fourTasks', 'Four kinds of pattern: rules, predictions, groups, oddities', 'What data mining looks for.'),
  'kdd': draw('kdd', 'Select, clean, transform, mine, interpret, with a loop back', 'The KDD process. Mining is one step of five.'),
  'scale-raw': draw('scaleProblem', 'In raw numbers, a young customer looks closest to a 68-year-old', 'Raw scales: income swamps age.', { mode: 'raw' }),
  'scale-norm': draw('scaleProblem', 'After scaling, the young customer is closest to the other young customer', 'After min–max scaling.', { mode: 'norm' }),
  'imputation': draw('imputation', 'Filling five blank ages with the median piles them up in the middle', 'Median imputation shrinks the spread.'),
  'crispdm': draw('crispdm', 'The CRISP-DM cycle from business understanding to deployment', 'CRISP-DM starts and ends with the business.'),

  // ── 8 · Association rules ───────────────────────────────
  'makola-fruit': photo('makola-fruit.jpg', 'A trader at Makola Market with fruit, vegetables and goods around her', 'Every customer at a stall like this leaves with a “basket”. Mining asks which items travel together.', 'Benggriff', 'CC BY-SA 3.0', 'Jewelry_and_Fruit,_Makola_Market,_Accra,_Ghana.JPG'),
  'makola': photo('makola.jpg', 'Aerial view of crowded Makola Market streets', 'Thousands of baskets a day: far too many combinations to check one by one.', 'Elkay20', 'CC BY-SA 4.0', 'A_typical_makola_market_day.jpg'),
  'baskets-support': draw('baskets', 'Ten baskets; four contain both bread and Milo', 'Support counts baskets with both items.', { hi: 'support' }),
  'baskets-conf': draw('baskets', 'Five baskets with bread; four of them also have Milo', 'Confidence looks only at baskets with bread.', { hi: 'conf' }),
  'lattice': draw('lattice', 'A lattice of itemsets where everything containing the rare item D is greyed out', 'The Apriori shortcut: prune every superset of a rare set.'),
  'milk-trap': draw('milkTrap', 'Ninety percent of all baskets have milk but only eighty percent of bread baskets do', 'High confidence, lift below 1: the rule is misleading.'),

  // ── 9 · Decision trees ──────────────────────────────────
  'bank-hall': photo('bank-hall.jpg', 'An old bank hall with teller windows', 'Lenders have always used rules of thumb. A decision tree learns those rules from past loans.', 'Unknown (postcard)', 'Public domain', 'Interior_of_Hamilton_National_Bank,_Chattanooga,_Tennessee.jpg'),
  'tree-flow': draw('treeFlow', 'A tree asking income over 3k, then member over 2 years, ending in repays or defaults', 'The savings group’s rules as a tree.'),
  'gini-split': draw('giniSplit', 'Split A leaves both sides half and half; split B leaves each side nearly pure', 'The best question leaves the least mixing.'),
  'overfit-curve': draw('overfitCurve', 'Training accuracy keeps rising with depth while test accuracy peaks at depth 3 and falls', 'Deeper is not better: the shape you will see in the lab.'),
  'cut-points': draw('cutPoints', 'Sorted income values with candidate cuts between each pair', 'How a tree tries numeric splits.'),
  'forest': draw('forest', 'Seven trees vote; five say repays', 'A random forest: many trees, one vote.'),

  // ── 10 · Evaluation ─────────────────────────────────────
  'lazy-detector': draw('lazyDetector', 'A grid of 1,000 transfers with 50 fraud marked; the detector catches none', 'The accuracy trap, drawn to scale.'),
  'confusion-matrix': draw('confusionMatrix', 'A two by two grid: caught fraud, missed fraud, wrongly blocked, let through', 'The four boxes every decision lands in.'),
  'prec-recall': draw('precRecall', 'Two overlapping circles: all fraud and everything blocked, overlapping in caught fraud', 'Recall and precision ask about different circles.'),
  'smoke-alarm': photo('smoke-alarm.jpg', 'A smoke detector on a ceiling', 'Make an alarm too sensitive and it goes off for toast (false positives). Make it too dull and it misses a fire (false negatives).', 'Georg Pik', 'Public domain', 'Smoke_detector_(1).JPG'),
  'airport': photo('airport.jpg', 'Airport security screening lanes', 'Security screening sets a threshold too: check more bags and queues grow; check fewer and something slips through.', 'Danpaluska', 'CC0', 'Security_Screening_at_the_Denver_Airport.jpg'),
  'threshold-hist': draw('thresholdHist', 'Honest scores mostly low, fraud scores mostly high, overlapping in the middle, with a threshold line', 'Moving the threshold trades one kind of mistake for the other.'),
  'data-splits': draw('dataSplits', 'Data split into train, validation and test', 'Keep the test set for one final, honest score.'),

  // ── 11 · Clustering ─────────────────────────────────────
  'kejetia': photo('kejetia.jpg', 'Inside the modern Kejetia market hall in Kumasi, with rows of stalls', 'Nobody drew the borders, yet a market sorts itself into sections of similar stalls. Clustering finds groups the same way.', 'Afus199620', 'CC0', 'Modern_market_hall_of_Kejetia_market.jpg'),
  'kejetia-women': photo('kejetia-women.jpg', 'Market women sitting with their goods at Kejetia Market', 'Traders selling the same goods end up next to each other: a cluster.', 'Adam Jones', 'CC BY-SA 2.0', 'Market_Women_-_Kejetia_Market_-_Kumasi_-_Ghana_(4755543337).jpg'),
  'labels-vs-none': draw('labelsVsNone', 'Coloured labelled points versus grey unlabelled points', 'Classification is given the answers; clustering is not.'),
  'kmeans-steps': draw('kmeansSteps', 'Three panels: centres dropped, points assigned, centres moved', 'One round of k-means.'),
  'dbscan-points': draw('dbscanPoints', 'Core points inside a dense circle, a border point at the edge, a noise point far away', 'DBSCAN’s three kinds of point.'),
  'rings-compare': draw('ringsCompare', 'k-means splits two rings with a straight line; DBSCAN separates inner and outer ring', 'Shape matters.'),
  'elbow': draw('elbow', 'Error falls steeply until k = 3 then flattens', 'The elbow suggests k = 3.'),
  'rfm': draw('rfm', 'Four customer segments: champions, at risk, new, bargain hunters', 'Clusters become useful when you can name them.'),

  // ── 12 · Outliers ───────────────────────────────────────
  'momo-stand': photo('momo-stand.jpg', 'A yellow MTN MoMo stand under an umbrella', 'Every transfer made at a stand like this is a row a fraud system must score in real time.', 'Matti Blume', 'CC BY-SA 4.0', 'MTN_MoMo_stand,_Korle-Klottey_(P1090857).jpg'),
  'momo-menu': photo('momo-menu.jpg', 'A phone showing a mobile money menu', 'Each transfer has an amount, a time and a place, and anomalies hide in combinations of them.', 'Lionel Scheepmans', 'CC BY-SA 4.0', 'Menu_mobile_money2.jpg'),
  'isolation-cuts': draw('isolationCuts', 'A loner is isolated with two cuts while a point inside the crowd needs many', 'Odd = quick to isolate.'),
  'anomaly-types': draw('anomalyTypes', 'A huge bar, a normal value at an odd time, and a run of small values', 'Point, contextual and collective anomalies.'),
  'zscore-miss': draw('zscoreMiss', 'On amount alone, the 3 a.m. transfer sits in the middle of normal transfers', 'Why one-attribute rules miss contextual fraud.'),
  'iso-tree': draw('isoTree', 'An isolation tree where the odd transfer is isolated at depth 1', 'Short path = anomaly.'),

  // ── 13 · Privacy ────────────────────────────────────────
  'front-desk': photo('front-desk.jpg', 'Two women at a clinic front desk with shelves of patient files behind them', 'Every file on those shelves is personal data, and still personal after the name is removed.', 'Bill Branson', 'Public domain', 'Front_desk_at_doctors_office.jpg'),
  'hospital': photo('hospital.jpg', 'The Greater Accra Regional Hospital building', 'Hospitals in Ghana are data controllers under Act 843: they must register, protect records and share only for a stated purpose.', 'Sir Amugi', 'CC BY-SA 4.0', 'The_greater_Accra_regional_hospital_in_Ghana.jpg'),
  'makola-crowd': photo('makola.jpg', 'Aerial view of a dense market crowd', 'In a crowd this size you can’t pick anyone out. k-anonymity builds that crowd inside a table.', 'Elkay20', 'CC BY-SA 4.0', 'A_typical_makola_market_day.jpg'),
  'linkage': draw('linkage', 'A hospital table without names joined to a public list on birth date, town and sex reveals a diagnosis', 'Sweeney’s linkage attack, in miniature.'),
  'crowds': draw('crowds', 'A group of three with the same diagnosis versus a group of three with different diagnoses', 'k-anonymity hides who; ℓ-diversity hides what.'),
  'dp-noise': draw('dpNoise', 'Counts with and without one person, then released with noise larger than one person’s effect', 'Differential privacy, in one picture.'),
  'fairness': draw('fairness', 'Wrong refusal rates per region, much higher for Northern and Upper East', 'Check error rates group by group.'),
};
