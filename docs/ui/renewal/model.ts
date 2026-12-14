import type { FlavorSelection } from "../../../src/components/FlavorPicker";

export type Cup = {
  bean: string;
  recipe: number;
  ml: string;
  temp: string;
  seconds: string;
  rating: string;
  suggest?: number;
  partial?: boolean;
  parent?: number;
  note: string;
  change: string;
};
export type Taste = {
  flavors: FlavorSelection;
  scores: string[];
  note: string;
};
export const emptyTaste = (): Taste => ({
  flavors: {},
  scores: Array(7).fill(""),
  note: "",
});
export const blank = (bean: string, recipe = 0): Cup => ({
  bean,
  recipe,
  ml: "",
  temp: "",
  seconds: "",
  rating: "",
  note: "",
  change: "",
});
export const clock = (recipe = 0) => ({
  recipe,
  index: 0,
  left: -1,
  end: 0,
  elapsed: 0,
  done: false,
  started: false,
});
export type Clock = ReturnType<typeof clock>;
export function remaining(c: Clock, duration: number) {
  return c.end
    ? Math.max(0, c.end - Date.now())
    : c.left < 0
      ? duration
      : c.left;
}
const bean = "Ethiopia Guji";
export function initial(fresh = false) {
  const first = { ...blank(bean), ml: "240", temp: "92", seconds: "210" };
  const cups: Cup[] = fresh
    ? []
    : [first, { ...first, parent: 0, ml: "242", temp: "90", change: "temp" }];
  return {
    beans: fresh ? [] : [bean],
    cups,
    clock: clock(),
    draft: null as Cup | null,
    tastes: {} as Record<number, Taste[]>,
    pending: {} as Record<number, Taste>,
  };
}
export const key = "brewlog-prototype-2";
export function read() {
  try {
    return (
      (JSON.parse(sessionStorage.getItem(key) ?? "null") as ReturnType<
        typeof initial
      > | null) ?? initial()
    );
  } catch {
    return initial();
  }
}
export function write(state: ReturnType<typeof initial>) {
  try {
    sessionStorage.setItem(key, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
