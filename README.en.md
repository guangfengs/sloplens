# SlopLens

> I was drowning in AI-generated sludge on my timeline, so I built a small browser
> extension to save myself from judging every single post by hand.

**But it doesn't actually judge "was this written by AI".**

It gives every post a **slop index**: 0–100, higher = more templated. Then it shows you
the reasons — which clichés it matched, how tidy the structure is, whether there are
numbers or first-hand details in there.

| Tier | Rule | What you see |
|---|---|---|
| **Slop** | slop index ≥ 70 | red badge; collapses in "collapse" mode, click to expand |
| **Uncertain** | 45–69 | yellow badge, **never collapses** |
| **Low info** | no numbers, times, places, quotes or lived detail | grey-blue dashed badge, **never collapses** |
| **Normal** | none of the above | nothing |
| **Needs expand** (tick) | post is truncated by X | faint tick, **no score** |
| **Half-post** (tick) | author only posted the first half | faint tick, **no score** |

Collapsing requires **two** conditions: slop ≥ 70 **and** specificity ≤ 35.
AI-written but substantive → badge only; human-written waffle → not collapsed either.
That is the project's hard constraint: **it never quietly swallows something a human wrote.**

Local rule engine: no server, no account, no telemetry, all scoring happens in your
browser. The optional deep check is bring-your-own-key, off by default.

中文说明见 [README.md](README.md)。完整规格（阈值、判据、已知坑）在
[`sloplens/README.md`](sloplens/README.md)。

---

## What it is not

- **Not an "AI detector."** It never says "this was written by AI". It says *how templated
  this post is*, and always shows its reasons.
- **It doesn't make the call for you.** The output is a statistical signal, not a finding
  of fact.
- **It uploads nothing.** No backend, no account, no telemetry.

## Who it's for / who it isn't

**For**: people who scroll X every day, feel the timeline drowning in templated posts,
and don't want to read every one by hand.

**Not for**:

- Publicly calling out an account as "this person writes with AI" — it can't do that, and
  it shouldn't
- Anyone after 100% accuracy — a single post is 280 characters, and any tool claiming
  it can decide reliably has a false-positive rate you wouldn't dare use
- Reporting anyone — it serves exactly one purpose: whether *you* want to read this post

## How it decides (30 seconds)

It's a pile of rules:

| It looks at | Examples |
|---|---|
| Cliché lexicon | "in today's… era", "in conclusion", "it's worth noting", "underlying logic" |
| Structural neatness | paragraphs of near-identical length, "first / second / finally" sets, list items each ending in a full stop |
| Evidence of a human (scored down) | concrete numbers, direct quotes, times and places, colloquial particles, run-on sentences with no full stops |

A match adds points, a "human evidence" match subtracts them, and a sigmoid turns the
total into 0–100.

**A deliberate trade-off**: high-frequency filler ("finally / first / but rather…") never
enters the lexicon — real people use those constantly, so they're the worst possible
features. The first version misfired on real human narratives because of exactly that,
so all of them were pulled.

Two more:

- **Official notices and academic abstracts tend to land in "uncertain"**. They are
  structurally almost identical to AI output — the natural weak spot of a rule engine,
  and it would rather miss than mis-fold.
- **Truncated and half-finished posts don't get judged at all**, they just get a tick. A
  score computed from half a post isn't trustworthy.

## Install

It isn't on any store — **don't look for one**. Two ways to install it:

**A. Grab the ready-made package (recommended)**

1. Download `sloplens-v0.11.0-install.zip` from [Releases](../../releases)
2. Unzip it — it contains a `sloplens/` folder
3. Open `chrome://extensions` (or `edge://extensions`) and turn on **Developer mode**
4. **Load unpacked** → pick the unpacked **`sloplens/`** folder
5. Open x.com and scroll. Badges will show up on their own.

**B. Use the repo directly**

1. Clone or download this repo
2. Open `chrome://extensions` (or `edge://extensions`) and turn on **Developer mode**
3. **Load unpacked** → pick the **`sloplens/`** subfolder
4. Open x.com and scroll

> Either way you pick the **`sloplens/` folder**, not the repo root.

**Just updated? Hit "Reload" on the extension card**, otherwise you'll see no badges at
all (the content script now depends on a new `sloplens/presets.js`, and a half-loaded
extension installs itself silently dead).

Only x.com is supported today. The rule engine is pure text processing, so other sites
are a DOM adapter away.

## Privacy

**No network at all** by default: no server, no account, no telemetry, no crash
reporting, no usage stats.

The only outbound request is the deep check you trigger yourself: it sends **that one**
post's text to the endpoint *you* configured, with *your* key. The key is stored in
plaintext locally — use a dedicated, rate-limited key.

If you tick "include the samples I labelled", the deep check also sends up to 4 AI +
4 human samples you labelled (160 chars each). **It is off by default**, because that
changes the "only one post" promise.

"AI pre-judge this screen" sends the posts currently on screen, one request each — so it
shows you the count first and only sends when you click a second time.

Full details: [PRIVACY.md](PRIVACY.md).

## Feedback protocol (the only way it gets better)

Click a badge and you get three buttons. You never have to judge "does this look like AI":

| Your reaction | Click | Value |
|---|---|---|
| Obviously synthetic, you can name why | `This is AI` | positive sample |
| Concrete details, first-hand, colloquial | `This is human` | negative sample |
| **Feels off, can't say why** | `Can't tell` | ⭐ the most valuable |
| No reaction | click nothing | no data, no noise |

With the panel open you can press `1` / `2` / `3`, and `Esc` closes it.

**Posts that were not flagged have no badge by default**, so labelling a normal post as
"This is human" requires turning on **label mode** in settings — it adds a faint clickable
badge to every post. Without it your sample set only ever contains posts that were
already flagged, and you never collect a single negative sample.

## Deep check (optional)

Disabled by default. Fill in any **OpenAI-compatible** endpoint in settings
(DeepSeek by default, or OpenAI / local Ollama / your own gateway), then hit "deep check".

- Only fires when you click, so scrolling 500 posts costs nothing
- Daily cap (200 by default)
- Times out after 25 seconds instead of hanging forever
- Optionally sends a handful of the samples *you* labelled as few-shot (off by default,
  max 4 AI + 4 human, 160 chars each) — turning it on means sending more than just the
  one post you clicked
- **Never changes the collapse decision** — the model can be wrong too, and collapsing is
  a costly action

## Development

```bash
npm install                # only jsdom (needed by the DOM smoke test); the rest is zero-dep
npm test                   # all four suites: engine / LLM / calibration / DOM
node tools/calibrate.mjs samples.json --background diag.json   # derive thresholds from your own labels
python3 tools/make-icons.py               # regenerate icons (needs Pillow)
```

`engine.js`, `presets.js` and `llm.js` deliberately avoid DOM and storage, so they run in Node
as-is. GitHub Actions runs this suite on every push, and one of the hard gates is
"a human post must never be collapsed".

## Status

v0.11.0. Targets x.com only. The rule engine is pure text processing, so other sites
are a DOM-adapter away — see the roadmap in [`sloplens/README.md`](sloplens/README.md).

## Disclaimer

The output is a statistical signal, not a factual finding. Do not use it to publicly call
out an account, and do not use it as grounds for a report. It serves exactly one purpose:
**whether *you* want to read this post.**

## License

GNU General Public License v3.0 — see [LICENSE](LICENSE).

Copyright (C) 2026 SlopLens contributors.
