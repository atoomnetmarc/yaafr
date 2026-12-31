// The serial terminal on the laptop.

const MAX_LINES = 300;
const HEX_BYTES = 16;
const BANNER = "Yaafr, Yet Another"; // The first text of the firmware
const KEYS = { Enter: "\r", Backspace: "\b", Escape: "\x03" };

const hexByte = (value) => (value & 0xff).toString(16).toUpperCase().padStart(2, "0");

/** Makes an Intel HEX file. */
export function intelHex(bytes) {
  const line = (address, type, data) => {
    const record = [data.length, address >> 8, address, type, ...data];
    const checksum = -record.reduce((sum, value) => sum + value, 0);
    return `:${[...record, checksum].map(hexByte).join("")}\r`;
  };
  let text = "";
  for (let i = 0; i < bytes.length; i += HEX_BYTES) text += line(i, 0, bytes.subarray(i, i + HEX_BYTES));
  return text + line(0, 1, []);
}

export class Terminal {
  /**
   * @param {(text: string) => void} send sends text to the serial port
   * @param {{ label: string, title?: string, text: () => string }[]} shortcuts
   */
  constructor(send, shortcuts) {
    this.page = document.createElement("div");
    this.page.className = "browser";
    this.page.innerHTML = `
      <div class="terminal-bar"><i></i><i></i><i></i><span></span></div>
      <div class="terminal-body">
        <pre></pre>
        <aside><h2>Cheat sheet</h2></aside>
      </div>
      <textarea aria-label="Serial terminal" autocapitalize="off" autocomplete="off" spellcheck="false"></textarea>`;
    this.screen = this.page.querySelector("pre");
    this.title = this.page.querySelector("span");
    this.input = this.page.querySelector("textarea");
    this.text = "";

    const list = this.page.querySelector("aside");
    this.buttons = new Map();
    for (const { label, title = "", text } of shortcuts) {
      const button = Object.assign(document.createElement("button"), { textContent: label, title });
      button.onclick = () => {
        send(text());
        this.focus();
      };
      list.append(button);
      this.buttons.set(label, button);
    }
    this.screen.onclick = () => { if (getSelection().isCollapsed) this.focus(); };
    this.input.onkeydown = (event) => {
      const isBreak = event.ctrlKey && event.key === "c";
      const text = isBreak ? "\x03" : KEYS[event.key];
      if (!text) return;
      event.preventDefault();
      send(text);
    };
    // A paste comes in here too
    this.input.oninput = () => {
      send(this.input.value.replaceAll("\n", "\r"));
      this.input.value = "";
    };
    this.setConnected(true);
  }

  /** Makes one shortcut light up, or none. */
  highlight(label) {
    for (const [name, button] of this.buttons) button.classList.toggle("glow", name === label);
  }

  /** The last choice with the command `device` since the firmware started. */
  get chosenDevice() {
    const session = this.text.slice(this.text.lastIndexOf(BANNER));
    return [...session.matchAll(/^device (\S+)\n/gm)].at(-1)?.[1];
  }

  focus() {
    this.input.focus({ preventScroll: true });
  }

  setConnected(isConnected) {
    this.title.textContent = isConnected ? "picocom -b 38400 -f x /dev/ttyUSB0" : "/dev/ttyUSB0: no such device";
    if (!isConnected) this.write("\r\n*** The cable is not connected ***\r\n");
  }

  write(output) {
    for (const character of output) {
      if (character === "\b") this.text = this.text.slice(0, -1);
      else if (character !== "\r") this.text += character;
    }
    this.text = this.text.split("\n").slice(-MAX_LINES).join("\n");
    this.screen.textContent = this.text;
    this.screen.append(Object.assign(document.createElement("b"), { textContent: "\u2588" }));
    this.screen.scrollTop = this.screen.scrollHeight;
  }
}
