import { padBadge } from "./screenUI";
export function settingsControlsGuide(controllerConnected = true) {
  const keyboard: Record<string, string> = {
    A: "J / E", B: "Space", X: "K", Y: "U",
    LS: "WASD / Arrows", RT: "Shift", LB: "Q / Tab", RB: "H", Menu: "Esc",
  };
  const badge = (key: string) => controllerConnected
    ? padBadge(key)
    : `<kbd class="settings-key-hint">${keyboard[key] ?? key}</kbd>`;
  const instructions = (text: string) => controllerConnected ? text : text
    .replace(/\bLS\b/g, "WASD or the arrow keys")
    .replace(/\bRB\b/g, "H")
    .replace(/\bA\b/g, "J or E")
    .replace(/\bB\b/g, "Space")
    .replace(/\bX\b/g, "K")
    .replace(/\bY\b/g, "U")
    .replace(/sweep the left stick/g, "change your aim with WASD or the arrow keys");
  const rows = [
    [
      "A",
      "Pass",
      "Aim with LS and tap A. Power is automatic; the highlighted recipient is your intended target.",
      "Aim with LS, hold to charge your pass, then release.",
    ],
    [
      "B",
      "Shoot",
      "Tap B for an immediate shot with automatic power. Tap before contact to queue a finish.",
      "Hold B to build shot power, then release to shoot.",
    ],
    [
      "X",
      "Cross / lob",
      "Aim and tap X for an automatically powered lofted delivery.",
      "Use the original lofted delivery controls, with manual power and timing.",
    ],
    [
      "Y",
      "Through ball",
      "Aim and tap Y to play an automatically powered ball into space.",
      "Use manual delivery power and timing to play into space.",
    ],
    [
      "RB",
      "Shot curve",
      `${badge("RB")} + ${badge("B")}: hold ${controllerConnected ? "RB" : "H"} when shooting to add curve.`,
      "While holding B, sweep the left stick to shape the shot, then release.",
    ],
  ];
  const common = [
    ["LS", "Move & aim", "Move your player and aim passes or shots."],
    ["RT", "Sprint", "Hold to sprint while moving. Watch your stamina."],
    [
      "LB",
      "Switch player",
      "Change the controlled player when switching is available.",
    ],
    [
      "RS",
      "Directional switch",
      "Push toward a teammate. The Right Stick Switching option sets whether that direction starts at your player or the ball.",
    ],
    [
      "Y",
      "Charge keeper",
      "When defending, bring the goalkeeper out to challenge.",
    ],
    [
      "Menu",
      "Pause",
      "Pause the match to resume, open Settings, or access match options.",
    ],
  ];
  return `<section class="settings-controls-guide" data-input="${controllerConnected ? "controller" : "keyboard"}" aria-label="Controller and keyboard guide">
    <h2>KNOW YOUR CONTROLS</h2><p>Same buttons. Two ways to play. Choose a default for each player above, or change their style with ${controllerConnected ? badge("Y") : '<kbd class="settings-key-hint">Y</kbd>'} on Side Select. Street uses Classic controls.</p>
    <div class="settings-mode-summary"><article><h3>ARCADE</h3><p>Tap and go. The game handles power so you can focus on the target and timing.</p></article><article><h3>CLASSIC</h3><p>Take control of power and shot shape with manual charging and timing.</p></article></div>
    <table class="settings-control-table"><thead><tr><th scope="col">WITH THE BALL</th><th scope="col">ARCADE</th><th scope="col">CLASSIC</th></tr></thead><tbody>${rows.map(([key, label, arcade, classic]) => `<tr><th scope="row">${badge(key)} <span>${label}</span></th><td>${key === "RB" ? arcade : instructions(arcade)}</td><td>${instructions(classic)}</td></tr>`).join("")}</tbody></table>
    <h2>IN BOTH MODES</h2><div class="settings-common-controls">${common.filter(([key]) => controllerConnected || key !== "RS").map(([key, label, description]) => `<article>${badge(key)}<div><h3>${label}</h3><p>${description}</p></div></article>`).join("")}</div>
    <h2>PLAY AS BURNER</h2>
    <p>When you control your career Burner and a teammate has the ball, use these buttons to ask for the next play.</p>
    <div class="settings-common-controls">
      <article>${badge("A")}<div><h3>Call for Pass</h3><p>Ask the teammate with the ball to pass to your Burner. Move into space to give them a clear passing option.</p></div></article>
      <article>${badge("B")}<div><h3>Encourage Teammate to Shoot</h3><p>Urge the teammate with the ball to take a shot. Use it when they have an opening toward goal.</p></div></article>
    </div>
     <div class="settings-guide-note"><h3>KEYBOARD</h3><p><kbd>WASD</kbd> Move · <kbd>Shift</kbd> Sprint · <kbd>J / E</kbd> Pass · <kbd>Space</kbd> Shoot · <kbd>H + Space</kbd> Shot curve · <kbd>K</kbd> Cross / lob · <kbd>U</kbd> Through ball · <kbd>Q / Tab</kbd> Switch player · <kbd>Esc</kbd> Pause.</p><p>Arcade taps and Classic charging follow the same rules on keyboard. Mouse and keyboard remain available throughout Settings.</p></div>
  </section>`;
}
