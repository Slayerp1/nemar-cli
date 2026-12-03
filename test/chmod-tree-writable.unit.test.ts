/**
 * chmodTreeWritable must never follow symlinks (issue #2622): a scratch tree
 * that links to a real binary must not change that binary's mode on cleanup.
 */

import { afterEach, describe, expect, test } from "bun:test";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chmodTreeWritable, makeScratch } from "./helpers/annex-repo";

const outside: string[] = [];

function outsideDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "chmod-outside-"));
  outside.push(dir);
  return dir;
}

function mode(path: string): number {
  return statSync(path).mode & 0o777;
}

afterEach(() => {
  for (const dir of outside.splice(0)) {
    chmodSync(dir, 0o755);
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("chmodTreeWritable", () => {
  test("leaves the target of a file symlink unchanged", () => {
    const target = join(outsideDir(), "git-annex");
    writeFileSync(target, "#!/bin/sh\n");
    chmodSync(target, 0o555);

    const scratch = makeScratch("chmod-file-link");
    symlinkSync(target, join(scratch.root, "git-annex"));
    scratch.cleanup();

    expect(mode(target)).toBe(0o555);
    expect(existsSync(target)).toBe(true);
    expect(existsSync(scratch.root)).toBe(false);
  });

  test("does not descend into or chmod a directory symlink", () => {
    const dir = outsideDir();
    const inner = join(dir, "bin");
    mkdirSync(inner);
    writeFileSync(join(inner, "tool"), "x");
    chmodSync(join(inner, "tool"), 0o555);
    chmodSync(inner, 0o555);

    const scratch = makeScratch("chmod-dir-link");
    symlinkSync(inner, join(scratch.root, "bin"));
    chmodTreeWritable(scratch.root);

    expect(mode(inner)).toBe(0o555);
    expect(mode(join(inner, "tool"))).toBe(0o555);
    scratch.cleanup();
  });

  test("still makes read-only files and directories inside the tree writable", () => {
    const scratch = makeScratch("chmod-inside");
    const sub = join(scratch.root, "objects");
    mkdirSync(sub);
    writeFileSync(join(sub, "key"), "data");
    chmodSync(join(sub, "key"), 0o444);
    chmodSync(sub, 0o555);

    chmodTreeWritable(scratch.root);

    expect(mode(sub)).toBe(0o755);
    expect(mode(join(sub, "key"))).toBe(0o644);
    scratch.cleanup();
    expect(existsSync(scratch.root)).toBe(false);
  });
});
