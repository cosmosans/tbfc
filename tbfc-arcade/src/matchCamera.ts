export type CameraId =
  | "sideline"
  | "end"
  | "broadcast"
  | "tactical"
  | "pro"
  | "spectator";
export const cameraOptions = [
  {
    id: "sideline",
    label: "Sideline",
    description: "The familiar shared view across the pitch.",
    solo: false,
  },
  {
    id: "end",
    label: "End to End",
    description: "Follow play toward the attacking goal.",
    solo: false,
  },
  {
    id: "broadcast",
    label: "Broadcast",
    description: "A lower, closer television-style sideline view.",
    solo: true,
  },
  {
    id: "tactical",
    label: "Tactical",
    description: "A high, wide view for spotting runs and passing lanes.",
    solo: true,
  },
  {
    id: "pro",
    label: "Pro",
    description:
      "A close over the shoulder view for a more immersive solo match.",
    solo: true,
  },
  {
    id: "spectator",
    label: "Spectator",
    description: "Walk outside the pitch with LS and look around with RS.",
    solo: true,
  },
] as const;
export function availableCameras(multiplayer: boolean, canSpectate = false) {
  return cameraOptions.filter(
    (c) => (!multiplayer || !c.solo) && (c.id !== "spectator" || canSpectate),
  );
}
export function validCamera(
  id: string | null,
  multiplayer: boolean,
  canSpectate = false,
): CameraId {
  return (
    availableCameras(multiplayer, canSpectate).find((c) => c.id === id)?.id ??
    "sideline"
  );
}
export function readCamera(multiplayer: boolean): CameraId {
  try {
    return validCamera(localStorage.getItem("tbfc-match-camera"), multiplayer);
  } catch {
    return "sideline";
  }
}
export function saveCamera(id: CameraId) {
  if (id === "spectator") return;
  try {
    localStorage.setItem("tbfc-match-camera", id);
  } catch {}
}
export function cameraView(id: CameraId, street: boolean) {
  const distance = street ? Math.hypot(15, 4) : Math.hypot(16, 5);
  const base = {
    label: cameraOptions.find((c) => c.id === id)!.label,
    end: false,
    along: 0,
    side: distance,
    height: street ? 8 : 7,
    fov: street ? 46 : 44,
  };
  switch (id) {
    case "end":
      return { ...base, end: true, along: -distance, side: 0 };
    case "broadcast":
      return { ...base, side: distance * 0.85, height: 5.5, fov: 48 };
    case "tactical":
      return { ...base, side: distance * 1.15, height: 18, fov: 52 };
    case "pro":
      return { ...base, end: true, along: -10, side: 0, height: 4, fov: 58 };
    default:
      return base;
  }
}
export type CameraControl = {
  current: () => CameraId;
  multiplayer: () => boolean;
  canSpectate?: () => boolean;
  change: (id: CameraId) => void;
};
export function cameraButton(control: CameraControl, badge: string) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.camera = "";
  const sync = () => {
    const c = cameraOptions.find((c) => c.id === control.current())!;
    button.innerHTML = badge + " Camera <b>•</b> " + c.label;
    button.title = c.description;
    button.setAttribute(
      "aria-label",
      "Camera: " + c.label + ". Select to change. " + c.description,
    );
  };
  button.onclick = () => {
    const choices = availableCameras(
      control.multiplayer(),
      control.canSpectate?.() ?? false,
    );
    control.change(
      choices[
        (choices.findIndex((c) => c.id === control.current()) + 1) %
          choices.length
      ].id,
    );
    sync();
  };
  sync();
  return button;
}
