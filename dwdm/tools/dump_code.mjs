// Prints every program as JSON, for tools/check_code.py.
import { CODE } from '../src/data/code.js';
import { MODULES } from '../src/data/course.js';
import { toPython } from '../src/code/export.js';

process.stdout.write(JSON.stringify(MODULES.map((m) => ({
  id: m.id, ...CODE[m.id],
  file: toPython(m, [...CODE[m.id].cells, { ...CODE[m.id].task, code: CODE[m.id].task.solution }]),
}))));
