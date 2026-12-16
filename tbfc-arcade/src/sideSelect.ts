import { contextForRules, type Context } from "./achievements/eligibility";
import { indicatorElement } from "./achievements/ui";
import { classicRules } from "./matchRules";
import {
  readPlayerControlMode,
  setPlayerControlMode,
  toggleControlMode,
  controlModeLabel,
  matchControlMode,
  type ShootingMode,
} from "./shootingMode";
import sideLegendTemplate from "./templates/street/side-legend.html?raw";
import { renderMarkup } from "./templates/renderMarkup";
import { padBadge } from "./screenUI";
import type { Fixture } from "./opponentSquads";
import keyboardIcon from "./art/device-keyboard.png";
import gamepadIcon from "./art/side-controller.png";
import css from "./teamSelect.css?inline";
import { challengeSide } from "./beatTheClock";
import { audio } from "./matchAudio";

const colors = [
  "#e67732",
  "#1987c4",
  "#229621",
  "#d62828",
  "#9344ae",
  "#168779",
];
export function playerColor(number: number) {
  return colors[(number - 1) % colors.length];
}

export type Seat = {
  sharedController?: boolean;
  device: number;
  side: -1 | 1;
  number: number;
  actor: number;
  controlMode: ShootingMode;
};
export function selectSides(
  fixture: Fixture,
  keyboardSide: -1 | 0 | 1 = 0,
  beatTheClock = false,
  initialSeats?: readonly Seat[],
  classicOnly = false,
  achievementContext: Context = contextForRules(classicRules()),
  lockSides = false,
): Promise<Seat[] | null> {
  const root = document.createElement("section");
  root.id = "team-select";
  root.className = "side-select";
  if (beatTheClock) root.dataset.beatClock = "";
  root.innerHTML = `<style>${css}</style><div class="ts-wrap"><h1>Side Select</h1><p class="beat-side-error" role="alert" hidden></p><div class="ts-match"></div>${renderMarkup(sideLegendTemplate, { backHint: padBadge("B"), moveHint: padBadge("LS"), continueHint: padBadge("A"), modeHint: padBadge("Y"), joinHint: padBadge("Menu"), leaveHint: padBadge("X") })}</div>`;
  if (lockSides) {
    root.querySelector(".ts-foot > span")!.textContent =
      "Request a substitution before changing sides or watching.";
    root
      .querySelector(".ts-match")!
      .setAttribute(
        "aria-label",
        "Side assignments locked. Control modes can still be changed.",
      );
  }
  const joinLegend = root.querySelector<HTMLElement>(".ts-controller-join")!;
  const leaveLegend = root.querySelector<HTMLElement>(".ts-controller-leave")!;
  const modeLegend = root.querySelector<HTMLButtonElement>(".ts-control-mode")!;
  modeLegend.disabled = classicOnly;
  if (classicOnly)
    modeLegend.title =
      "Street uses Classic controls while Arcade shooting is being balanced for matches without goalkeepers.";
  const grid = root.querySelector(".ts-match")!;
  const playerLimit = beatTheClock ? 2 : 4;
  // Upgrade the former controller-only solo slot without creating a keyboard player.
  if (
    initialSeats?.length === 1 &&
    initialSeats[0].device >= 0 &&
    initialSeats[0].sharedController === undefined
  ) {
    initialSeats = [{ ...initialSeats[0], device: -1, sharedController: true }];
  }
  const sides = new Map<number, number>(
    initialSeats?.length
      ? initialSeats.map((s) => [s.device, s.side] as [number, number])
      : [[-1, keyboardSide]],
  );
  // Keyboard and the first available controller are one player until explicitly split.
  let sharedController =
    initialSeats?.find((s) => s.device === -1)?.sharedController ??
    (!initialSeats?.length ||
      (initialSeats.length === 1 && initialSeats[0]?.device === -1));
  const connected = () =>
    Array.from(navigator.getGamepads?.() ?? []).filter(
      (p): p is Gamepad => !!p,
    );
  const sharedPad = () =>
    sharedController ? connected().find((p) => !sides.has(p.index)) : undefined;
  const joinKeyboard = document.createElement("button");
  joinKeyboard.type = "button";
  joinKeyboard.className = "ts-join-keyboard";
  joinKeyboard.textContent = "Join with keyboard";
  const joinHelp = document.createElement("p");
  joinHelp.className = "ts-join-help";
  root.querySelector(".ts-foot")!.before(joinKeyboard, joinHelp);
  function nextNumber() {
    let n = 1;
    while ([...numbers.values()].includes(n)) n++;
    return n;
  }
  function splitKeyboard() {
    const pad = sharedPad();
    if (lockSides) return;
    if (sides.size >= playerLimit) {
      rejectLimit();
      return;
    }
    if (!sides.has(-1)) {
      const n = nextNumber();
      sides.set(-1, 0);
      numbers.set(-1, n);
      modes.set(-1, readPlayerControlMode(n));
      sharedController = false;
      paint();
      return;
    }
    if (!pad) return;
    const side = sides.get(-1) ?? 0,
      number = numbers.get(-1) ?? 1,
      mode = modes.get(-1) ?? readPlayerControlMode(number);
    sides.set(pad.index, side);
    numbers.set(pad.index, number);
    modes.set(pad.index, mode);
    sides.delete(-1);
    numbers.delete(-1);
    modes.delete(-1);
    badges.get(-1)?.remove();
    badges.delete(-1);
    const keyboardNumber = nextNumber();
    sides.set(-1, 0);
    numbers.set(-1, keyboardNumber);
    modes.set(-1, readPlayerControlMode(keyboardNumber));
    sharedController = false;
    paint();
  }
  joinKeyboard.onclick = splitKeyboard;
  const command = (p: Gamepad) =>
    p.buttons[0]?.pressed || p.buttons[9]?.pressed
      ? "start"
      : p.buttons[1]?.pressed
        ? "back"
        : p.buttons[2]?.pressed
          ? "leave"
          : p.buttons[3]?.pressed
            ? "mode"
            : p.buttons[14]?.pressed || p.axes[0] < -0.6
              ? "left"
              : p.buttons[15]?.pressed || p.axes[0] > 0.6
                ? "right"
                : "";
  const held = new Map<number, string>(
    Array.from(navigator.getGamepads?.() ?? [])
      .filter((p): p is Gamepad => !!p)
      .map((p) => [p.index, command(p)]),
  );
  const modes = new Map<number, ShootingMode>(
    (initialSeats ?? []).map((s) => [s.device, s.controlMode]),
  );
  const badges = new Map<number, HTMLElement>();
  const numbers = new Map<number, number>(
    (initialSeats ?? []).map((s) => [s.device, s.number]),
  );
  function reject() {
    const error = root.querySelector<HTMLElement>(".beat-side-error");
    if (!error) return;
    error.hidden = false;
    error.classList.remove("beat-side-pulse");
    void error.offsetWidth;
    error.classList.add("beat-side-pulse");
    audio.menu("close");
  }
  function rejectLimit() {
    root.querySelector<HTMLElement>(".beat-side-error")!.textContent =
      beatTheClock
        ? "BEAT THE CLOCK SUPPORTS UP TO TWO HUMAN PLAYERS."
        : "FOUR PLAYERS MAXIMUM. REMOVE A PLAYER TO FREE A SLOT.";
    reject();
  }
  function removePlayer(device: number) {
    if (lockSides || !sides.has(device)) return;
    sides.delete(device);
    numbers.delete(device);
    modes.delete(device);
    if (device === -1) sharedController = false;
    root.querySelector<HTMLElement>(".beat-side-error")!.hidden = true;
    audio.menu("close");
    paint();
  }
  const valid = () =>
    challengeSide(
      [...sides]
        .filter(([, side]) => side !== 0)
        .map(([, side]) => ({ side: side as -1 | 1 })),
    ) !== null;
  const columns = [-1, 0, 1].map((side) => {
    const card = document.createElement("article");
    if (side) {
      const club = side === -1 ? fixture.home : fixture.away;
      card.innerHTML =
        '<img class="side-crest" src="' +
        club.crest +
        '" alt=""><h2>' +
        club.name +
        '</h2><p class="side-cpu">CPU</p>';
    } else card.setAttribute("aria-label", "Spectate");
    card.onclick = () => {
      choose(-1, side);
      paint();
    };
    grid.append(card);
    return card;
  });
  const layer = document.createElement("div");
  layer.className = "side-badges";
  grid.append(layer);
  function choose(device: number, side: number) {
    if (lockSides || !sides.has(device)) return;
    if (
      beatTheClock &&
      side &&
      [...sides].filter(([id, assigned]) => id !== device && assigned !== 0)
        .length >= 2
    ) {
      root.querySelector<HTMLElement>(".beat-side-error")!.textContent =
        "BEAT THE CLOCK SUPPORTS UP TO TWO HUMAN PLAYERS.";
      reject();
      return;
    }
    if (
      beatTheClock &&
      side &&
      [...sides].some(([id, assigned]) => id !== device && assigned === -side)
    ) {
      root.querySelector<HTMLElement>(".beat-side-error")!.textContent =
        "BEAT THE CLOCK REQUIRES ALL HUMAN PLAYERS ON THE SAME TEAM.";
      reject();
      return;
    }
    sides.set(device, side);
    root
      .querySelector<HTMLElement>(".beat-side-error")
      ?.setAttribute("hidden", "");
  }
  function swapMode(device: number) {
    if (classicOnly) return;
    const number = numbers.get(device);
    if (number === undefined) return;
    const mode = toggleControlMode(modes.get(device)!);
    modes.set(device, mode);
    setPlayerControlMode(number, mode);
    audio.menu("nav");
    paint();
  }
  function paint() {
    joinKeyboard.hidden = lockSides || (sides.has(-1) && !sharedPad());
    joinKeyboard.disabled = sides.size >= playerLimit;
    joinKeyboard.title = joinKeyboard.disabled
      ? "Remove a player to free a slot."
      : "";
    root.querySelector(".achievement-eligibility")?.remove();
    const humans: number[] = [
      ...new Set(
        [...sides.values()]
          .filter((s) => s !== 0)
          .map((s) => (s === -1 ? 0 : 1)),
      ),
    ];
    root.querySelector(".ts-wrap")!.append(
      indicatorElement({
        ...achievementContext,
        humanTeams: humans,
        aiTeams: [0, 1].filter((t) => !humans.includes(t)),
      }),
    );
    for (const [device, badge] of badges)
      if (!sides.has(device)) {
        badge.remove();
        badges.delete(device);
      }
    const counts = [0, 0, 0];
    for (const [device, side] of sides) {
      let badge = badges.get(device);
      if (!badge) {
        let n = numbers.get(device) ?? 1;
        while ([...numbers].some(([id, value]) => id !== device && value === n))
          n++;
        numbers.set(device, n);
        if (!modes.has(device)) modes.set(device, readPlayerControlMode(n));
        badge = document.createElement("span");
        badge.className =
          "side-badge" +
          (device === -1 && sharedController ? " side-badge--shared" : "");
        const label = "P" + n;
        badge.setAttribute(
          "aria-label",
          label +
            " " +
            (device === -1
              ? sharedController
                ? "Keyboard + Controller"
                : "Keyboard"
              : "Controller " + (device + 1)),
        );
        badge.innerHTML =
          "<b>" +
          label +
          '</b><i><img alt="" src="' +
          (device === -1 ? keyboardIcon : gamepadIcon) +
          '">' +
          (device === -1 && sharedController
            ? '<img alt="Controller" src="' + gamepadIcon + '">'
            : "") +
          "</i>";
        const modeButton = document.createElement("button");
        modeButton.type = "button";
        modeButton.className = "side-control-mode";
        modeButton.onclick = (e) => {
          e.stopPropagation();
          swapMode(device);
        };
        const actions = document.createElement("span");
        actions.className = "side-player-actions";
        actions.append(modeButton);
        if (!lockSides) {
          const removeButton = document.createElement("button");
          removeButton.type = "button";
          removeButton.className = "side-remove-player";
          removeButton.textContent = "Remove";
          removeButton.setAttribute("aria-label", "Remove " + label);
          removeButton.onclick = (e) => {
            e.stopPropagation();
            removePlayer(device);
          };
          actions.append(removeButton);
        }
        badge.append(actions);
        badge.style.setProperty("--player-color", playerColor(n));
        badges.set(device, badge);
        layer.append(badge);
      }
      const modeButton =
        badge.querySelector<HTMLButtonElement>(".side-control-mode")!;
      const label = controlModeLabel(
        matchControlMode(modes.get(device)!, classicOnly),
      );
      modeButton.textContent = label;
      modeButton.disabled = classicOnly;
      modeButton.title = classicOnly
        ? "Classic controls are required in Street. Your saved preference is kept for other modes."
        : "";
      modeButton.setAttribute(
        "aria-label",
        "P" +
          numbers.get(device) +
          " control mode: " +
          label +
          ". " +
          (classicOnly ? "Locked for Street" : "Switch control mode"),
      );
      const column = side + 1;
      const row = side ? counts[column] : numbers.get(device)! - 1;
      counts[column]++;
      badge.dataset.side = String(side);
      badge.style.left = [
        "var(--home-center)",
        "50%",
        "calc(100% - var(--home-center))",
      ][column];
      badge.style.top =
        "calc(" +
        row +
        " * var(--slot-height) + " +
        (side ? "var(--team-offset)" : "0px") +
        ")";
    }
    layer.style.height =
      "calc(var(--slot-height) * " +
      Math.max(4, ...numbers.values(), counts[0], counts[2]) +
      " + var(--team-offset))";
    for (const i of [0, 2])
      columns[i].querySelector<HTMLElement>(".side-cpu")!.hidden =
        counts[i] > 0;
    if (beatTheClock)
      root.querySelector<HTMLButtonElement>(".ts-next")!.disabled = !valid();
  }
  document.body.append(root);
  return new Promise((resolve) => {
    let frame = 0,
      done = false;
    function finish(back = false) {
      if (done) return;
      if (!back && sides.size > playerLimit) {
        rejectLimit();
        return;
      }
      if (beatTheClock && !back && !valid()) {
        root.querySelector<HTMLElement>(".beat-side-error")!.textContent =
          "CHOOSE A TEAM TO CONTINUE.";
        reject();
        return;
      }
      done = true;
      cancelAnimationFrame(frame);
      removeEventListener("keydown", key);
      root.remove();
      if (lockSides && initialSeats) {
        resolve(
          back
            ? null
            : initialSeats.map((seat) => ({
                ...seat,
                controlMode: matchControlMode(
                  modes.get(seat.device) ?? seat.controlMode,
                  classicOnly,
                ),
              })),
        );
        return;
      }
      resolve(
        back
          ? null
          : [...sides].flatMap(([device, side]) =>
              side
                ? [
                    {
                      device,
                      sharedController: device === -1 && sharedController,
                      side: side as -1 | 1,
                      number: numbers.get(device)!,
                      actor: -1,
                      controlMode: matchControlMode(
                        modes.get(device)!,
                        classicOnly,
                      ),
                    },
                  ]
                : [],
            ),
      );
    }
    function move(id: number, dir: number) {
      choose(id, Math.max(-1, Math.min(1, (sides.get(id) ?? 0) + dir)));
      paint();
    }
    function key(e: KeyboardEvent) {
      if (e.repeat) return;
      if (e.code === "Delete" || e.code === "Backspace") {
        e.preventDefault();
        removePlayer(-1);
      } else if (e.code === "KeyY") {
        e.preventDefault();
        swapMode(-1);
      } else if (e.code === "Escape") finish(true);
      else if (e.code === "Enter") {
        e.preventDefault();
        const target = e.target as HTMLElement;
        if (
          target.closest(
            ".side-control-mode,.ts-control-mode,.ts-join-keyboard,.side-remove-player",
          )
        )
          target.click();
        else finish(target.closest(".ts-back") !== null);
      } else if (["ArrowLeft", "KeyA", "ArrowRight", "KeyD"].includes(e.code)) {
        e.preventDefault();
        move(-1, ["ArrowLeft", "KeyA"].includes(e.code) ? -1 : 1);
      }
    }
    function poll() {
      const pads = Array.from(navigator.getGamepads?.() ?? []).filter(
        (p): p is Gamepad => !!p,
      );
      joinLegend.hidden = leaveLegend.hidden =
        lockSides || !pads.some((p) => p.connected !== false);
      // Disconnection does not remove a player or change their team.
      const paired = sharedPad()?.index;
      joinKeyboard.hidden =
        lockSides || (sides.has(-1) && paired === undefined);
      for (const p of pads) {
        const cmd = command(p);
        const id = p.index === paired ? -1 : p.index;
        if (!sides.has(id)) {
          if (
            !lockSides &&
            p.buttons[9]?.pressed &&
            held.get(p.index) !== cmd
          ) {
            if (sides.size >= playerLimit) rejectLimit();
            else {
              sides.set(id, 0);
              numbers.set(id, nextNumber());
              root.querySelector<HTMLElement>(".beat-side-error")!.hidden =
                true;
              paint();
            }
          }
        } else if (cmd && held.get(p.index) !== cmd) {
          if (cmd === "start" || cmd === "back") {
            finish(cmd === "back");
            if (done) return;
          } else if (cmd === "leave") removePlayer(id);
          else if (cmd === "mode") swapMode(id);
          else if (cmd === "left" || cmd === "right")
            move(id, cmd === "left" ? -1 : 1);
        }
        held.set(p.index, cmd);
      }
      frame = requestAnimationFrame(poll);
    }
    root
      .querySelector(".ts-back")!
      .addEventListener("click", () => finish(true));
    root
      .querySelector(".ts-control-mode")!
      .addEventListener("click", () => swapMode(-1));
    root.querySelector(".ts-next")!.addEventListener("click", () => finish());
    addEventListener("keydown", key);
    paint();
    poll();
  });
}
