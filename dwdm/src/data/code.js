// ─────────────────────────────────────────────────────────────
//  THE PROGRAMS for each module's Code it beat, keyed by module id.
//    intro   what the program does, in a sentence or two
//    cells   [{ id, lang: 'python'|'sql', title, does, code, lines: [[code, meaning]] }]
//            optional: true + packages + sizeMB = the same job done with a real library
//    task    { title, does, lang, starter, hint, solution, done, check }
//            check is the body of a Python function(ns, out, rows, cols, code):
//            return True, or a hint. ns = the student's variables, rows = the last SQL result.
//  Every cell must run, every starter must fail its check and every solution must pass:
//  python3 tools/check_code.py
// ─────────────────────────────────────────────────────────────
const py = String.raw, sql = String.raw;

export const CODE = {
  'what-is-dw': {
    intro: 'You will build a tiny till and a tiny warehouse in SQL, ask both the same question, and see why only one can answer it.',
    cells: [
      {
        id: 'till', lang: 'sql', title: 'Make a till', does: 'This creates the shop’s product table and puts two products in it. A till only needs to know the price **right now**.',
        code: sql`CREATE TABLE products (
  name  TEXT PRIMARY KEY,
  price REAL
);

INSERT INTO products VALUES ('Rice 5kg', 85), ('Umbrella', 40);

SELECT * FROM products;`,
        lines: [['CREATE TABLE', 'makes an empty table with named columns'], ['PRIMARY KEY', 'no two rows may have the same name'], ['INSERT INTO … VALUES', 'adds rows'], ['SELECT *', 'shows every column of every row']],
      },
      {
        id: 'overwrite', lang: 'sql', title: 'Change a price', does: 'Rice goes up to GH₵ 92. Run it, then try to find the old price anywhere in the table.',
        code: sql`UPDATE products
SET price = 92
WHERE name = 'Rice 5kg';

SELECT * FROM products;`,
        lines: [['UPDATE … SET', 'writes over the value that was there'], ['WHERE', 'picks which rows to change; without it, every product would cost 92']],
      },
      {
        id: 'warehouse', lang: 'sql', title: 'Make a warehouse table', does: 'A warehouse **adds** rows and leaves the old ones alone. Each row here is one season of umbrella sales, so five years of history stay in place.',
        code: sql`CREATE TABLE umbrella_sales (
  year   INTEGER,
  season TEXT,
  units  INTEGER
);

INSERT INTO umbrella_sales VALUES
  (2021, 'rainy', 380), (2021, 'dry', 120),
  (2022, 'rainy', 410), (2022, 'dry', 132),
  (2023, 'rainy', 395), (2023, 'dry', 118),
  (2024, 'rainy', 442), (2024, 'dry', 140),
  (2025, 'rainy', 431), (2025, 'dry', 126);

SELECT COUNT(*) AS rows_stored FROM umbrella_sales;`,
        lines: [['year, season', 'say when each number was true'], ['COUNT(*)', 'counts the rows']],
      },
      {
        id: 'report', lang: 'sql', title: 'Ask the manager’s question', does: 'Do umbrellas sell better in the rainy season? This one query reads all five years and answers it.',
        code: sql`SELECT season,
       SUM(units) AS total_units,
       AVG(units) AS average_per_year
FROM umbrella_sales
GROUP BY season
ORDER BY total_units DESC;`,
        lines: [['GROUP BY season', 'makes one pile of rows per season'], ['SUM(units)', 'adds up each pile'], ['AS total_units', 'names the new column'], ['ORDER BY … DESC', 'puts the biggest first']],
      },
    ],
    task: {
      lang: 'sql', title: 'which year sold the most umbrellas?', does: 'Change the query so it shows the total units for each **year**, with the best year on top.',
      starter: sql`SELECT season, SUM(units) AS total_units
FROM umbrella_sales
GROUP BY season
ORDER BY total_units DESC;`,
      hint: 'The column you group by decides what each row of the answer stands for. Change `season` in both places it appears.',
      solution: sql`SELECT year, SUM(units) AS total_units
FROM umbrella_sales
GROUP BY year
ORDER BY total_units DESC;`,
      done: '2024 sold the most: 582 umbrellas. The till could never have told you that.',
      check: `if len(rows) != 5: return f"There should be one row per year, so 5 rows. You have {len(rows)}."
if 2024 not in rows[0] or 582 not in rows[0]: return "The best year should be the first row, with its total. Check your SUM and ORDER BY."
return True`,
    },
  },

  etl: {
    intro: 'This is a complete ETL program in Python. It takes messy rows from three systems, cleans them, sets aside the ones it can’t fix, and loads the rest into a database.',
    cells: [
      {
        id: 'extract', lang: 'python', title: 'Extract: collect the raw rows', does: 'These rows arrive exactly as each system wrote them. Look for the disagreements: three ways to write a date, three currencies, three spellings of Greater Accra.',
        code: py`raw = [
    # id,      date,         amount,         region,          product
    ("R-1001", "2025-04-03", "GH₵ 120.00",   "Greater Accra", "Rice 5kg"),
    ("R-1002", "03/04/25",   "GH₵ 45.00",    "Ashanti",       "Milo"),
    ("R-1002", "03/04/25",   "GH₵ 45.00",    "Ashanti",       "Milo"),
    ("M-77",   "2025-04-03", "1250 pesewas", "Volta",         "Bread"),
    ("M-78",   "2025-04-03", "GH₵ 60.00",    "Gt. Accra",     "Milk"),
    ("M-79",   "2025-04-04", "GH₵ 15.00",    "Ashanti",       ""),
    ("W-5",    "April 4th",  "USD 20",       "Northern",      "Milo"),
    ("W-7",    "2025-04-05", "GH₵ 200.00",   "G. Accra",      "Rice 5kg"),
]
print(len(raw), "raw rows")`,
        lines: [['raw = [ … ]', 'a list, with one sale per line'], ['("R-1001", …)', 'a tuple: the five values of one sale']],
      },
      {
        id: 'dates', lang: 'python', title: 'Transform: one way to write dates', does: 'This function tries each known date style until one fits, then returns the date as `YYYY-MM-DD`.',
        code: py`import re
from datetime import datetime

DATE_FORMATS = ["%Y-%m-%d", "%d/%m/%y", "%B %d %Y"]

def clean_date(text):
    if re.match(r"[A-Z][a-z]+ \d", text):             # "April 4th"
        text = re.sub(r"(st|nd|rd|th)$", "", text) + " 2025"
    for style in DATE_FORMATS:
        try:
            return datetime.strptime(text, style).strftime("%Y-%m-%d")
        except ValueError:
            pass                                      # wrong style, try the next
    raise ValueError(f"unknown date: {text}")

for d in ["2025-04-03", "03/04/25", "April 4th"]:
    print(d, "->", clean_date(d))`,
        lines: [['strptime(text, style)', 'reads text as a date; fails if the style doesn’t match'], ['strftime(…)', 'writes the date back out in one standard style'], ['re.sub(…)', 'cuts “th” off “April 4th”'], ['raise ValueError', 'stops loudly instead of guessing']],
      },
      {
        id: 'money', lang: 'python', title: 'Transform: one currency, one spelling', does: 'Every amount becomes a number in cedis, and every region gets its official name.',
        code: py`USD_TO_GHS = 15.50

REGIONS = {"Gt. Accra": "Greater Accra", "G. Accra": "Greater Accra"}

def clean_amount(text):
    number = float(re.search(r"[\d.]+", text).group())
    if "pesewas" in text:
        return number / 100
    if "USD" in text:
        return number * USD_TO_GHS
    return number

def clean_region(name):
    return REGIONS.get(name, name)

for a in ["GH₵ 45.00", "1250 pesewas", "USD 20"]:
    print(a, "->", clean_amount(a))
print("Gt. Accra ->", clean_region("Gt. Accra"))`,
        lines: [['re.search(r"[\\d.]+", text)', 'finds the digits inside the text'], ['number / 100', '100 pesewas make one cedi'], ['REGIONS.get(name, name)', 'looks the name up; if it isn’t listed, keeps it as it is']],
      },
      {
        id: 'pipeline', lang: 'python', title: 'Put the steps together', does: 'Now each row goes through every step. Repeats are skipped, and a sale with no product goes to **quarantine** with a reason.',
        code: py`def transform(row):
    sale_id, date, amount, region, product = row
    return (sale_id, clean_date(date), clean_amount(amount), clean_region(region), product)

clean, quarantine, seen = [], [], set()

for row in raw:
    if row[0] in seen:
        continue                                  # already have this sale
    seen.add(row[0])
    if row[4] == "":
        quarantine.append((row[0], "no product"))
        continue
    clean.append(transform(row))

for row in clean:
    print(row)
print("Quarantined:", quarantine)`,
        lines: [['seen', 'a set of the ids met so far'], ['continue', 'skips to the next row'], ['quarantine.append(…)', 'keeps the bad row and says why, so someone can fix it'], ['clean.append(…)', 'keeps the good row']],
      },
      {
        id: 'load', lang: 'python', title: 'Load: put the clean rows in the warehouse', does: 'The rows go into a real database table. Now a simple query works, because every row speaks the same language.',
        code: py`db.execute("CREATE TABLE sales (id TEXT PRIMARY KEY, date TEXT, amount REAL, region TEXT, product TEXT)")
db.executemany("INSERT INTO sales VALUES (?, ?, ?, ?, ?)", clean)

print("audit:", len(raw), "read,", len(clean), "loaded,", len(quarantine), "quarantined,",
      len(raw) - len(clean) - len(quarantine), "duplicate")
print()

for region, total in db.execute("SELECT region, SUM(amount) FROM sales GROUP BY region ORDER BY 2 DESC"):
    print(f"{region:15} GH₵ {total:.2f}")`,
        lines: [['db', 'a database connection, already open for you'], ['executemany(…)', 'inserts the whole list, one row at a time'], ['?', 'a safe slot for each value'], ['ORDER BY 2 DESC', 'sorts by the second column, biggest first']],
      },
    ],
    task: {
      lang: 'python', title: 'a new branch sends its data differently', does: 'This row uses a date style and a region spelling your program has never seen. Run it and read the error. Then teach the program both, so it returns `2025-04-06` and `Greater Accra`.',
      starter: py`new_row = ("T-1", "2025/04/06", "GH₵ 75.00", "Gr. Accra", "Sugar")

# add what is missing here


result = transform(new_row)
print(result)`,
      hint: 'You don’t need to touch the functions. Add a style with `DATE_FORMATS.append(...)` and a spelling with `REGIONS["Gr. Accra"] = ...`',
      solution: py`new_row = ("T-1", "2025/04/06", "GH₵ 75.00", "Gr. Accra", "Sugar")

DATE_FORMATS.append("%Y/%m/%d")
REGIONS["Gr. Accra"] = "Greater Accra"

result = transform(new_row)
print(result)`,
      done: 'Notice that the date failed loudly but the region would have slipped through silently. Silent errors are the ones to worry about in ETL.',
      check: `r = ns.get("result")
if not r: return "Keep the line that sets result."
if r[1] != "2025-04-06": return "The date should come out as 2025-04-06."
if r[3] != "Greater Accra": return f"The date works. The region is still {r[3]!r}, and nothing warned you. Add that spelling to REGIONS."
return True`,
    },
  },

  star: {
    intro: 'You will build a small star schema in SQL: two dimension tables around one fact table. Then you will join them to answer a question.',
    cells: [
      {
        id: 'dims', lang: 'sql', title: 'Make the dimensions', does: 'Dimensions hold the **words you group by**. Each row gets its own number, called a key.',
        code: sql`CREATE TABLE dim_product (
  product_key INTEGER PRIMARY KEY,
  name TEXT, category TEXT
);
INSERT INTO dim_product VALUES
  (1, 'Milo', 'Beverages'), (2, 'Tea', 'Beverages'), (3, 'Rice 5kg', 'Grains');

CREATE TABLE dim_store (
  store_key INTEGER PRIMARY KEY,
  city TEXT, region TEXT
);
INSERT INTO dim_store VALUES
  (1, 'Kumasi', 'Ashanti'), (2, 'Obuasi', 'Ashanti'), (3, 'Tema', 'Greater Accra');

SELECT * FROM dim_product;
SELECT * FROM dim_store;`,
        lines: [['product_key', 'a surrogate key: a number we made up to identify the row'], ['category, region', 'higher levels you can roll up to']],
      },
      {
        id: 'fact', lang: 'sql', title: 'Make the fact table', does: 'The fact table holds the **numbers you add up**. One row is one product on one receipt. It stores keys, not names.',
        code: sql`CREATE TABLE fact_sales (
  month       TEXT,
  product_key INTEGER REFERENCES dim_product,
  store_key   INTEGER REFERENCES dim_store,
  quantity    INTEGER,
  amount      REAL
);
INSERT INTO fact_sales VALUES
  ('2025-01', 1, 1, 2,  90), ('2025-01', 3, 1, 1, 120), ('2025-01', 2, 3, 4,  60),
  ('2025-02', 1, 2, 1,  45), ('2025-02', 3, 3, 3, 360), ('2025-02', 1, 3, 2,  90),
  ('2025-03', 2, 1, 2,  30), ('2025-03', 3, 2, 2, 240), ('2025-03', 1, 1, 3, 135);

SELECT * FROM fact_sales;`,
        lines: [['REFERENCES dim_product', 'says this number points at a row in dim_product'], ['quantity, amount', 'the measures']],
      },
      {
        id: 'join', lang: 'sql', title: 'Join the star', does: 'On its own, `product_key = 1` means nothing to a manager. `JOIN` follows each key to its row and brings back the words.',
        code: sql`SELECT p.category,
       s.region,
       SUM(f.amount) AS total
FROM fact_sales f
JOIN dim_product p ON p.product_key = f.product_key
JOIN dim_store   s ON s.store_key   = f.store_key
GROUP BY p.category, s.region
ORDER BY total DESC;`,
        lines: [['fact_sales f', 'f is a short nickname for the table'], ['JOIN … ON', 'matches rows whose keys are equal'], ['GROUP BY p.category, s.region', 'one row for each category and region pair']],
      },
      {
        id: 'scd', lang: 'sql', title: 'Keep history when a customer moves', does: 'Ama moves from Kumasi to Accra in June. A Type 2 dimension adds a second row for her, so each sale stays with the city she lived in **at that time**.',
        code: sql`CREATE TABLE dim_customer (
  customer_key INTEGER PRIMARY KEY,
  name TEXT, city TEXT, valid_from TEXT, valid_to TEXT
);
INSERT INTO dim_customer VALUES
  (101, 'Ama', 'Kumasi', '2024-01-01', '2025-05-31'),
  (102, 'Ama', 'Accra',  '2025-06-01', NULL);

CREATE TABLE ama_sales (date TEXT, customer_key INTEGER, amount REAL);
INSERT INTO ama_sales VALUES ('2025-03-10', 101, 70), ('2025-07-02', 102, 95);

SELECT a.date, c.name, c.city, a.amount
FROM ama_sales a
JOIN dim_customer c ON c.customer_key = a.customer_key;`,
        lines: [['101 and 102', 'same person, two keys: one per version of her'], ['valid_to … NULL', 'this version is the current one']],
      },
    ],
    task: {
      lang: 'sql', title: 'sales by city', does: 'Show each **city** and its total sales amount, biggest first. You need only one join.',
      starter: sql`SELECT f.store_key, SUM(f.amount) AS total
FROM fact_sales f
GROUP BY f.store_key;`,
      hint: 'City lives in `dim_store`. Join it on `store_key`, then select and group by `s.city`.',
      solution: sql`SELECT s.city, SUM(f.amount) AS total
FROM fact_sales f
JOIN dim_store s ON s.store_key = f.store_key
GROUP BY s.city
ORDER BY total DESC;`,
      done: 'That join-then-group pattern answers most questions a star schema is ever asked.',
      check: `if [r[0] for r in rows if isinstance(r[0], str)] == []: return "The first column should be the city name. Join dim_store to get it."
got = [(r[0], r[-1]) for r in rows]
want = [("Tema", 510), ("Kumasi", 375), ("Obuasi", 285)]
if sorted(got) != sorted(want): return "The cities or totals are not right yet. Tema should come to 510."
if got != want: return "The totals are right. Now put the biggest first."
return True`,
    },
  },

  olap: {
    intro: 'Each OLAP move is a small change to one SQL query. The numbers are real World Bank figures: value added in US$ billions.',
    cells: [
      {
        id: 'cube', lang: 'sql', title: 'Load the cube', does: 'Three dimensions (country, year, sector) and one measure (value). That gives 3 × 2 × 3 = 18 cells.',
        code: sql`CREATE TABLE cube (country TEXT, year INTEGER, sector TEXT, value REAL);

INSERT INTO cube VALUES
  ('Ghana',   2015, 'Agriculture',   9.88), ('Ghana',   2023, 'Agriculture',  16.87),
  ('Ghana',   2015, 'Industry',     15.38), ('Ghana',   2023, 'Industry',     23.73),
  ('Ghana',   2015, 'Services',     20.03), ('Ghana',   2023, 'Services',     34.73),
  ('Kenya',   2015, 'Agriculture',  13.65), ('Kenya',   2023, 'Agriculture',  23.06),
  ('Kenya',   2015, 'Industry',     13.25), ('Kenya',   2023, 'Industry',     18.41),
  ('Kenya',   2015, 'Services',     39.36), ('Kenya',   2023, 'Services',     59.64),
  ('Nigeria', 2015, 'Agriculture', 101.72), ('Nigeria', 2023, 'Agriculture', 135.10),
  ('Nigeria', 2015, 'Industry',     99.40), ('Nigeria', 2023, 'Industry',     93.24),
  ('Nigeria', 2015, 'Services',    286.56), ('Nigeria', 2023, 'Services',    252.05);

SELECT COUNT(*) AS cells FROM cube;`,
      },
      {
        id: 'rollup', lang: 'sql', title: 'Roll up, then drill down', does: 'The first query adds all sectors together: that is a roll-up. The second puts `sector` back to show more detail: that is a drill-down.',
        code: sql`-- roll up: sector disappears
SELECT country, year, ROUND(SUM(value), 2) AS total
FROM cube
GROUP BY country, year;

-- drill down into Ghana: sector comes back
SELECT year, sector, value
FROM cube
WHERE country = 'Ghana'
ORDER BY year, sector;`,
        lines: [['GROUP BY country, year', 'fewer columns here means a higher, rougher view'], ['ROUND(…, 2)', 'keeps two decimal places']],
      },
      {
        id: 'slice', lang: 'sql', title: 'Slice and dice', does: 'Both moves are just `WHERE`. A slice fixes **one** dimension. A dice keeps a few values on **several**.',
        code: sql`-- slice: agriculture only
SELECT country, year, value
FROM cube
WHERE sector = 'Agriculture';

-- dice: two countries and two sectors, 2023
SELECT country, sector, value
FROM cube
WHERE country IN ('Ghana', 'Kenya')
  AND sector IN ('Agriculture', 'Services')
  AND year = 2023;`,
        lines: [["sector = 'Agriculture'", 'one value: a flat sheet cut from the cube'], ['IN (…)', 'any value on this list']],
      },
      {
        id: 'pivot', lang: 'sql', title: 'Pivot', does: 'Pivoting turns the years into columns, so you can compare them side by side.',
        code: sql`SELECT country,
       ROUND(SUM(CASE WHEN year = 2015 THEN value END), 2) AS y2015,
       ROUND(SUM(CASE WHEN year = 2023 THEN value END), 2) AS y2023
FROM cube
GROUP BY country;`,
        lines: [['CASE WHEN year = 2015 THEN value END', 'gives the value for 2015 rows and nothing for the rest'], ['SUM(CASE …)', 'so this column adds up 2015 only']],
      },
      {
        id: 'subtotals', lang: 'sql', title: 'Subtotals and a grand total', does: 'Big warehouses write this as `GROUP BY ROLLUP(country, sector)`. The database running here (SQLite) has no `ROLLUP`, so you can see what it does underneath: three queries stacked together.',
        code: sql`SELECT country, sector, ROUND(SUM(value), 2) AS total
FROM cube WHERE year = 2023
GROUP BY country, sector
UNION ALL
SELECT country, 'ALL', ROUND(SUM(value), 2)
FROM cube WHERE year = 2023
GROUP BY country
UNION ALL
SELECT 'ALL', 'ALL', ROUND(SUM(value), 2)
FROM cube WHERE year = 2023
ORDER BY country, sector;`,
        lines: [['UNION ALL', 'puts one result under another'], ["'ALL'", 'marks a row where that dimension was added up']],
      },
    ],
    task: {
      lang: 'sql', title: 'pivot the sectors', does: 'For **2023**, show one row per country with three columns: agriculture, industry and services.',
      starter: sql`SELECT country,
       SUM(CASE WHEN sector = 'Agriculture' THEN value END) AS agriculture
FROM cube
GROUP BY country;`,
      hint: 'Copy the `SUM(CASE …)` line twice and change the sector name. Then add a `WHERE` before `GROUP BY` to keep one year.',
      solution: sql`SELECT country,
       SUM(CASE WHEN sector = 'Agriculture' THEN value END) AS agriculture,
       SUM(CASE WHEN sector = 'Industry'    THEN value END) AS industry,
       SUM(CASE WHEN sector = 'Services'    THEN value END) AS services
FROM cube
WHERE year = 2023
GROUP BY country;`,
      done: 'That is a slice (2023) and a pivot (sectors as columns) in one query.',
      check: `if len(rows) != 3 or len(cols) != 4: return f"Aim for 3 rows and 4 columns. You have {len(rows)} rows and {len(cols)} columns."
g = [r for r in rows if r[0] == "Ghana"]
if not g: return "The first column should be the country."
v = [round(x or 0, 2) for x in g[0][1:]]
if v == [26.75, 39.11, 54.76]: return "These totals mix 2015 and 2023. Keep only 2023."
if v != [16.87, 23.73, 34.73]: return "Ghana should read 16.87, 23.73, 34.73, in the order agriculture, industry, services."
return True`,
    },
  },

  storage: {
    intro: 'You will save the same 20,000 sales in two ways, by row and by column, and count how many bytes each one must read to answer a question.',
    cells: [
      {
        id: 'data', lang: 'python', title: 'Make 20,000 sales', does: 'This makes up the sales. The seed means everyone gets the same ones.',
        code: py`import random

random.seed(5)
PLACES = ["Ashanti", "Greater Accra", "Northern", "Volta"]
ITEMS  = ["Rice 5kg", "Milo", "Sugar", "Milk", "Bread"]

sales = []
for order in range(1, 20_001):
    sales.append((order, f"2025-{random.randint(1, 12):02}", random.choice(PLACES),
                  random.choice(ITEMS), random.randint(1, 5), random.randint(10, 300)))

print("order, month, region, product, quantity, amount")
for row in sales[:3]:
    print(row)`,
        lines: [['random.seed(5)', 'fixes the “random” choices so they repeat'], ['range(1, 20_001)', 'counts from 1 to 20,000'], ['sales[:3]', 'the first three rows']],
      },
      {
        id: 'files', lang: 'python', title: 'Save them both ways', does: 'The row store is **one file** with whole sales in it. The column store is **six files**, one per column.',
        code: py`import os, tempfile

folder = tempfile.mkdtemp()
COLUMNS = ["order", "month", "region", "product", "quantity", "amount"]

with open(f"{folder}/rows.csv", "w") as f:
    for row in sales:
        f.write(",".join(str(v) for v in row) + "\n")

for i, name in enumerate(COLUMNS):
    with open(f"{folder}/{name}.col", "w") as f:
        for row in sales:
            f.write(str(row[i]) + "\n")

for file in sorted(os.listdir(folder)):
    print(f"{file:14} {os.path.getsize(f'{folder}/{file}'):>9,} bytes")`,
        lines: [['tempfile.mkdtemp()', 'makes a temporary folder'], ['",".join(…)', 'glues a whole sale into one line'], ['row[i]', 'takes just one column’s value'], ['os.path.getsize(…)', 'the size of a file on disk']],
      },
      {
        id: 'query', lang: 'python', title: 'Total amount per region, both ways', does: 'Both functions give the same answer. Compare how much each one had to **read** to get it.',
        code: py`def total_from_rows():
    text = open(f"{folder}/rows.csv").read()          # must read everything
    totals = {}
    for line in text.splitlines():
        parts = line.split(",")
        totals[parts[2]] = totals.get(parts[2], 0) + int(parts[5])
    return totals, len(text)

def total_from_columns():
    regions = open(f"{folder}/region.col").read()     # only the two we need
    amounts = open(f"{folder}/amount.col").read()
    totals = {}
    for region, amount in zip(regions.splitlines(), amounts.splitlines()):
        totals[region] = totals.get(region, 0) + int(amount)
    return totals, len(regions) + len(amounts)

row_answer, row_bytes = total_from_rows()
col_answer, col_bytes = total_from_columns()

print("same answer?", row_answer == col_answer)
print(f"row store read    {row_bytes:,} bytes")
print(f"column store read {col_bytes:,} bytes")
print(f"that is {row_bytes / col_bytes:.1f} times less")`,
        lines: [['parts[2], parts[5]', 'region and amount; the other four were read for nothing'], ['totals.get(region, 0)', 'the total so far, or 0 the first time'], ['zip(regions, amounts)', 'walks down both columns together']],
      },
      {
        id: 'rle', lang: 'python', title: 'Squeeze a column', does: 'Run-length encoding replaces repeats with a value and a count. It is one of the ways column stores save space.',
        code: py`def rle(values):
    runs = []
    for v in values:
        if runs and runs[-1][0] == v:
            runs[-1][1] += 1          # same as the last one: count it
        else:
            runs.append([v, 1])       # something new: start a run
    return runs

print(rle(["Ashanti", "Ashanti", "Ashanti", "Volta", "Volta"]))`,
        lines: [['runs[-1]', 'the last run in the list'], ['runs[-1][1] += 1', 'adds one to its count']],
      },
      {
        id: 'view', lang: 'python', title: 'Keep the answer ready', does: 'A materialised view stores the finished result. Asking again reads 4 numbers and skips the 20,000 sales. The cost: it must be updated when new sales arrive.',
        code: py`view = dict(row_answer)               # worked out once, then kept

print("Ashanti:", view["Ashanti"])    # no files read at all

new_sale = (20_001, "2025-12", "Ashanti", "Milo", 1, 50)
view[new_sale[2]] += new_sale[5]      # keep the view fresh
print("Ashanti after the new sale:", view["Ashanti"])`,
      },
    ],
    task: {
      lang: 'python', title: 'make the region column squeeze better', does: 'Right now the regions are in random order, so there are about 15,000 runs. Change **one thing** so that `runs` has only 4.',
      starter: py`regions = [row[2] for row in sales]

runs = rle(regions)

print(len(regions), "values became", len(runs), "runs")
print(runs[:4])`,
      hint: 'Runs are long when equal values sit next to each other. What does `sorted(...)` do to a list?',
      solution: py`regions = [row[2] for row in sales]

runs = rle(sorted(regions))

print(len(regions), "values became", len(runs), "runs")
print(runs[:4])`,
      done: '20,000 values became 4 runs. This is why warehouses sort their tables before storing them.',
      check: `runs = ns.get("runs") or []
if sum(r[1] for r in runs) != 20000: return "The runs should still add up to all 20,000 sales."
if len(runs) != 4: return f"You have {len(runs):,} runs. There are only 4 regions, so 4 is possible."
return True`,
    },
  },

  lakehouse: {
    intro: 'This is a small bronze → silver → gold pipeline. Raw mobile money events go in one end and a trusted total per region comes out the other.',
    cells: [
      {
        id: 'bronze', lang: 'python', title: 'Bronze: keep everything raw', does: 'The lake stores each event as text, exactly as it arrived. One is a repeat and one has a broken amount. We keep both.',
        code: py`bronze = [
    '{"id": "p1", "time": "09:02", "amount": "12.50", "region": "Gt. Accra"}',
    '{"id": "p2", "time": "09:05", "amount": "8",     "region": "Ashanti"}',
    '{"id": "p1", "time": "09:02", "amount": "12.50", "region": "Gt. Accra"}',
    '{"id": "p3", "time": "09:11", "amount": "20.00", "region": "Greater Accra"}',
    '{"id": "p4", "time": "09:15", "amount": "abc",   "region": "Volta"}',
    '{"id": "p5", "time": "09:20", "amount": "5.5",   "region": "ashanti"}',
    '{"id": "p6", "time": "09:31", "amount": "30",    "region": "Volta"}',
    '{"id": "p7", "time": "09:40", "amount": "14",    "region": "G. Accra"}',
]
print(len(bronze), "raw events")`,
        lines: [["'{\"id\": …}'", 'JSON text: how apps usually send events'], ['"amount": "abc"', 'broken, but thrown away only by later layers']],
      },
      {
        id: 'silver', lang: 'python', title: 'Silver: clean and typed', does: 'This reads each event, turns the amount into a number, fixes the region name and drops repeats. This is schema-on-read: the structure is applied now, not when the data arrived.',
        code: py`import json

REGION = {"gt. accra": "Greater Accra", "g. accra": "Greater Accra", "greater accra": "Greater Accra",
          "ashanti": "Ashanti", "volta": "Volta"}

def to_silver(raw_events):
    good, rejected, seen = [], [], set()
    for line in raw_events:
        event = json.loads(line)
        try:
            event["amount"] = float(event["amount"])
        except ValueError:
            rejected.append(event)
            continue
        if event["id"] in seen:
            continue
        seen.add(event["id"])
        event["region"] = REGION[event["region"].lower()]
        good.append(event)
    return good, rejected

silver, rejected = to_silver(bronze)
for e in silver:
    print(e["id"], e["region"], e["amount"])
print("rejected:", [e["id"] for e in rejected])`,
        lines: [['json.loads(line)', 'turns JSON text into a Python dictionary'], ['float("abc")', 'fails with ValueError, so that event is rejected'], ['.lower()', 'makes “ashanti” and “Ashanti” match']],
      },
      {
        id: 'gold', lang: 'python', title: 'Gold: ready for the boss', does: 'Gold answers one business question: how much money moved in each region?',
        code: py`def to_gold(events):
    totals = {}
    for e in events:
        totals[e["region"]] = totals.get(e["region"], 0) + e["amount"]
    return totals

gold = to_gold(silver)
for region, total in gold.items():
    print(f"{region:15} GH₵ {total:.2f}")`,
      },
      {
        id: 'trace', lang: 'python', title: 'Trace a number back', does: 'The boss asks: “Where does Greater Accra’s total come from?” Because every layer was kept, you can show the raw events behind it.',
        code: py`ids = [e["id"] for e in silver if e["region"] == "Greater Accra"]
print("Greater Accra is made of", ids)

for line in bronze:
    if json.loads(line)["id"] in ids:
        print("  raw:", line)`,
        lines: [['[… for e in silver if …]', 'builds a list from the events that match']],
      },
    ],
    task: {
      lang: 'python', title: 'the app sends a correction', does: 'Payment `p4` should have been `40`, not `abc`. Add a corrected event to **bronze** (don’t edit the old one), then rebuild silver and gold. Volta should come to 70.',
      starter: py`# 1. add the corrected event to bronze


# 2. rebuild the layers
silver, rejected = to_silver(bronze)
gold = to_gold(silver)
print(gold)`,
      hint: 'Use `bronze.append(...)` with a JSON string like the others: same id, time and region, new amount.',
      solution: py`bronze.append('{"id": "p4", "time": "09:15", "amount": "40", "region": "Volta"}')

silver, rejected = to_silver(bronze)
gold = to_gold(silver)
print(gold)`,
      done: 'You fixed the answer by re-running the pipeline on raw data. If bronze had been thrown away, you couldn’t have.',
      check: `if len(ns["bronze"]) != 9: return f"Bronze should have 9 events: the 8 old ones and the correction. It has {len(ns['bronze'])}."
if not any('"abc"' in b for b in ns["bronze"]): return "Leave the original p4 event in bronze. Raw data is never edited."
if ns["gold"].get("Volta") != 70: return f"Volta is {ns['gold'].get('Volta')}, not 70 yet. Check the id, region and amount."
return True`,
    },
  },

  preprocess: {
    intro: 'This program cleans a small customer list step by step. At the end you will see that the same “who is most alike?” question gets a different answer before and after scaling.',
    cells: [
      {
        id: 'raw', lang: 'python', title: 'Load the messy customers', does: 'Six customers, with one repeat, one missing age and one impossible income. Find them before you run the next cells.',
        code: py`customers = [
    {"name": "Ama",    "income": 900,   "age": 21,   "visits": 14},
    {"name": "Kofi",   "income": 1400,  "age": 22,   "visits": 12},
    {"name": "Esi",    "income": 5200,  "age": 38,   "visits": 6},
    {"name": "Esi",    "income": 5200,  "age": 38,   "visits": 6},
    {"name": "Yaw",    "income": 95000, "age": 41,   "visits": 5},
    {"name": "Adwoa",  "income": 1300,  "age": 67,   "visits": 3},
    {"name": "Kwame",  "income": 4800,  "age": None, "visits": 7},
]
print(len(customers), "rows")`,
        lines: [['{"name": …}', 'a dictionary: values you look up by name'], ['None', 'Python’s way to say “no value”']],
      },
      {
        id: 'dups', lang: 'python', title: 'Remove repeats', does: 'Esi was loaded twice. This keeps the first copy of each row.',
        code: py`unique = []
for c in customers:
    if c not in unique:
        unique.append(dict(c))        # a copy, so the raw list stays as it was

print(len(customers), "->", len(unique), "rows")`,
        lines: [['c not in unique', 'true if no identical row was kept already']],
      },
      {
        id: 'fix', lang: 'python', title: 'Fix the typo and the blank', does: 'An income of 95,000 a month is almost certainly 9,500 or less typed wrongly, but we can’t know. So we treat it as missing, and fill both gaps with the **median**, the middle value.',
        code: py`from statistics import median

for c in unique:
    if c["income"] > 20_000:
        c["income"] = None            # impossible, so treat as missing

for column in ["income", "age"]:
    known = [c[column] for c in unique if c[column] is not None]
    middle = median(known)
    for c in unique:
        if c[column] is None:
            c[column] = middle
            print(f"filled {c['name']}'s {column} with {middle}")`,
        lines: [['median(known)', 'the middle value; one huge number can’t drag it like an average'], ['is not None', 'skips the blanks when finding the middle'], ['20_000', 'a limit we chose; in a real project, ask someone who knows the data']],
      },
      {
        id: 'distance', lang: 'python', title: 'Who is most like Ama?', does: 'Ama is a student. Kofi is 22 and Adwoa is 67. The distance formula should pick Kofi. Run it and see.',
        code: py`from math import dist

def closest_to(name, points):
    others = [n for n in points if n != name]
    for n in others:
        print(f"  {n:6} {dist(points[name], points[n]):8.2f}")
    return min(others, key=lambda n: dist(points[name], points[n]))

raw_points = {c["name"]: (c["income"], c["age"]) for c in unique}
print("closest:", closest_to("Ama", raw_points))`,
        lines: [['dist(a, b)', 'straight-line distance between two points'], ['min(…, key=…)', 'the one with the smallest distance'], ['(c["income"], c["age"])', 'income is in thousands and age in tens, so income decides everything']],
      },
      {
        id: 'scale', lang: 'python', title: 'Put both columns on a fair scale', does: 'Min–max scaling squeezes every column into 0 to 1. Now a big age gap counts as much as a big income gap, and the answer changes.',
        code: py`def minmax(values):
    low, high = min(values), max(values)
    return [(v - low) / (high - low) for v in values]

names  = [c["name"] for c in unique]
income = minmax([c["income"] for c in unique])
age    = minmax([c["age"] for c in unique])

fair_points = dict(zip(names, zip(income, age)))
print("closest:", closest_to("Ama", fair_points))`,
        lines: [['v - low', 'the smallest value becomes 0'], ['/ (high - low)', 'the largest becomes 1'], ['zip(income, age)', 'pairs up each customer’s two scaled values']],
      },
    ],
    task: {
      lang: 'python', title: 'write the other common scaler', does: 'A **z-score** says how many standard deviations a value is from the mean. Finish `zscore` so it returns `(value - mean) / spread` for every value.',
      starter: py`from statistics import mean, pstdev

def zscore(values):
    m = mean(values)
    s = pstdev(values)
    return [v for v in values]        # fix this line

ages = zscore([c["age"] for c in unique])
print([round(a, 2) for a in ages])`,
      hint: 'It is the same shape as `minmax`: do some arithmetic on each `v` inside the list. The brackets around `v - m` matter.',
      solution: py`from statistics import mean, pstdev

def zscore(values):
    m = mean(values)
    s = pstdev(values)
    return [(v - m) / s for v in values]

ages = zscore([c["age"] for c in unique])
print([round(a, 2) for a in ages])`,
      done: 'Zero now means average, and Adwoa’s age stands out as the furthest from it.',
      check: `z = ns["zscore"]([2, 4, 6])
if [round(x, 2) for x in z] != [-1.22, 0, 1.22]: return f"zscore([2, 4, 6]) should give about [-1.22, 0, 1.22]. Yours gives {[round(x, 2) for x in z]}."
return True`,
    },
  },

  association: {
    intro: 'This program finds what sells together in twenty market baskets. It is Apriori written out in full, with no library.',
    cells: [
      {
        id: 'baskets', lang: 'python', title: 'Load the baskets', does: 'Each basket becomes a **set**, because the order of the shopping doesn’t matter.',
        code: py`lines = """Bread Milo Sugar Milk
Bread Milo Milk
Rice Tomato Sardines
Bread Milo Sugar
Rice Tomato
Bread Milk
Milo Sugar Milk
Rice Tomato Sugar
Bread Milo Sugar Milk
Rice Sardines
Bread Sugar
Bread Milo Milk
Rice Tomato Milk
Milo Milk
Bread Milo Sugar
Rice Tomato Sardines
Bread Rice
Bread Milo Milk Sugar
Tomato Rice Bread
Milk Sugar"""

baskets = [set(line.split()) for line in lines.splitlines()]
print(len(baskets), "baskets. The first:", sorted(baskets[0]))`,
        lines: [['line.split()', 'cuts a line into words'], ['set(…)', 'a collection with no order and no repeats']],
      },
      {
        id: 'support', lang: 'python', title: 'Support: how common is it?', does: 'Support is the share of baskets that contain **all** the items you name.',
        code: py`def support(items):
    hits = 0
    for basket in baskets:
        if items <= basket:
            hits += 1
    return hits / len(baskets)

print("Bread:        ", support({"Bread"}))
print("Bread + Milo: ", support({"Bread", "Milo"}))
print("Rice + Tomato:", support({"Rice", "Tomato"}))`,
        lines: [['items <= basket', 'true if every item is in the basket'], ['hits / len(baskets)', 'baskets that match, out of all baskets']],
      },
      {
        id: 'apriori', lang: 'python', title: 'Apriori: count level by level', does: 'First single items, then pairs, then threes. A group is only counted if **every smaller group inside it** was common. Watch how many are skipped.',
        code: py`from itertools import combinations

MIN_SUPPORT = 0.25

all_items = sorted(set().union(*baskets))
level = [frozenset([i]) for i in all_items if support({i}) >= MIN_SUPPORT]
frequent = list(level)
size = 1

while level:
    size += 1
    items = sorted(set().union(*level))
    possible = [frozenset(c) for c in combinations(items, size)]
    worth_counting = [c for c in possible
                      if all(frozenset(s) in level for s in combinations(c, size - 1))]
    level = [c for c in worth_counting if support(c) >= MIN_SUPPORT]
    frequent += level
    print(f"size {size}: {len(possible)} possible, {len(worth_counting)} counted, {len(level)} common")

print()
for group in frequent:
    if len(group) > 1:
        print(f"{support(group):.2f}", sorted(group))`,
        lines: [['MIN_SUPPORT = 0.25', 'common means in at least a quarter of baskets; try 0.15'], ['frozenset', 'a set that can’t change, so it can be stored and looked up'], ['combinations(items, size)', 'every way to choose that many items'], ['all(… in level …)', 'the Apriori rule: a rare part makes the whole rare'], ['while level', 'stops when no group is common any more']],
      },
      {
        id: 'confidence', lang: 'python', title: 'Confidence: how often is the rule right?', does: 'Of the baskets that have the first thing, how many also have the second? Direction matters: compare the first two lines.',
        code: py`def confidence(a, b):
    return support(a | b) / support(a)

print("Tomato -> Rice:", round(confidence({"Tomato"}, {"Rice"}), 2))
print("Rice -> Tomato:", round(confidence({"Rice"}, {"Tomato"}), 2))
print("Milo -> Bread: ", round(confidence({"Milo"}, {"Bread"}), 2))`,
        lines: [['a | b', 'both sets joined together'], ['/ support(a)', 'looks only at baskets that have a']],
      },
    ],
    task: {
      lang: 'python', title: 'write lift', does: 'Confidence can look high just because the second item is popular. **Lift** corrects that: divide the confidence of a → b by the support of b. Finish the function, and the loop will rank every pair.',
      starter: py`def lift(a, b):
    return 1        # fix this line

pairs = [sorted(g) for g in frequent if len(g) == 2]
ranked = sorted(pairs, key=lambda p: lift({p[0]}, {p[1]}), reverse=True)

for x, y in ranked:
    print(f"{lift({x}, {y}):.2f}  {x} + {y}")`,
      hint: 'You already have both parts: `confidence(a, b)` and `support(b)`.',
      solution: py`def lift(a, b):
    return confidence(a, b) / support(b)

pairs = [sorted(g) for g in frequent if len(g) == 2]
ranked = sorted(pairs, key=lambda p: lift({p[0]}, {p[1]}), reverse=True)

for x, y in ranked:
    print(f"{lift({x}, {y}):.2f}  {x} + {y}")`,
      done: 'Above 1 means they sell together more than chance would explain. Rice and tomato are far ahead of the rest.',
      check: `f, s = ns["lift"], ns["support"]
want = s({"Rice", "Tomato"}) / s({"Rice"}) / s({"Tomato"})
got = f({"Rice"}, {"Tomato"})
if abs(got - want) > 1e-6: return f"lift of rice and tomato should be {want:.2f}. Yours gives {got:.2f}."
return True`,
    },
  },

  trees: {
    intro: 'You will write a decision tree that learns from twelve past loans, then print the rules it found.',
    cells: [
      {
        id: 'data', lang: 'python', title: 'Load the past loans', does: 'Each row is a borrower: monthly income in thousands of cedis, years as a member, and what happened.',
        code: py`FEATURES = ["income", "years"]

train = [
    (2.0, 1, "default"), (1.5, 2, "default"), (3.0, 1, "default"), (3.2, 2, "default"),
    (2.5, 5, "repaid"),  (3.5, 6, "repaid"),  (1.8, 7, "repaid"),  (5.0, 1, "repaid"),
    (6.0, 3, "repaid"),  (7.0, 2, "repaid"),  (4.5, 8, "repaid"),  (6.5, 1, "default"),
]
print(len(train), "loans,", sum(r[2] == "default" for r in train), "defaulted")`,
        lines: [['(2.0, 1, "default")', 'GH₵ 2,000 a month, 1 year a member, did not repay']],
      },
      {
        id: 'gini', lang: 'python', title: 'Measure how mixed a group is', does: 'Gini is 0 when everyone in the group had the same result, and 0.5 when it is half and half.',
        code: py`def gini(rows):
    share = sum(r[2] == "repaid" for r in rows) / len(rows)
    return 1 - share**2 - (1 - share)**2

print("all repaid:   ", gini([(5, 1, "repaid"), (6, 3, "repaid")]))
print("half and half:", gini([(5, 1, "repaid"), (2, 1, "default")]))
print("all 12 loans: ", round(gini(train), 3))`,
        lines: [['share', 'the fraction who repaid'], ['1 - share**2 - …', 'the chance that two random picks from the group disagree']],
      },
      {
        id: 'split', lang: 'python', title: 'Find the best question', does: 'The program tries every possible yes/no question, like “income below 3.35?”, and keeps the one that leaves the two groups least mixed.',
        code: py`def best_split(rows):
    best = None
    for f in range(len(FEATURES)):
        values = sorted({r[f] for r in rows})
        for low, high in zip(values, values[1:]):
            cut = (low + high) / 2
            left  = [r for r in rows if r[f] < cut]
            right = [r for r in rows if r[f] >= cut]
            mixed = len(left) * gini(left) + len(right) * gini(right)
            mixed = mixed / len(rows)
            if best is None or mixed < best[0]:
                best = (mixed, f, cut, left, right)
    return best

mixed, f, cut, left, right = best_split(train)
print(f"best question: {FEATURES[f]} < {cut:.2f}?")
print(f"mixed before: {gini(train):.3f}   after: {mixed:.3f}")`,
        lines: [['for f in range(…)', 'tries income, then years'], ['(low + high) / 2', 'a cut halfway between two neighbouring values'], ['mixed', 'the average Gini of both sides; bigger sides count more'], ['mixed < best[0]', 'keeps the best question so far']],
      },
      {
        id: 'grow', lang: 'python', title: 'Grow the tree', does: 'Ask the best question, split, then do the same to each side. The function calls **itself**, and stops when a group is pure or the tree is deep enough.',
        code: py`def grow(rows, depth):
    answers = [r[2] for r in rows]
    if depth == 0 or len(set(answers)) == 1:
        return max(sorted(set(answers)), key=answers.count)
    _, f, cut, left, right = best_split(rows)
    return (f, cut, grow(left, depth - 1), grow(right, depth - 1))

def show_tree(node, indent=""):
    if isinstance(node, str):
        print(indent + "=> " + node)
        return
    f, cut, left, right = node
    print(f"{indent}if {FEATURES[f]} < {cut:.2f}:")
    show_tree(left, indent + "    ")
    print(f"{indent}else:")
    show_tree(right, indent + "    ")

tree = grow(train, depth=2)
show_tree(tree)`,
        lines: [['len(set(answers)) == 1', 'everyone here had the same result'], ['max(…, key=answers.count)', 'a leaf: the commonest answer'], ['grow(left, depth - 1)', 'the same job on a smaller group'], ['isinstance(node, str)', 'a leaf is just the word “repaid” or “default”']],
      },
      {
        id: 'sklearn', lang: 'python', title: 'The same thing with scikit-learn', optional: true, packages: ['scikit-learn'], sizeMB: 25,
        does: 'At work you would use a library. These few lines do what you just wrote. This cell is optional.',
        code: py`from sklearn.tree import DecisionTreeClassifier, export_text

X = [r[:2] for r in train]
y = [r[2] for r in train]

model = DecisionTreeClassifier(max_depth=2, random_state=0)
model.fit(X, y)

print(export_text(model, feature_names=FEATURES))
print(model.predict([[2.2, 6]]))`,
        lines: [['X', 'the inputs: income and years'], ['y', 'the answers to learn'], ['fit(X, y)', 'grows the tree'], ['predict(…)', 'answers for someone new']],
      },
    ],
    task: {
      lang: 'python', title: 'how deep should the tree be?', does: 'These six **test** borrowers were kept away from the training. Run the loop to see both accuracies, then set `best_depth` to the smallest depth with the best **test** accuracy.',
      starter: py`test = [(2.2, 1, "default"), (2.8, 6, "repaid"), (5.5, 2, "repaid"),
        (6.6, 1, "repaid"), (1.6, 1, "default"), (6.4, 1, "repaid")]

def predict(node, row):
    while not isinstance(node, str):
        f, cut, left, right = node
        node = left if row[f] < cut else right
    return node

def accuracy(node, rows):
    return sum(predict(node, r) == r[2] for r in rows) / len(rows)

for depth in range(1, 6):
    t = grow(train, depth)
    print(f"depth {depth}: train {accuracy(t, train):.0%}  test {accuracy(t, test):.0%}")

best_depth = 0        # your answer`,
      hint: 'Look for where the test column is highest. When train keeps rising but test falls, the tree has started to memorise.',
      solution: py`test = [(2.2, 1, "default"), (2.8, 6, "repaid"), (5.5, 2, "repaid"),
        (6.6, 1, "repaid"), (1.6, 1, "default"), (6.4, 1, "repaid")]

def predict(node, row):
    while not isinstance(node, str):
        f, cut, left, right = node
        node = left if row[f] < cut else right
    return node

def accuracy(node, rows):
    return sum(predict(node, r) == r[2] for r in rows) / len(rows)

for depth in range(1, 6):
    t = grow(train, depth)
    print(f"depth {depth}: train {accuracy(t, train):.0%}  test {accuracy(t, test):.0%}")

best_depth = 2`,
      done: 'At depth 2 the tree has the real pattern. Go deeper and it bends itself around one unlucky borrower, and new people pay for it. That is overfitting.',
      check: `d = ns.get("best_depth")
if d == 0: return "Read the table, then set best_depth."
if d != 2: return f"Depth {d} is not the smallest one with the best test accuracy. Compare the test column again."
return True`,
    },
  },

  evaluation: {
    intro: 'A model gave 20 transfers a fraud score. You will count its hits and mistakes, and see why accuracy alone is a trap.',
    cells: [
      {
        id: 'data', lang: 'python', title: 'Load the scores', does: 'Each pair is the model’s score and the truth: 1 means it really was fraud. Only 4 of the 20 were.',
        code: py`transfers = [
    (0.05, 0), (0.08, 0), (0.11, 0), (0.15, 0), (0.18, 0), (0.22, 0), (0.25, 0),
    (0.29, 0), (0.33, 0), (0.36, 0), (0.41, 0), (0.44, 1), (0.48, 0), (0.55, 0),
    (0.61, 0), (0.67, 1), (0.72, 0), (0.79, 1), (0.88, 0), (0.95, 1),
]
print(len(transfers), "transfers,", sum(truth for _, truth in transfers), "frauds")`,
        lines: [['(0.95, 1)', 'scored 0.95, and it was fraud'], ['sum(truth …)', 'adds the 1s, which counts the frauds']],
      },
      {
        id: 'confusion', lang: 'python', title: 'Count the four boxes', does: 'Everything at or above the threshold is blocked. Each transfer then falls into one of four boxes.',
        code: py`def confusion(threshold):
    tp = fp = fn = tn = 0
    for score, truth in transfers:
        blocked = score >= threshold
        if blocked and truth:       tp += 1    # caught a fraud
        elif blocked and not truth: fp += 1    # blocked an honest person
        elif truth:                 fn += 1    # missed a fraud
        else:                       tn += 1    # let an honest person through
    return tp, fp, fn, tn

tp, fp, fn, tn = confusion(0.5)
print("caught:", tp, " wrongly blocked:", fp, " missed:", fn, " correctly passed:", tn)`,
        lines: [['score >= threshold', 'turns a score into a yes/no decision'], ['tp, fp, fn, tn', 'true positive, false positive, false negative, true negative']],
      },
      {
        id: 'metrics', lang: 'python', title: 'Precision and recall', does: 'Precision asks: of those we blocked, how many were fraud? Recall asks: of the frauds, how many did we catch?',
        code: py`def metrics(threshold):
    tp, fp, fn, tn = confusion(threshold)
    accuracy  = (tp + tn) / len(transfers)
    precision = tp / (tp + fp) if tp + fp else 0
    recall    = tp / (tp + fn)
    return accuracy, precision, recall

print("threshold  accuracy  precision  recall")
for t in [0.4, 0.5, 0.7, 0.9]:
    a, p, r = metrics(t)
    print(f"{t:9} {a:9.2f} {p:10.2f} {r:7.2f}")`,
        lines: [['tp / (tp + fp)', 'right blocks out of all blocks'], ['tp / (tp + fn)', 'caught frauds out of all frauds'], ['if tp + fp else 0', 'avoids dividing by zero when nothing is blocked']],
      },
      {
        id: 'lazy', lang: 'python', title: 'The lazy model', does: 'Set the threshold so high that **nothing** is ever blocked. Look at its accuracy, then at its recall.',
        code: py`a, p, r = metrics(1.01)
print(f"accuracy {a:.0%}, recall {r:.0%}")
print("It is right most of the time and catches nobody.")`,
      },
    ],
    task: {
      lang: 'python', title: 'choose the threshold', does: 'The bank says: catch **at least 75%** of the frauds, and block as few honest people as you can. Finish the `if` so the loop finds the best threshold.',
      starter: py`best = None
for i in range(1, 100):
    t = i / 100
    accuracy, precision, recall = metrics(t)
    if False:                                   # fix this condition
        if best is None or precision > best[1]:
            best = (t, precision, recall)

print("best (threshold, precision, recall):", best)`,
      hint: 'The bank’s rule is about recall. Write it as a comparison with `0.75`.',
      solution: py`best = None
for i in range(1, 100):
    t = i / 100
    accuracy, precision, recall = metrics(t)
    if recall >= 0.75:
        if best is None or precision > best[1]:
            best = (t, precision, recall)

print("best (threshold, precision, recall):", best)`,
      done: 'That catches 3 of the 4 frauds, and 3 of every 5 blocks are right. Whether that is good enough is for the bank to decide, not the formula.',
      check: `b = ns.get("best")
if not b: return "best is still empty, so the condition was never true."
if b[2] < 0.75: return f"This threshold only catches {b[2]:.0%} of the frauds. The bank wants at least 75%."
if round(b[1], 2) != 0.6: return f"Precision {b[1]:.2f} can be beaten while still catching 75%. Did you leave out any thresholds that qualify?"
return True`,
    },
  },

  clustering: {
    intro: 'This is k-means written out in full. It groups nine shop customers without being told what the groups are.',
    cells: [
      {
        id: 'data', lang: 'python', title: 'Load the customers', does: 'Each point is a customer: visits per month, and average spend in tens of cedis. No labels, just numbers.',
        code: py`customers = [
    (14, 2), (12, 3), (13, 1),       # often, small baskets
    (2, 14), (3, 12), (1, 13),       # rarely, big baskets
    (8, 8),  (7, 9),  (9, 7),        # in between
]
print(len(customers), "customers")`,
        lines: [['(14, 2)', '14 visits a month, about GH₵ 20 each time']],
      },
      {
        id: 'assign', lang: 'python', title: 'Step A: join the nearest centre', does: 'Start with three customers as centres. Everyone joins whichever centre is closest.',
        code: py`from math import dist

def assign(points, centres):
    groups = [[] for _ in centres]
    for p in points:
        distances = [dist(p, c) for c in centres]
        groups[distances.index(min(distances))].append(p)
    return groups

centres = [customers[0], customers[1], customers[3]]
for c, g in zip(centres, assign(customers, centres)):
    print("centre", c, "->", g)`,
        lines: [['dist(p, c)', 'straight-line distance from customer to centre'], ['distances.index(min(distances))', 'the position of the smallest distance'], ['[[] for _ in centres]', 'one empty list per centre']],
      },
      {
        id: 'move', lang: 'python', title: 'Step B: move the centres', does: 'Each centre moves to the **average** of the customers who joined it.',
        code: py`def average(group):
    return (sum(p[0] for p in group) / len(group),
            sum(p[1] for p in group) / len(group))

groups = assign(customers, centres)
centres = [average(g) for g in groups]
print([(round(x, 1), round(y, 1)) for x, y in centres])`,
        lines: [['sum(p[0] …) / len(group)', 'the average number of visits'], ['p[1]', 'the same for spend']],
      },
      {
        id: 'kmeans', lang: 'python', title: 'Repeat until nothing moves', does: 'That is the whole algorithm: A, B, A, B, until the centres stop. The error at the end adds up how far customers are from their centres (squared).',
        code: py`import random

def kmeans(points, k, seed=0):
    centres = random.Random(seed).sample(points, k)
    while True:
        groups = assign(points, centres)
        new = [average(g) for g in groups]
        if new == centres:
            break
        centres = new
    error = sum(dist(p, c) ** 2 for c, g in zip(centres, groups) for p in g)
    return groups, error

def best_of(points, k, tries=20):
    return min((kmeans(points, k, seed) for seed in range(tries)), key=lambda result: result[1])

groups, error = best_of(customers, 3)
for g in groups:
    print(g)
print("error:", round(error, 1))`,
        lines: [['.sample(points, k)', 'picks k random customers as the first centres'], ['if new == centres', 'nothing moved, so we are finished'], ['best_of(…, tries=20)', 'k-means can get stuck, so start 20 times and keep the best']],
      },
      {
        id: 'moons', lang: 'python', title: 'Where k-means fails, with scikit-learn', optional: true, packages: ['scikit-learn'], sizeMB: 25,
        does: 'Two curved groups that wrap around each other. The score is 1.0 for a perfect match and about 0 for guessing. This cell is optional.',
        code: py`from sklearn.datasets import make_moons
from sklearn.cluster import KMeans, DBSCAN
from sklearn.metrics import adjusted_rand_score

X, truth = make_moons(n_samples=200, noise=0.05, random_state=0)

km = KMeans(n_clusters=2, n_init=10, random_state=0).fit_predict(X)
db = DBSCAN(eps=0.3).fit_predict(X)

print("k-means:", round(adjusted_rand_score(truth, km), 2))
print("DBSCAN: ", round(adjusted_rand_score(truth, db), 2))`,
        lines: [['make_moons', 'makes two crescent shapes, with the true groups'], ['eps=0.3', 'DBSCAN’s radius: how close counts as a neighbour; try 0.05'], ['fit_predict(X)', 'runs the clustering and gives each point a group number']],
      },
    ],
    task: {
      lang: 'python', title: 'how many groups are there?', does: 'Fill `errors` with the error for each k from 1 to 5. Then find the **elbow**, where adding a group stops helping much, and set `best_k`.',
      starter: py`errors = {}
for k in range(1, 6):
    errors[k] = 0                 # fix: the error from best_of(customers, k)

for k, e in errors.items():
    print(k, round(e, 1), "#" * round(e / 8))

best_k = 0                        # your answer`,
      hint: '`best_of` returns two things: groups and error. Write `groups, errors[k] = best_of(customers, k)`.',
      solution: py`errors = {}
for k in range(1, 6):
    groups, errors[k] = best_of(customers, k)

for k, e in errors.items():
    print(k, round(e, 1), "#" * round(e / 8))

best_k = 3`,
      done: 'The error falls steeply up to 3 and barely moves after. It never stops falling completely, which is why you look for the bend and not the lowest number.',
      check: `e = ns["errors"]
if not e.get(1): return "errors is still all zeros. Store the error that best_of returns."
if ns["best_k"] == 0: return "The errors are right. Now read the bars and set best_k."
if ns["best_k"] != 3: return "Look for the last k that made the bar much shorter."
return True`,
    },
  },

  outliers: {
    intro: 'You will hunt for two strange mobile money transfers. The simple method finds one of them and misses the other.',
    cells: [
      {
        id: 'data', lang: 'python', title: 'Load the transfers', does: 'Each one is an hour of the day and an amount in cedis. Two don’t belong. One has a strange amount; the other has a strange hour.',
        code: py`transfers = [
    (9, 50),   (10, 120), (10, 80),  (11, 200), (11, 60),  (12, 150), (12, 90),
    (13, 220), (13, 70),  (14, 180), (14, 110), (15, 240), (15, 95),  (16, 130),
    (16, 60),  (17, 210), (17, 85),  (18, 160), (18, 100), (19, 140),
    (14, 4800),
    (3, 170),
]
print(len(transfers), "transfers")`,
        lines: [['(14, 4800)', '2 pm, GH₵ 4,800']],
      },
      {
        id: 'zscore', lang: 'python', title: 'Flag strange amounts', does: 'A z-score counts how many standard deviations a value is from the average. Anything beyond 3 is flagged.',
        code: py`from statistics import mean, pstdev

def zscores(values):
    m, s = mean(values), pstdev(values)
    return [(v - m) / s for v in values]

amount_z = zscores([amount for hour, amount in transfers])

for t, z in zip(transfers, amount_z):
    if abs(z) > 3:
        print("flagged", t, "z =", round(z, 1))`,
        lines: [['(v - m) / s', 'distance from the average, in standard deviations'], ['abs(z) > 3', 'far away in either direction']],
      },
      {
        id: 'neighbours', lang: 'python', title: 'Flag lonely points', does: 'The 3 am transfer has a normal amount, so the last cell missed it. This one looks at hour and amount **together** and measures how far each point is from its third-nearest neighbour.',
        code: py`from math import dist, log10

points = [(hour / 24, log10(amount) / 4) for hour, amount in transfers]

def loneliness(p):
    distances = sorted(dist(p, q) for q in points)
    return distances[3]              # [0] is the point itself

ranked = sorted(zip(transfers, points), key=lambda tp: loneliness(tp[1]), reverse=True)

for t, p in ranked[:5]:
    print(t, round(loneliness(p), 3))`,
        lines: [['hour / 24, log10(amount) / 4', 'puts both on a similar 0 to 1 scale'], ['log10(amount)', '10, 100 and 1,000 become 1, 2 and 3'], ['ranked[:5]', 'the five loneliest: a list for a person to check']],
      },
      {
        id: 'iforest', lang: 'python', title: 'Isolation Forest with scikit-learn', optional: true, packages: ['scikit-learn'], sizeMB: 25,
        does: 'This is the method from the lab: odd points are easy to cut off with random cuts. Lower scores are stranger. This cell is optional.',
        code: py`from sklearn.ensemble import IsolationForest

model = IsolationForest(n_estimators=200, random_state=0).fit(transfers)
scores = model.score_samples(transfers)

for score, t in sorted(zip(scores, transfers))[:5]:
    print(round(score, 2), t)`,
        lines: [['n_estimators=200', 'builds 200 random trees'], ['score_samples', 'how normal each point looks']],
      },
    ],
    task: {
      lang: 'python', title: 'catch both with z-scores', does: 'Flag a transfer if its amount **or its hour** is more than 2.5 standard deviations from average. `flagged` should end up with exactly the two strange ones.',
      starter: py`hour_z = zscores([hour for hour, amount in transfers])

flagged = []
for t, az, hz in zip(transfers, amount_z, hour_z):
    if abs(az) > 2.5:                 # change this line
        flagged.append(t)

print(flagged)`,
      hint: 'Python joins two conditions with the word `or`. The second one is about `hz`.',
      solution: py`hour_z = zscores([hour for hour, amount in transfers])

flagged = []
for t, az, hz in zip(transfers, amount_z, hour_z):
    if abs(az) > 2.5 or abs(hz) > 2.5:
        flagged.append(t)

print(flagged)`,
      done: 'Both caught. They are suspects, not criminals: someone may simply have needed money at 3 am, so a person should check.',
      check: `f = set(ns["flagged"])
if (3, 170) not in f: return "The 3 am transfer is still missing. Look at hz as well."
if (14, 4800) not in f: return "You lost the GH₵ 4,800 transfer. Use or, not and."
if len(f) != 2: return f"You flagged {len(f)} transfers. Only two are strange, so keep the limit at 2.5."
return True`,
    },
  },

  privacy: {
    intro: 'You will attack an “anonymous” hospital table, then protect it, and measure how safe it became.',
    cells: [
      {
        id: 'data', lang: 'python', title: 'Load the table', does: 'The names are gone. What’s left is age, town, gender and diagnosis. These patients are invented.',
        code: py`patients = [
    (34, "Cape Coast", "F", "Malaria"),  (37, "Elmina", "F", "Diabetes"),
    (31, "Cape Coast", "M", "Malaria"),  (39, "Winneba", "M", "Hypertension"),
    (23, "Kumasi", "F", "Asthma"),       (27, "Obuasi", "F", "Malaria"),
    (22, "Kumasi", "M", "Typhoid"),      (28, "Ejisu", "M", "Malaria"),
    (45, "Accra", "F", "Hypertension"),  (48, "Tema", "M", "Diabetes"),
    (41, "Accra", "M", "Asthma"),        (44, "Madina", "F", "Hypertension"),
]
print(len(patients), "patients, no names")`,
      },
      {
        id: 'attack', lang: 'python', title: 'Find Ama anyway', does: 'A neighbour knows Ama is a 34-year-old woman from Cape Coast. That is enough.',
        code: py`matches = [p for p in patients if p[:3] == (34, "Cape Coast", "F")]

print(len(matches), "match")
print("Ama's diagnosis:", matches[0][3])`,
        lines: [['p[:3]', 'the first three values: age, town, gender'], ['1 match', 'nobody else looks like her, so she is exposed']],
      },
      {
        id: 'k', lang: 'python', title: 'Measure how safe the table is', does: 'Group the people who look identical. The smallest group’s size is **k**. If k is 1, somebody can be singled out.',
        code: py`from collections import Counter

def k_of(rows):
    crowds = Counter(r[:-1] for r in rows)
    return min(crowds.values())

print("k =", k_of(patients))`,
        lines: [['r[:-1]', 'everything except the diagnosis'], ['Counter(…)', 'counts how many times each combination appears'], ['min(…)', 'a table is only as safe as its smallest crowd']],
      },
      {
        id: 'generalise', lang: 'python', title: 'Blur the details', does: 'Swap exact ages for ten-year bands and towns for regions. The table stays useful, and people start to look alike.',
        code: py`REGION = {"Cape Coast": "Central", "Elmina": "Central", "Winneba": "Central",
          "Kumasi": "Ashanti", "Obuasi": "Ashanti", "Ejisu": "Ashanti",
          "Accra": "Greater Accra", "Tema": "Greater Accra", "Madina": "Greater Accra"}

def band(age):
    start = age // 10 * 10
    return f"{start}-{start + 9}"

safer = [(band(age), REGION[town], gender, illness) for age, town, gender, illness in patients]

for row in safer[:4]:
    print(row)
print("k =", k_of(safer))`,
        lines: [['age // 10 * 10', 'rounds 34 down to 30'], ['REGION[town]', 'looks up the region a town is in']],
      },
      {
        id: 'noise', lang: 'python', title: 'Answer with noise', does: 'Differential privacy takes another route: don’t share rows at all, only **slightly wrong totals**. That makes it hard to tell from the answer whether Ama is in the data at all.',
        code: py`import random

rng = random.Random(1)

def noisy_count(true_count, epsilon):
    noise = rng.expovariate(epsilon) - rng.expovariate(epsilon)     # Laplace noise
    return true_count + noise

malaria = sum(p[3] == "Malaria" for p in patients)
print("true count:", malaria)
print("strong privacy:", [round(noisy_count(malaria, 0.5), 1) for _ in range(5)])
print("weak privacy:  ", [round(noisy_count(malaria, 5), 1) for _ in range(5)])`,
        lines: [['epsilon', 'the privacy setting: smaller means more noise and more privacy'], ['expovariate(…) - expovariate(…)', 'the difference of two such draws gives Laplace noise']],
      },
    ],
    task: {
      lang: 'python', title: 'reach k = 4', does: 'The hospital’s rule is that everyone must be hidden among **at least 4** people. Blur one more column until `k_of(shared)` is 4.',
      starter: py`shared = [(a, r, gender, illness) for a, r, gender, illness in safer]

print(shared[0])
print("k =", k_of(shared))`,
      hint: 'Age band and region already match within each group. Which column still splits each group in two? Replace it with `"*"`.',
      solution: py`shared = [(a, r, "*", illness) for a, r, gender, illness in safer]

print(shared[0])
print("k =", k_of(shared))`,
      done: 'Now the neighbour finds four people and can’t tell which is Ama. The price is that researchers can no longer compare women and men.',
      check: `s = ns["shared"]
if len(s) != 12: return "Keep all 12 patients. Deleting people is not the way here."
if [r[-1] for r in s] != [p[-1] for p in ns["patients"]]: return "Leave the diagnosis as it is. The researchers need it."
k = ns["k_of"](s)
if k < 4: return f"k is {k}. Someone is still in a crowd of only {k}."
if len({r[:-1] for r in s}) == 1: return "Safe, but you blurred everything, so the table is nearly useless. Hide only one column."
return True`,
    },
  },
};
