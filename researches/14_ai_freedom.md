# Research 14 — Freedom of action as the measure of a good move

> **Created:** 2026-12-28, on the owner's requests of 23:27–23:32
> **Parent:** [Epic 12](../plans/12_EPIC_ai_freedom.md) · [Bug 46](../bugs/46_DONE_ai_wall.md)
> **Status:** [AI] complete for planning, 2026-12-28 23:35 +03:00
> **Outbound:** conclusions go to the owner through the epic and its GitHub issues

## Question

[OWNER] «каждый твой ход уменьшающий твою свободу - плохой ход. Каждый твой ход увеличивающий твою свободу и потенциал доступных вариантов - сильный, хороший ход. Я могу ошибаться, погугли.» [All of the owner's words](../GOAL.md). <!-- attribution-ok: current chat, 2026-12-28 23:31 +03:00 -->

## Industry sweep

Search summaries were read for every link. The papers themselves were not read in full.

| Field | Finding | Source |
|---|---|---|
| Chess | A knight has 8 moves in the centre and 2 in a corner. | [ChessKid](https://www.chesskid.com/article/view/knight-pawn-and-king-point-values) |
| Chess engines | Mobility is a common evaluation term. In 350 tournament games with level material after move 20 it correlated with wins (Slater, 1950). Chasing mobility at all costs leads programs to pointless checks. | [Chess Programming Wiki](https://www.chessprogramming.org/Mobility) |
| Chess strategy | Prophylaxis improves one's own position and limits the opponent's improvement. | [ChessBase](https://en.chessbase.com/post/strategic-prevention) |
| Go | A stone has four liberties in the middle, three at the side, two in the corner. A weak group runs towards a strong one. Groups live more easily at the edge, where stones never move. | [Wikipedia](https://en.wikipedia.org/wiki/Go_strategy_and_tactics) |
| Military classics | Encircled and desperate ground are separate cases. On desperate ground only an immediate fight saves the army. | [Sun Tzu](https://ctext.org/art-of-war/nine-situations) |
| Game AI theory | Empowerment generalizes mobility. An agent without a goal keeps its options open. Othello is the cited example. | [Klyubin, Polani, Nehaniv](https://uhra.herts.ac.uk/id/eprint/188/2/903307.pdf) |
| Game AI practice | Tron bots count the cells each side reaches first. | [Google AI Challenge](https://www.a1k0n.net/2010/03/04/google-ai-postmortem.html) |
| Pursuit | In a bounded arena the evader has to turn and loses distance. | [Lion and man](https://arxiv.org/pdf/0909.2524) |
| Pursuit | Same-side edge confinement and corner approach are pursuer strategies. | [Scientific Reports 2025](https://doaj.org/article/6f020609bdd243a2acb6cb7affbdfa85) |
| Pursuit | Following the wall is a typical escape when squeezed. | [Pursuit study](https://arxiv.org/pdf/2106.08609v3.pdf) |
| Strategy games | Influence maps include walls so that a unit knows where it can be trapped. | [Liu, Louis](https://www.cse.unr.edu/~simingl/papers/publish/CIG2014IMPFMicro.pdf) |

No source studies a corner escape by a swarm. The principle holds as a strong heuristic with exceptions, which matches the owner's caution.

## Local recon

- `decide()` in web/ai.js scores single destinations and `routePlan()` chains up to three. Neither knew about walls. A retreat was projected away from the nearest enemy and clamped to the field.
- `node .work/duel/chase.mjs` hunted 55 viruses of a Grandmaster with 110 over 12 seeds. On 1.6.1 they lived 13.9 s at the bottom wall and 11.3 s in a corner, pinned for 83% and 78% of the time.
- Whole games of four equal Grandmasters in Bloom on 1.6.1 spent 11.1% of unthreatened time at a wall and 5.4% in a corner.
- In 840 duels of the old and the new retreat at equal levels the score was even. A better retreat prolongs life. It does not win by itself.
- A flag on the rim turns the swarm into a half disc. The gap to a pursuer grows by about half the swarm's depth.
- EXP-0013 and the owner's 15:20 rule stay in force. The planner moves flags only and never steers a virus.

## Implications

1. Measure freedom as the water a colony reaches before any rival. All colonies move at the same speed, so distance is enough. Walls, corners and rivals shrink it without separate rules.
2. A corner needs an extra price. One wall leaves two ways out, two walls leave one.
3. The rim slide is an answer to a squeeze. It is never a place to go voluntarily.
4. The same measure of a rival's water shows where to press.
5. Freedom competes with gains. A site, a pickup or a win can be worth a narrower position.
6. Scale the weight with foresight, so that the levels stay a smooth ladder.

## Open forks for the owner

None that block the work. Weights are reversible and measured.
