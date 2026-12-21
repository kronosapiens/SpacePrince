import { spawnSync } from "node:child_process";

/** The code that produced a batch: the revision, plus the client's working-tree changes. */
export function sourceState(): { revision: string; diff: string } {
  const git = (argv: string[], cwd?: string) => {
    // `diff --no-index` exits 1 whenever files differ, so only a failed spawn is an error.
    const result = spawnSync("git", argv, { cwd, encoding: "utf8", maxBuffer: Infinity });
    if (result.error) throw result.error;
    return result.stdout;
  };
  const root = git(["rev-parse", "--show-toplevel"]).trim();
  const untracked = git(["ls-files", "--others", "--exclude-standard", "--", "client"], root).split("\n").filter(Boolean);
  return {
    revision: git(["rev-parse", "HEAD"], root).trim(),
    diff: git(["diff", "--binary", "HEAD", "--", "client"], root) +
      untracked.map((file) => git(["diff", "--binary", "--no-index", "--", "/dev/null", file], root)).join(""),
  };
}
