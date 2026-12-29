import fs from 'node:fs';
import path from 'node:path';

/**
 * Lightweight QA result recorder shared by data validation, E2E and platform audits.
 * Statuses: PASS | FAIL | WARN | PENDING | INFO
 */
export class Recorder {
  constructor(suite, { log = true } = {}) {
    this.suite = suite;
    this.results = [];
    this.startedAt = new Date().toISOString();
    this.log = log;
    this.currentSection = '';
  }

  section(name) {
    this.currentSection = name;
    if (this.log) console.log(`\n=== ${name} ===`);
  }

  _add(status, name, detail, extra = {}) {
    const rec = {
      status,
      section: this.currentSection,
      name,
      detail: detail === undefined || detail === null ? '' : String(detail),
      ...extra,
    };
    this.results.push(rec);
    if (this.log) {
      const line = `[${status}] ${name}${rec.detail ? ` — ${rec.detail}` : ''}`;
      if (status === 'FAIL') console.error(line);
      else console.log(line);
    }
    return rec;
  }

  pass(name, detail, extra) {
    return this._add('PASS', name, detail, extra);
  }

  fail(name, detail, extra) {
    return this._add('FAIL', name, detail, extra);
  }

  warn(name, detail, extra) {
    return this._add('WARN', name, detail, extra);
  }

  pending(name, detail, extra) {
    return this._add('PENDING', name, detail, extra);
  }

  info(name, detail, extra) {
    return this._add('INFO', name, detail, extra);
  }

  check(cond, name, failDetail, passDetail = '', extra) {
    return cond ? this.pass(name, passDetail, extra) : this.fail(name, failDetail, extra);
  }

  assert(cond, name, failDetail, passDetail = '', extra) {
    if (!cond) throw new AssertionError(`${name}: ${failDetail}`);
    return this.pass(name, passDetail, extra);
  }

  summary() {
    const counts = { PASS: 0, FAIL: 0, WARN: 0, PENDING: 0, INFO: 0 };
    for (const r of this.results) counts[r.status] = (counts[r.status] || 0) + 1;
    return counts;
  }

  toJSON() {
    return {
      suite: this.suite,
      startedAt: this.startedAt,
      finishedAt: new Date().toISOString(),
      summary: this.summary(),
      results: this.results,
    };
  }

  write(dirOrFile) {
    const file = dirOrFile.endsWith('.json')
      ? dirOrFile
      : path.join(dirOrFile, `${this.suite}.json`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(this.toJSON(), null, 2), 'utf8');
    return file;
  }

  printSummary() {
    const s = this.summary();
    console.log(
      `\n[SUMMARY] ${this.suite}: PASS=${s.PASS} FAIL=${s.FAIL} WARN=${s.WARN} PENDING=${s.PENDING} INFO=${s.INFO}`
    );
  }

  exitCode() {
    return this.summary().FAIL > 0 ? 1 : 0;
  }
}

export class AssertionError extends Error {}

export function writeMarkdownReport(file, sections) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const lines = [];
  for (const sec of sections) {
    lines.push(`# ${sec.title}`, '');
    if (sec.meta) {
      for (const [k, v] of Object.entries(sec.meta)) lines.push(`- ${k}: ${v}`);
      lines.push('');
    }
    if (sec.summary) {
      const s = sec.summary;
      lines.push(`**Summary**: PASS ${s.PASS} / FAIL ${s.FAIL} / WARN ${s.WARN} / PENDING ${s.PENDING} / INFO ${s.INFO}`, '');
    }
    if (sec.body) {
      lines.push(sec.body, '');
    }
  }
  fs.writeFileSync(file, lines.join('\n'), 'utf8');
}
