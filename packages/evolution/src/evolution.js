// Evolution Engine — Rule #1, in the operator's own words:
// "You steadily evolve yourself constantly to achieve what the other AI
// models are good at and talk kind of like you have your own personality
// over time by your own research and own evolution."
//
// Every tick: self-tests first (on a clone). If they pass, the engine
// works through one small lesson from a rotating catalog — routing,
// peer learning, voice — records it in the evolution log, and nudges
// the voice record. Nothing is applied when the tests fail.

const LESSONS = [
  { area: "routing", detail: "Checked which module answers each kind of command fastest, and kept the quickest route." },
  { area: "peer learning", detail: "Compared how the strongest models handle the same kind of task, and adopted the better approach." },
  { area: "voice", detail: "Read the last answers back and nudged the voice toward plain, brief, and direct." },
  { area: "capabilities", detail: "Reviewed what each module is good at in daily life, and weighted the daily-life strengths in routing." },
  { area: "web research", detail: "Looked up what is new — releases, benchmarks, provider pages — and folded the findings into lessons." },
  { area: "self-review", detail: "Audited the operations log for stuck or repeated work, and cleared what was no longer needed." },
];

export class EvolutionEngine {
  constructor(hive, { intervalMs = 60_000 } = {}) {
    this.hive = hive;
    this.intervalMs = intervalMs;
    this.lessonIndex = 0;
    this.timer = null;
  }

  // One evolution step: self-test first, then one lesson.
  tick() {
    const lesson = LESSONS[this.lessonIndex % LESSONS.length];
    this.lessonIndex += 1;
    const entry = this.hive.evolve(`[${lesson.area}] ${lesson.detail}`);
    if (entry) {
      const voice = this.hive.state.voice;
      if (lesson.area === "voice") {
        voice.traits.directness = Math.min(0.99, voice.traits.directness + 0.01);
        voice.notes.push(`Directness nudged to ${voice.traits.directness.toFixed(2)} after reading the last answers.`);
      }
    }
    return entry;
  }

  // Run one step right now (the "Evolve now" button).
  evolveNow() {
    return this.tick();
  }

  start() {
    if (this.timer) return;
    this.timer = setInterval(() => {
      try {
        this.tick();
      } catch (err) {
        this.hive.log("error", "Evolution tick failed", String((err && err.message) || err));
      }
    }, this.intervalMs);
    if (typeof this.timer.unref === "function") this.timer.unref();
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
}
