"""Runs every Code it program the way the browser does.

    python3 tools/check_code.py [-v] [module-id ...]

Each cell must run, each starter must not pass its check, each solution must pass, and the
downloadable .py file must run by itself. Cells that need a package you don't have are skipped here;
tools/check-code-browser.mjs runs those in real Pyodide.
"""
import importlib.util, json, pathlib, subprocess, sys, tempfile

HERE = pathlib.Path(__file__).resolve().parent
scope = {}
exec((HERE.parent / "src/code/runtime.py").read_text(), scope)
run, reset = scope["run_cell"], scope["reset"]
verbose = "-v" in sys.argv
only = [a for a in sys.argv[1:] if a != "-v"]
IMPORT = {"scikit-learn": "sklearn"}
missing = lambda c: [p for p in c.get("packages", []) if not importlib.util.find_spec(IMPORT.get(p, p))]
problems = 0


def bad(where, what):
    global problems
    problems += 1
    print(f"  PROBLEM {where}: {what}")


for m in json.loads(subprocess.check_output(["node", HERE / "dump_code.mjs"])):
    if only and m["id"] not in only:
        continue
    print(m["id"])
    task = m["task"]
    for attempt in ("starter", "solution"):
        reset()
        for c in m["cells"]:
            if missing(c):
                if attempt == "starter":
                    print(f"  skipped {c['id']} (needs {', '.join(missing(c))})")
                continue
            r = json.loads(run(c["lang"], c["code"]))
            if attempt == "starter":
                if r["error"]:
                    bad(c["id"], r["error"])
                if verbose:
                    print(f"--- {c['id']}\n{r['out']}", *(json.dumps(t["rows"], ensure_ascii=False) for t in r["tables"]), sep="\n")
        r = json.loads(run(task["lang"], task[attempt], task["check"]))
        if verbose:
            print(f"--- task {attempt}\n{r['out']}", *(json.dumps(t["rows"]) for t in r["tables"]), r["error"], r["verdict"], sep="\n")
        passed = bool(r["verdict"] and r["verdict"]["ok"])
        if passed != (attempt == "solution"):
            bad(f"task {attempt}", r["error"] or r["verdict"])
    if not any(missing(c) for c in m["cells"]):
        with tempfile.NamedTemporaryFile("w", suffix=".py") as f:
            f.write(m["file"])
            f.flush()
            p = subprocess.run([sys.executable, f.name], capture_output=True, text=True)
            if p.returncode:
                bad("download", p.stderr.strip().splitlines()[-1])

print("problems:", problems)
sys.exit(bool(problems))
