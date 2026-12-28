"""Runs a lesson's cells. Loaded by worker.js in the browser and by tools/check_code.py on a laptop."""
import contextlib, io, json, sqlite3, traceback, warnings

warnings.filterwarnings("ignore", module="threadpoolctl")  # noise from scikit-learn inside the browser

CELL = "<your code>"
state = {}


class Out(io.StringIO):
    """Printed text, cut off before a runaway loop can fill the page."""
    LIMIT = 20000

    def write(self, s):
        room = self.LIMIT - self.tell()
        if room > 0:
            super().write(s if len(s) <= room else s[:room] + "\n… output cut here")
        return len(s)


def reset():
    db = sqlite3.connect(":memory:")
    state.clear()
    state.update(ns={"__name__": "__main__", "db": db}, db=db, out="", tables=[])


def explain(err):
    """The error, with the line of the student's own code it came from."""
    if isinstance(err, SyntaxError) and err.filename == CELL:
        return {"line": err.lineno, "text": f"{type(err).__name__}: {err.msg}"}
    lines = [f.lineno for f in traceback.extract_tb(err.__traceback__) if f.filename == CELL]
    return {"line": lines[-1] if lines else None, "text": f"{type(err).__name__}: {err}"}


def run_python(code):
    exec(compile(code, CELL, "exec"), state["ns"])


def statements(sql):
    """Yield each complete statement with the line it starts on."""
    buf, start = "", 1
    for n, line in enumerate(sql.splitlines(), 1):
        if not buf.strip():
            buf, start = "", n
        buf += line + "\n"
        if sqlite3.complete_statement(buf):
            yield start, buf
            buf = ""
    if any(l.strip() and not l.strip().startswith("--") for l in buf.splitlines()):
        yield start, buf


def run_sql(code):
    for line, stmt in statements(code):
        try:
            cur = state["db"].execute(stmt)
        except (sqlite3.Error, sqlite3.Warning) as err:
            err.sql_line = line
            raise
        if cur.description:
            rows = [list(r) for r in cur.fetchmany(201)]
            state["tables"].append({"cols": [d[0] for d in cur.description], "rows": rows[:200], "more": len(rows) > 200})
        elif cur.rowcount > 0:
            print(f"{cur.rowcount} row{'s' if cur.rowcount != 1 else ''} changed")
    state["db"].commit()


def run_cell(lang, code, check=""):
    """Run one cell. Returns JSON: printed text, result tables, error, and the exercise verdict."""
    out, error, verdict = Out(), None, None
    state["tables"] = []
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
        try:
            (run_sql if lang == "sql" else run_python)(code)
        except BaseException as err:  # includes SystemExit: a cell must never end the session
            error = explain(err)
            if hasattr(err, "sql_line"):
                error["line"] = err.sql_line
    if check and not error:
        verdict = judge(check, out.getvalue(), code)
    return json.dumps({"out": out.getvalue(), "tables": state["tables"], "error": error, "verdict": verdict}, default=str)


def judge(check, out, code):
    """`check` is the body of a function that returns True, or a hint about what is still wrong."""
    last = state["tables"][-1] if state["tables"] else {"cols": [], "rows": []}
    scope = {}
    body = "\n".join("    " + l for l in check.strip().splitlines())
    exec(f"def check(ns, out, rows, cols, code):\n{body}\n", scope)
    try:
        got = scope["check"](state["ns"], out, last["rows"], last["cols"], code)
    except Exception as err:
        got = f"The checker could not read your result ({type(err).__name__}: {err})."
    return {"ok": got is True, "text": "" if got is True else str(got or "Not yet. Read the task again.")}
