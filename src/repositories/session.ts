import type { Capture, Clock } from "../services/capture-service";
const memory = new Map<string, string>();
let blocked = false;
function read<T>(key: string, fallback: T): T {
  try {
    const raw = blocked ? memory.get(key) : sessionStorage.getItem(key);
    if (!raw) return fallback;
    memory.set(key, raw);
    return JSON.parse(raw) as T;
  } catch {
    blocked = true;
    return fallback;
  }
}
function write(key: string, value: unknown) {
  const raw = JSON.stringify(value);
  memory.set(key, raw);
  try {
    sessionStorage.setItem(key, raw);
  } catch {
    blocked = true;
  }
  return !blocked;
}
export const loadClock = () => read<Clock | null>("brewlog.timer", null);
export const saveClock = (c: Clock | null) => write("brewlog.timer", c);
export const captures = () => read<Capture[]>("brewlog.captures", []);
export const removeCapture = (id: string) =>
  write(
    "brewlog.captures",
    captures().filter((v) => v.id !== id),
  );
export const saveCapture = (c: Capture) =>
  write("brewlog.captures", [c, ...captures().filter((v) => v.id !== c.id)]);
