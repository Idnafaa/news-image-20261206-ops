// The World in One Day — Sunday, 6 December 2026.
// Entrypoint for the program/v1 harness (Node 22, standard library only).
//
// The newspaper front page itself is entry.png, rendered once from
// index.html and shipped beside this file. The program's job is to hand
// that page to the grader: it copies entry.png into the directory named
// by MAKEFUN_OUTPUT_DIR (falling back to /output), after checking the
// picture against the gate limits so a bad render fails loudly in a
// local run instead of silently at grading time.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const MAX_BYTES = 1_048_576; // 1 MiB gate
const MAX_SIDE = 1024; // 1024x1024 gate

const pageFile = new URL('./entry.png', import.meta.url);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const destination = join(outDir, 'entry.png');

const issues = inspectPage(pageFile);
for (const issue of issues) console.error(`entry: ${issue}`);
if (issues.length > 0) process.exitCode = 1;

copyFileSync(pageFile, destination);
console.log(`entry: wrote the 6 December 2026 front page to ${destination}`);

// inspectPage reads the PNG signature and IHDR header of the shipped page
// and returns one message per gate limit it breaks (empty list = the page
// is a PNG, at most 1 MiB and at most 1024x1024). The bytes are still
// copied either way; the caller turns any issue into a non-zero exit.
function inspectPage(file: URL): string[] {
  const found: string[] = [];
  if (!existsSync(file)) return ['entry.png is missing beside main.ts'];
  const size = statSync(file).size;
  if (size > MAX_BYTES) {
    found.push(`entry.png is ${size} bytes, over the ${MAX_BYTES}-byte cap`);
  }
  const head = readFileSync(file).subarray(0, 24);
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const isPng = signature.every((byte, i) => head[i] === byte);
  if (!isPng) {
    found.push('entry.png does not carry a PNG signature');
    return found;
  }
  const width = head.readUInt32BE(16);
  const height = head.readUInt32BE(20);
  if (width > MAX_SIDE || height > MAX_SIDE) {
    found.push(`entry.png is ${width}x${height}, over the ${MAX_SIDE}x${MAX_SIDE} cap`);
  }
  return found;
}
