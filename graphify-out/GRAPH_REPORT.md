# Graph Report - pr453  (2026-11-13)

## Corpus Check
- 3421 files · ~2,078,583 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 29 file(s) not represented in the graph (top: (none) 16, .toml 6, .lock 2)

## Summary
- 22 nodes · 24 edges · 2 communities (1 shown, 1 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `55a2f4fa`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- DealCard.test.tsx
- PipelineBoard.test.tsx

## God Nodes (most connected - your core abstractions)
1. `weekly` - 1 edges
2. `emptyStages` - 1 edges
3. `idleMutation` - 1 edges
4. `deal` - 1 edges
5. `now` - 1 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Import Cycles
- None detected.

## Communities (2 total, 1 thin omitted)

### Community 1 - "PipelineBoard.test.tsx"
Cohesion: 0.20
Nodes (3): emptyStages, idleMutation, weekly

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Not enough signal to generate questions. This usually means the corpus has no AMBIGUOUS edges, no bridge nodes, no INFERRED relationships, and all communities are tightly cohesive. Add more files or run with --mode deep to extract richer edges._