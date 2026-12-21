# Replaying the December 15 route experiments

The [research report](../report.md) describes the conclusions and their limits.
The replay generates outcomes locally from the recorded rules, inputs and seeds.
Earlier studies preserve their methods and findings in the [experiment index](../README.md) and linked notes.

## Check a small sample

Use Python 3, Node.js, pnpm and a Git checkout containing the published commit `1df707e`.
From the repository root, install the client dependencies if needed and choose a new output path.

```sh
pnpm --dir client install --frozen-lockfile
python3 docs/research/light-and-healing/historical/replay/replay.py predictable /tmp/light-study.jsonl --charts 2 --setting "Two changes"
```

This example plays the first two fully unlocked charts with five game seeds per strategy.
Each output line contains one setting and an `out` array of records in the order `[chart, game, strategy, outcome]`.
Chart and game indices start at zero.

```sh
python3 - /tmp/light-study.jsonl <<'PY'
import json, sys

with open(sys.argv[1]) as source:
    records = json.loads(next(source))['out']
for mode in ('A', 'R', 'RN'):
    runs = [r for _, _, strategy, r in records if strategy == mode]
    print(mode, len(runs), sum(r['maps'] == 7 for r in runs),
          sum(r['maps'] for r in runs), sum(r['light'] for r in runs))
PY
```

| Strategy | Runs | Wins | Total maps cleared | Total final Light |
| --- | ---: | ---: | ---: | ---: |
| A · Always deal Damage | 10 | 0 | 39 | 3,392 |
| R · Follow the ruler | 10 | 2 | 48 | 12,818 |
| RN · Follow the ruler without paid healing | 10 | 0 | 37 | 13,665 |

Use these totals to check a replay.
The [reported win rates and median scores](../report.md#what-players-might-learn) use all 480 charts.

## Reproduce the main comparison

Omit `--charts 2` and give the full run a new output path.
Repeat `--setting` to compare other settings or omit it to run the entire batch.
A full uncached run takes considerably longer than the example.

- **Survival and score.** Count a win when `maps` equals seven and take the median of `light` across all starts per strategy, including losses.
- **Improvement.** For each chart, form all 60 ordered triples of distinct game seeds.
  Compare A on the first seed with R on the next two, then repeat with A on all three.
  Count a success if either later run strictly exceeds the first on both maps and Light in the same attempt.
- **Shop visits.** The `balance` array gives Light before each transaction at the exits reached.
  Positive entries in `port` are healing payments, zero means no transaction and negative entries are proceeds from sales.
  The runner counts healing purchases in `sales`, purchases that restored all missing Health in `full`, and the final payout in `lastSale`.

## What the replay uses

The [batch inputs](batches.json) reference five sets of [house offers](menus.json).
The script exports the historical client from Git into a temporary directory and applies the [local playtest changes](playtest.patch) there.
The [simulation overrides](overrides.json) and [experiment runner](luck.ts) apply only to that copy.
The normal game and its evaluator stay unchanged.

Some comparisons combine batches on matching chart and game indices.
The `supplement` batch supplies aggressive and no-purchase runs for `Conserve` and no-purchase runs for `Careful`.
Where only the ruler player's turn preference changed, comparisons reuse the aggressive runs on the same route and seeds.
The [study notes](../routes.md#reading-the-data) identify the samples and which rules varied.
