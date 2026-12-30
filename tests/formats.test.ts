import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseTomlFile } from "../packages/toml/src/loader.ts";
import { parseYamlFile } from "../packages/yaml/src/loader.ts";
import { parseJson5File } from "../packages/json5/src/loader.ts";
import { parseJsoncFile } from "../packages/jsonc/src/loader.ts";
import { envModule, parseEnvFile } from "../packages/env/src/loader.ts";
import { parseCsvFile, parseTsvFile } from "../packages/csv/src/loader.ts";
import { parseMarkdownFile } from "../packages/md/src/loader.ts";
import { ownerOf } from "../packages/core/src/universal.ts";
import { loaders } from "../src/plugin.ts";
import { ROOT } from "./helpers.ts";

/** The format of a path: the short name of the package whose loader claims it, as Motherload routes it. */
const formatOf = (path: string) => ownerOf(loaders, path)?.name.replace("@motherload/", "");

const value = (parsed: ReturnType<typeof parseTomlFile>) => {
  if (!parsed.ok) assert.fail(JSON.stringify(parsed.problems));
  return parsed.value as any;
};

test("formats are chosen by the longest suffix", () => {
  // Motherload reads no schema: a `.schema.jsonc` or `.schema.json5` file is data, unless another loader claims the longer suffix.
  assert.equal(formatOf("/a/user.schema.jsonc"), "jsonc");
  assert.equal(formatOf("/a/user.schema.json5"), "json5");
  assert.equal(formatOf("/a/b.toml"), "toml");
  assert.equal(formatOf("/a/b.yml"), "yaml");
  assert.equal(formatOf("/a/b.json5"), "json5");
  assert.equal(formatOf("/a/b.jsonc"), "jsonc");
  assert.equal(formatOf("/a/.env"), "env");
  assert.equal(formatOf("/a/.env.local"), "env");
  assert.equal(formatOf("/a/prod.env"), "env");
  assert.equal(formatOf("/a/users.csv"), "csv");
  assert.equal(formatOf("/a/scores.tsv"), "csv");
  assert.equal(formatOf("/a/notes.txt"), "txt");
  assert.equal(formatOf("/a/post.md"), "md");
  assert.equal(formatOf("/a/page.mdx"), undefined);
  assert.equal(formatOf("/a/b.json"), undefined);
  assert.equal(formatOf("/a/b.ini"), undefined);
  // A `.env.<name>` file is claimed by name only, so a longer suffix another format reads wins.
  assert.equal(formatOf("/a/.env.toml"), "toml");
});

test("TOML: offset date-times are Dates, local ones their ISO text, large integers bigints", () => {
  const v = value(parseTomlFile("a = 1979-05-27T07:32:00-08:00\nb = 1979-05-27T07:32:00\nc = 1979-05-27\nd = 07:32:00\nbig = 9007199254740993\nsmall = 1\nf = nan"));
  assert.ok(v.a instanceof Date);
  assert.equal(v.a.toISOString(), "1979-05-27T15:32:00.000Z");
  assert.equal(v.b, "1979-05-27T07:32:00.000");
  assert.equal(v.c, "1979-05-27");
  assert.equal(v.d, "07:32:00.000");
  assert.equal(v.big, 9007199254740993n);
  assert.equal(v.small, 1);
  assert.ok(Number.isNaN(v.f));
});

test("TOML: an error is placed at its line and column", () => {
  const source = "a = 1\nb = nope\n";
  const parsed = parseTomlFile(source);
  assert.ok(!parsed.ok);
  assert.equal(parsed.problems[0]!.start, source.indexOf("nope"));
});

test("YAML: merge keys, YAML 1.2 scalars, several documents, an empty file", () => {
  assert.deepEqual(value(parseYamlFile("base: &b {x: 1}\nm:\n  <<: *b\n  y: 2\nflag: yes\n")), { base: { x: 1 }, m: { x: 1, y: 2 }, flag: "yes" });
  assert.deepEqual(value(parseYamlFile("a: 1\n---\nb: 2\n")), [{ a: 1 }, { b: 2 }]);
  assert.equal(value(parseYamlFile("")), null);
});

test("YAML: a duplicate key is an error at the key", () => {
  const source = "a: 1\na: 2\n";
  const parsed = parseYamlFile(source);
  assert.ok(!parsed.ok);
  assert.equal(parsed.problems[0]!.start, 5);
});

test("YAML: an alias with no anchor before it is an error at the alias", () => {
  const source = "a: 1\nb: *nope\n";
  const parsed = parseYamlFile(source);
  assert(!parsed.ok);
  assert.deepEqual(parsed.problems.map((p) => [p.message, source.slice(p.start, p.start + p.length)]), [["The alias *nope has no anchor before it.", "*nope"]]);
});

test("YAML: an alias inside the value it names is refused with its path", () => {
  const parsed = parseYamlFile("a: &a [1, *a]\n");
  assert(!parsed.ok);
  assert.equal(parsed.problems[0]!.message, "A value inside itself cannot be carried by a module at a.1.");
  // The same value twice is not circular.
  assert.deepEqual(value(parseYamlFile("a: &a [1]\nb: [*a, *a]\n")), { a: [1], b: [[1], [1]] });
});

test("YAML: what yaml refuses after parsing is a problem in its document", () => {
  const merge = parseYamlFile("a: 1\n---\n<<: 5\n");
  assert(!merge.ok);
  assert.deepEqual([merge.problems[0]!.message, merge.problems[0]!.start], ["Merge sources must be maps or map aliases", 9]);
  const many = parseYamlFile(`base: &b {x: 1}\n${Array.from({ length: 150 }, (_, i) => `k${i}: *b\n`).join("")}`);
  assert(!many.ok);
  assert.match(many.problems[0]!.message, /^Excessive alias count/);
});

test("JSON5: its extensions, and an error at its place", () => {
  assert.deepEqual(value(parseJson5File("{a: 'x', b: 0x10, c: [1,],}")), { a: "x", b: 16, c: [1] });
  const parsed = parseJson5File("{a: 1,\n b: ?}");
  assert.ok(!parsed.ok);
  assert.equal(parsed.problems[0]!.start, 11);
});

test("JSONC: comments and trailing commas; a __proto__ key is kept as a property", () => {
  const v = value(parseJsoncFile('{\n // c\n "__proto__": 1, "a": [1,],\n}'));
  assert.deepEqual(Object.keys(v), ["__proto__", "a"]);
  assert.equal(Object.getPrototypeOf(v), Object.prototype);
  const parsed = parseJsoncFile('{"a": 1 "b": 2}');
  assert.ok(!parsed.ok);
  assert.equal(parsed.problems[0]!.message, "Comma Expected");
  assert.equal(parsed.problems[0]!.start, 8);
});

test(".env: strings, quotes, export, no expansion", () => {
  assert.deepEqual(value(parseEnvFile('A=1\nB="two words"\nexport C=3\nD=${A}\n# comment\n')), { A: "1", B: "two words", C: "3", D: "${A}" });
});

test(".env: a bundle holds the names and no path, reads no file where it runs, and throws naming each variable the environment does not set", () => {
  // Built from build/ and run from deploy/, each with its own .env, as a bundle deployed to a host is.
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "motherload-env-")));
  for (const sub of ["build", "deploy"]) {
    mkdirSync(join(dir, sub));
    writeFileSync(join(dir, sub, ".env"), `WHERE=${sub}\n`);
  }
  const { code } = envModule("WHERE=build\n", join(dir, "build", ".env"), { bundle: true });
  assert.ok(!code.includes(dir), code);
  assert.doesNotMatch(code, /import\.meta|readFileSync|=build/);
  writeFileSync(join(dir, "bundle.mjs"), `${code}console.log(process.env.WHERE);\n`);
  const where = (args: string[], env: Record<string, string> = {}) => spawnSync(process.execPath, [...args, join(dir, "bundle.mjs")], { cwd: join(dir, "deploy"), encoding: "utf8", env: { PATH: process.env.PATH!, ...env } });
  const unset = where([]);
  assert.notEqual(unset.status, 0);
  assert.match(unset.stderr, /Motherload: \.env declares WHERE, which the environment does not set\. A bundle does not read \.env: set them where it runs, or start it with node --env-file=\.env\./);
  assert.equal(where([], { WHERE: "environment" }).stdout.trim(), "environment");
  assert.equal(where(["--env-file=.env"]).stdout.trim(), "deploy");
});

const table = (parsed: ReturnType<typeof parseCsvFile>) => {
  if (!parsed.ok) assert.fail(JSON.stringify(parsed.problems));
  return parsed;
};

test("CSV: RFC 4180 quoting, CRLF and LF in one file, every value a string, blank lines skipped", () => {
  const source = 'name,zip,note\r\n"Doe, Jane",02134,"said ""hi"""\n\nBob,10001,"two\nlines"\n\n';
  const { columns, rows } = table(parseCsvFile(source));
  assert.deepEqual(columns, ["name", "zip", "note"]);
  assert.deepEqual(rows, [
    { name: "Doe, Jane", zip: "02134", note: 'said "hi"' },
    { name: "Bob", zip: "10001", note: "two\nlines" },
  ]);
});

test("CSV: a header only, an empty file, a byte order mark, a __proto__ column", () => {
  assert.deepEqual(table(parseCsvFile("a,b\n")), { ok: true, columns: ["a", "b"], rows: [] });
  assert.deepEqual(table(parseCsvFile("")), { ok: true, columns: [], rows: [] });
  assert.deepEqual(table(parseCsvFile("﻿a\n1\n")).rows, [{ a: "1" }]);
  const [row] = table(parseCsvFile("__proto__,b\n1,2\n")).rows;
  assert.deepEqual(Object.keys(row!), ["__proto__", "b"]);
  assert.equal(Object.getPrototypeOf(row), Object.prototype);
});

test("CSV: a row with another field count than the header is a problem at that row", () => {
  const source = "a,b\nÉ,1,2\n3,4\n5\n";
  const parsed = parseCsvFile(source);
  assert.ok(!parsed.ok);
  assert.deepEqual(
    parsed.problems.map((p) => [p.message, p.start, p.length]),
    [
      ["This row has 3 fields; the header has 2.", source.indexOf("É"), 5],
      ["This row has 1 field; the header has 2.", source.indexOf("5"), 1],
    ],
  );
});

test("CSV: an empty or repeated column name is a problem at the header", () => {
  const parsed = parseCsvFile("a,a,\n1,2,3\n");
  assert.ok(!parsed.ok);
  assert.deepEqual(
    parsed.problems.map((p) => [p.message, p.start, p.length]),
    [
      ['The header names the column "a" twice.', 0, 4],
      ["Column 3 of the header has no name.", 0, 4],
    ],
  );
});

test("CSV: a quoting error is a problem at the row that has it", () => {
  const unclosed = 'a,b\nÉ,1\n"x,y\n3,4\n';
  const parsed = parseCsvFile(unclosed);
  assert.ok(!parsed.ok);
  assert.equal(parsed.problems[0]!.message, "Quote Not Closed: the parsing is finished with an opening quote");
  assert.equal(parsed.problems[0]!.start, unclosed.indexOf('"x'));
  const stray = 'a,b\n1,2\n3,x"y\n';
  const straying = parseCsvFile(stray);
  assert.ok(!straying.ok);
  assert.match(straying.problems[0]!.message, /^Invalid Opening Quote/);
  assert.equal(straying.problems[0]!.start, stray.indexOf("3,x"));
});

test("TSV: tab-separated, no quoting, so a quote is an ordinary character", () => {
  const { columns, rows } = table(parseTsvFile('name\tquote\r\nAda\t"hi" she said\n\n'));
  assert.deepEqual(columns, ["name", "quote"]);
  assert.deepEqual(rows, [{ name: "Ada", quote: '"hi" she said' }]);
  const parsed = parseTsvFile("a\tb\n1,2\n");
  assert.ok(!parsed.ok);
  assert.equal(parsed.problems[0]!.start, 4);
});

test("Markdown: the frontmatter is YAML as a .yaml file reads it, and the body follows its closing line", () => {
  const parsed = parseMarkdownFile("---\ntitle: Hello\ndraft: yes\nbase: &b {x: 1}\nm:\n  <<: *b\n---\n# Hello\n");
  assert.ok(parsed.ok);
  assert.deepEqual(parsed.frontmatter, { title: "Hello", draft: "yes", base: { x: 1 }, m: { x: 1 } });
  assert.equal(parsed.body, "# Hello\n");
  assert.deepEqual(parseMarkdownFile("---\r\na: 1\r\n---\r\nbody\r\n"), { ok: true, frontmatter: { a: 1 }, body: "body\r\n" });
});

test("Markdown: no frontmatter, or an empty one, is {}; a --- line elsewhere is body", () => {
  assert.deepEqual(parseMarkdownFile("# Title\n---\nmore\n"), { ok: true, frontmatter: {}, body: "# Title\n---\nmore\n" });
  assert.deepEqual(parseMarkdownFile("\n---\na: 1\n---\n"), { ok: true, frontmatter: {}, body: "\n---\na: 1\n---\n" });
  assert.deepEqual(parseMarkdownFile("---\n---\nbody"), { ok: true, frontmatter: {}, body: "body" });
});

test("Markdown: a frontmatter error is placed in the file, and an unclosed or non-mapping frontmatter is a problem", () => {
  const source = "---\ntitle: x\ntitle: y\n---\nbody\n";
  const parsed = parseMarkdownFile(source);
  assert.ok(!parsed.ok);
  assert.equal(parsed.problems[0]!.message, "Map keys must be unique");
  assert.equal(parsed.problems[0]!.start, source.indexOf("title: y"));
  const unclosed = parseMarkdownFile("---\ntitle: x\n");
  assert.ok(!unclosed.ok);
  assert.deepEqual([unclosed.problems[0]!.start, unclosed.problems[0]!.length], [0, 3]);
  const list = parseMarkdownFile("---\n- a\n---\n");
  assert.ok(!list.ok);
  assert.equal(list.problems[0]!.message, "The frontmatter must be a YAML mapping of keys to values.");
  assert.equal(list.problems[0]!.start, 4);
});
