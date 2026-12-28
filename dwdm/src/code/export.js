// Turn a module's cells into one ordinary Python file that runs on a laptop.
const SHOW = `import sqlite3

db = sqlite3.connect(":memory:")


def show(sql):
    """Run each SQL statement and print any table it returns."""
    buf = ""
    for line in sql.splitlines():
        buf += line + "\\n"
        if not sqlite3.complete_statement(buf):
            continue
        cur = db.execute(buf)
        if cur.description:
            print(" | ".join(d[0] for d in cur.description))
            for row in cur:
                print(" | ".join(str(v) for v in row))
            print()
        buf = ""
`;

const comment = (s) => s.replace(/\*\*|==|`|\[\[|\]\]/g, '').split('\n').map((l) => `# ${l}`).join('\n');

export function toPython(m, cells) {
  const pkgs = [...new Set(cells.flatMap((c) => c.packages || []))];
  const parts = [`# Module ${m.n}: ${m.title}\n# Run with:  python3 ${m.n}-${m.id}.py${pkgs.length ? `\n# Needs:     pip install ${pkgs.join(' ')}` : ''}`];
  if (cells.some((c) => c.lang === 'sql' || /\bdb\./.test(c.code))) parts.push(SHOW);
  cells.forEach((c, i) => {
    const body = c.lang === 'sql' ? `show("""\n${c.code.trim().replace(/\\/g, '\\\\')}\n""")` : c.code.trim();
    parts.push(`# ── ${i + 1}. ${comment(c.title).slice(2)}\n${comment(c.does)}\n${body}`);
  });
  return `${parts.join('\n\n')}\n`;
}
