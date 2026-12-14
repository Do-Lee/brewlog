import { expect, test } from "vitest";
import ko from "./ko.json";
import en from "./en.json";
import { translate } from "./index";

test("all messages have matching keys and substitutions in both languages", () => {
  expect(Object.keys(ko).sort()).toEqual(Object.keys(en).sort());
  for (const key of Object.keys(ko) as (keyof typeof ko)[]) {
    const tokens = (text: string) => text.match(/\{\d+\}/g)?.sort() ?? [];
    expect(tokens(ko[key]), key).toEqual(tokens(en[key]));
    expect(en[key].trim(), key).not.toBe("");
  }
  expect(translate("en", "suggest.brew-0-again", "원두 {0}")).toBe("Brew 원두 {0} again");
});
