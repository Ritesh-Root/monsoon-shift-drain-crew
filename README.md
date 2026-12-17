# Monsoon Shift: Drain Crew
An original, nonviolent arcade strategy game about keeping a fictional Bhubaneswar-inspired ward connected during a monsoon. One truck and three rechargeable service kits must keep the Market, Clinic and Bus Depot reachable. Clearing the loudest call is not always the right move: repair a shared bottleneck first and three branches become reachable for service.

## Play
From this folder run `python3 -m http.server 8090 --bind 127.0.0.1` and open http://127.0.0.1:8090. No application dependencies, backend, API keys or geolocation. Use WASD, arrows or the on-screen controls. Space / Wrench services a drain from one square away or refills kits at the yard. One shift takes two minutes at real time; the center button advances a turn. Restore all three access paths before time expires. Each scenario has a reproducible seed.

## What makes the dispatch assistant
Every turn runs dry-road reachability from the yard. Dispatch asks which reachable drain would reopen the most essential sites, accounts for the trip and kit budget, and uses a learned synthetic risk score as a small tie-breaker. The selected route is drawn directly on the map. The game uses a distinct service rule for the crew truck versus a dry public access route. It never uses a real ward map, predicts weather, or tells people to drive into actual water.

The offline logistic model uses water, rising trend, upstream dependency, rain signal, and drain health. Comparison on 960 **fictional** holdout scenarios from disjoint storm seeds: 0.889 vs 0.792 AUC and 0.109 vs 0.149 Brier (lower is better), compared with a fitted water-level-only baseline. The holdout comes from a deliberately simulated label process, not evidence of accuracy on real floods or simulator-to-reality transfer.
- `node --test engine.test.mjs`: seeded replay, movement, complete access paths, and win/loss checks.
- `node train-risk.mjs`: regenerate training, validate weights and rerun the holdout benchmark.

## Research and originality
The [Bhubaneswar Municipal Corporation](https://www.bmc.gov.in/departments/emergency--disaster-management) identifies management of urban flooding as drainage and sanitation work. This game is inspired by that civic role, not affiliated with BMC. [Cold Read](https://github.com/mjanthony819/cold-read) is a same-event browser game that models the driver's next turn. We independently focus on an access graph, resource allocation and a helpful dispatcher, not a chase. [Flow](https://github.com/R-ac/Flow) is an adjacent flood-rescue game; this project explores infrastructure maintenance and repeatable priority choices rather than co-operative rescue. No assets or code from either project, Roblox, or GTA are used.

AI assistance: ChatGPT/Codex assisted writing JavaScript, tests, presentation text and documentation; the exact worker model was not exposed. The game uses a small fitted model trained on local synthetic samples and no hosted inference.
