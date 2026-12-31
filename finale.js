// The end: the visitor chooses how to celebrate.

const [WIDTH, HEIGHT] = [1600, 1130];
const SERIF = 'Georgia, "Times New Roman", serif';
const HANDWRITING = '"Segoe Print", "Bradley Hand", "Chalkboard SE", "Comic Neue", "Comic Sans MS", cursive';

const element = (id) => document.getElementById(id);

function titleOf({ burntChips, explodedParts }) {
  const damage = burntChips + explodedParts;
  if (damage === 0) return "Steady Hand";
  return damage < 4 ? "Apprentice of the Knob" : "Master of Magic Smoke";
}

function formatTime(seconds) {
  const [minutes, rest] = [Math.floor(seconds / 60), Math.round(seconds % 60)];
  return minutes ? `${minutes} min ${rest} s` : `${rest} s`;
}

function drawDiploma(context, score, name) {
  const line = (text, y, font, color = "#2a2433") => {
    context.font = font;
    context.fillStyle = color;
    context.fillText(text, WIDTH / 2, y, WIDTH - 260);
  };
  context.textAlign = "center";
  context.fillStyle = "#f6efdc";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.strokeStyle = "#1fae9f";
  context.lineWidth = 22;
  context.strokeRect(40, 40, WIDTH - 80, HEIGHT - 80);
  context.strokeStyle = "#c8453a";
  context.lineWidth = 4;
  context.strokeRect(68, 68, WIDTH - 136, HEIGHT - 136);
  line("THE HOT TIP HACKERSPACE", 170, "700 38px system-ui, sans-serif", "#c8453a");
  line("Certified AVR Fusebit Rescuer", 290, `700 88px ${SERIF}`);
  line("This paper proves that", 375, `italic 38px ${SERIF}`);
  line(name || "a brave visitor", 480, `600 74px ${HANDWRITING}`, "#25418f");
  line(`rescued ${score.saved} chips with Yaafr in ${formatTime(score.seconds)}${score.isYaafrSaved ? ", and Yaafr too" : ""},`, 575, `38px ${SERIF}`);
  line("and earned the title", 630, `italic 38px ${SERIF}`);
  line(titleOf(score), 750, `700 96px ${SERIF}`, "#c8453a");
  line(`Burnt chips: ${score.burntChips}     Exploded parts: ${score.explodedParts}`, 840, "600 34px system-ui, sans-serif");
  context.textAlign = "left";
  context.fillStyle = "#25418f";
  context.font = `600 60px ${HANDWRITING}`;
  context.fillText("Quack", 230, 975);
  context.fillStyle = "#2a2433";
  context.fillRect(180, 995, 340, 3);
  context.font = `italic 28px ${SERIF}`;
  context.fillText("The rubber duck, examiner", 184, 1035);
  context.textAlign = "right";
  context.font = "500 26px system-ui, sans-serif";
  context.fillText("github.com/atoomnetmarc/yaafr", WIDTH - 180, 1035);
}

export class Finale {
  /**
   * `score` has the results of the last finished game, or it is undefined. `seen` has the names of the endings that the visitor saw.
   * The functions `rescueYaafr`, `celebrate` and `crown` do the endings in the scene. The first two return a promise.
   */
  constructor({ score, seen = [] }, { rescueYaafr, celebrate, crown, isEveryoneSaved }) {
    Object.assign(this, { score, rescueYaafr, celebrate, crown, isEveryoneSaved });
    this.seen = new Set(seen);
    this.boxes = [...document.querySelectorAll('[name="ending"]')];
    this.button = element("finale-button");
    this.button.hidden = !score;
    this.button.onclick = () => this.open();
    element("finale-start").onclick = () => this.play(this.boxes.filter(({ checked }) => checked).map(({ value }) => value));
    element("finale-close").onclick = () => element("finale").close();
    element("diploma-name").oninput = () => this.drawDiploma();
    element("diploma-save").onclick = () => this.saveDiploma();
    for (const box of this.boxes) box.onchange = () => this.updateStart();
  }

  /** What the browser keeps, or undefined before the first finished game. */
  get finished() {
    return this.score && { score: this.score, seen: [...this.seen] };
  }

  get hasSeenAll() {
    return this.seen.size === this.boxes.length;
  }

  updateStart() {
    element("finale-start").disabled = !this.boxes.some(({ checked }) => checked);
  }

  open() {
    this.button.hidden = false;
    element("finale-title").textContent = this.isEveryoneSaved() ? "Quack! Everyone is saved!" : "Quack! Celebrate again?";
    for (const box of this.boxes) box.parentElement.classList.toggle("seen", this.seen.has(box.value));
    this.updateStart();
    if (!element("finale").open) element("finale").show();
  }

  /** Yaafr needs its chip before the others can celebrate. The diploma comes last. `isResumed` continues the rescue after a reload. */
  async play(endings, isResumed = false) {
    this.endings = endings;
    element("finale").close();
    this.button.disabled = true;
    if (endings.includes("yaafr")) await this.rescueYaafr(isResumed);
    const [isParty, isParade] = [endings.includes("party"), endings.includes("parade")];
    if (isParty || isParade) await this.celebrate({ isParty, isParade });
    if (endings.includes("diploma")) await this.showDiploma();
    for (const ending of endings) this.seen.add(ending);
    if (this.hasSeenAll) this.crown();
    this.button.disabled = false;
    this.open();
  }

  drawDiploma() {
    drawDiploma(element("diploma-picture").getContext("2d"), this.score, element("diploma-name").value.trim());
  }

  showDiploma() {
    this.drawDiploma();
    element("diploma").showModal();
    return new Promise((resolve) => { element("diploma").onclose = resolve; });
  }

  saveDiploma() {
    element("diploma-picture").toBlob((blob) => {
      const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "yaafr-diploma.png" });
      link.click();
      URL.revokeObjectURL(link.href);
    });
  }
}
