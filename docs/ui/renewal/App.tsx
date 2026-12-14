import { useState, useEffect } from "react";
import { HashRouter, useNavigate, useLocation, Link } from "react-router-dom";
import { AppShell } from "@astryxdesign/core/AppShell";
import {
  SideNav,
  SideNavHeading,
  SideNavItem,
  SideNavSection,
} from "@astryxdesign/core/SideNav";
import { Layout } from "@astryxdesign/core/Layout";
import { LinkProvider } from "@astryxdesign/core/Link";
import { Button } from "@astryxdesign/core/Button";
import { AppLink } from "../../../src/components/AppLink";
import { BottomNav } from "../../../src/components/BottomNav";
import { RouteFocus } from "../../../src/components/RouteFocus";
import {
  FlavorPicker,
  flavorLabel,
} from "../../../src/components/FlavorPicker";
import { getLocale, setLocale, t } from "../../../src/i18n";
import { starterRecipes } from "../../../src/models/onboarding-recipes";
import { formatDuration } from "../../../src/services/timer-service";
import {
  blank,
  initial,
  read,
  write,
  clock,
  remaining,
  emptyTaste,
  type Cup,
  type Taste,
  type Clock,
} from "./model";
import "./design.css";

const tr = (ko: string, en: string) => (getLocale() === "ko" ? ko : en);
const tabs = ["/", "/logs", "/timer", "/recipes", "/beans"];
const nav = [
  "nav.home",
  "nav.logs",
  "nav.timer",
  "nav.recipes",
  "nav.beans",
] as const;
export default function App() {
  return (
    <HashRouter>
      <LinkProvider component={AppLink}>
        <Demo />
      </LinkProvider>
    </HashRouter>
  );
}
function Demo() {
  const go = useNavigate(),
    { pathname: path, search } = useLocation();
  useEffect(() => {
    const nav = document.querySelector(".bottom-nav");
    if (!nav) return;
    const observer = new ResizeObserver(() =>
      document.documentElement.style.setProperty(
        "--tab-space",
        nav.getBoundingClientRect().height + "px",
      ),
    );
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);
  const [s, update] = useState(read),
    [error, fail] = useState(false),
    [name, setName] = useState("");
  const [conflict, ask] = useState<Cup | null>(null);
  const [filter, filterBy] = useState("");
  const [, tick] = useState(0);
  const { cups, beans, draft, clock: c } = s;
  useEffect(() => {
    if (c.end) {
      const id = setInterval(() => tick(Date.now()), 200);
      return () => clearInterval(id);
    }
  }, [c.end]);
  useEffect(() => {
    document.querySelector(".astryx-layout-content")?.scrollTo(0, 0);
    ask(null);
  }, [path, search]);
  function save(p: Partial<typeof s>) {
    const next = { ...s, ...p };
    update(next);
    fail(!write(next));
  }
  const recipes = starterRecipes(getLocale()).slice(0, 2);
  const params = new URLSearchParams(search);
  const id = Number(params.get("id") ?? cups.length - 1),
    cup = cups[id],
    last = cups.length - 1;
  const action = (
    label: string,
    fn: () => void,
    primary = false,
    disabled = false,
  ) => (
    <Button
      type="button"
      label={label}
      onClick={fn}
      variant={primary ? "primary" : "secondary"}
      isDisabled={disabled}
    />
  );
  const missing = tr("미기록", "Not recorded");
  const measure = (v: string, unit: string) => (v ? v + " " + unit : missing);
  const temp = tr("수온", "Water temperature"),
    volume = tr("실제 컵 (ml)", "Measured cup (ml)"),
    time = tr("추출 시간 (초)", "Brew time (s)");
  const taste = tr("테이스팅", "Tasting"),
    compare = tr("이전 잔과 비교", "Compare with parent"),
    quick = tr("빠른 기록", "Quick log");
  const again = tr("한 가지만 바꿔 다시", "Change one variable"),
    add = tr("첫 원두 등록", "Add first bean");
  const start = (d: Cup) => {
    if (draft) {
      ask(d);
      return;
    }
    open(d);
  };
  function open(d: Cup) {
    save({ draft: d });
    go(d.bean ? "/quick" : "/beans?new=1");
  }
  const repeat = (i: number) =>
    start({
      ...blank(cups[i].bean, cups[i].recipe),
      temp: cups[i].temp,
      parent: i,
    });
  const heading = (title: string, sub?: string) => (
    <header>
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </header>
  );
  const summary = (i: number) => (
    <Link key={i} className="entry" to={"/logs/" + i}>
      <small>#{String(i + 1).padStart(2, "0")}</small>
      <strong>
        {cups[i].bean}
        <small>{recipes[cups[i].recipe].name}</small>
      </strong>
      <b>
        {measure(cups[i].temp, "°C")}
        <small>{measure(cups[i].ml, "ml")}</small>
      </b>
    </Link>
  );
  const scores = [
    tr("산미", "Acidity"),
    tr("단맛", "Sweetness"),
    tr("쓴맛", "Bitterness"),
    tr("바디", "Body"),
    tr("향", "Aroma"),
    tr("여운", "Aftertaste"),
    tr("시음 종합", "Overall tasting"),
  ];
  function rating(label: string, value: string, set: (v: string) => void) {
    return (
      <fieldset>
        <legend>{label}</legend>
        <section className="scale">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              type="button"
              key={n}
              aria-pressed={value === String(n)}
              onClick={() => set(value === String(n) ? "" : String(n))}
            >
              {n}
            </button>
          ))}
        </section>
      </fieldset>
    );
  }
  const detail = (i: number) => {
    const v = cups[i];
    if (!v) return home();
    return (
      <>
        {heading(v.bean, "#" + (i + 1) + " · " + recipes[v.recipe].name)}
        <section className="pair">
          <strong>{measure(v.temp, "°C")}</strong>
          <strong>{measure(v.ml, "ml")}</strong>
        </section>
        <p>
          {measure(v.seconds, "s")} · {tr("브루 평점", "Brew rating")}{" "}
          {measure(v.rating, "/ 5")}
        </p>
        {v.note && <p>{v.note}</p>}
        {v.parent != null &&
          action(compare, () => go("/compare?id=" + i), true)}
        {action(
          tr("테이스팅 추가", "Add tasting"),
          () => go("/taste?id=" + i),
          v.parent == null,
        )}
        {action(again, () => repeat(i))}
        {s.tastes[i]?.map((a, j) => (
          <article key={j}>
            <h2>
              {tr("내 평가", "My tasting")} {j + 1}
            </h2>
            {Object.entries(a.flavors).flatMap(([k, vs]) =>
              vs.map((v) => <p key={k + v}>{flavorLabel(k, v)}</p>),
            )}
            <p>
              {a.scores
                .map((v, k) => (v ? scores[k] + " " + v : ""))
                .filter(Boolean)
                .join(" · ")}
            </p>
            {a.note}
          </article>
        ))}
      </>
    );
  };
  function home() {
    const v = cups[last];
    return (
      <>
        {heading(
          draft
            ? tr("마저 기록할까요?", "Finish your log?")
            : !beans.length
              ? tr("어떤 원두를 쓰나요?", "Which beans?")
              : v
                ? tr("다음 한 잔", "Next brew")
                : quick,
        )}
        {draft ? (
          <>
            <p>
              {draft.bean} · {recipes[draft.recipe].name}
            </p>
            {action(
              tr("기록 이어쓰기", "Resume log"),
              () => go(draft.bean ? "/quick" : "/beans?new=1"),
              true,
            )}
          </>
        ) : !beans.length ? (
          action(add, () => start(blank("")), true)
        ) : v ? (
          <article className="hero">
            <svg aria-hidden="true" viewBox="0 0 110 110">
              <ellipse cx="55" cy="55" rx="46" ry="48" />
              <path d="M90 49h8a8 8 0 010 16h-8M20 55a35 35 0 1070 0 35 35 0 10-70 0M29 55a26 26 0 1052 0 26 26 0 10-52 0M35 51Q40 37 54 36" />
            </svg>
            <small>
              {tr("지난 브루", "Latest brew")} · #{last + 1}
            </small>
            <h2>{v.bean}</h2>
            <p>{recipes[v.recipe].name}</p>
            <strong>
              {measure(v.temp, "°C")} · {measure(v.ml, "ml")}
            </strong>
            {action(again, () => repeat(last), true)}
          </article>
        ) : null}
        {beans.length > 0 && (
          <section className="buttons">
            {action(quick, () => start(blank(beans[0])), !v && !draft)}
            {action(tr("타이머 열기", "Open timer"), () => go("/timer"))}
          </section>
        )}
        {v && (
          <section>
            <h2>{tr("최근 기록", "Recent brews")}</h2>
            {cups
              .map((_, i) => i)
              .reverse()
              .slice(0, 3)
              .map(summary)}
          </section>
        )}
        {v?.parent != null && action(compare, () => go("/compare?id=" + last))}
        <details>
          <summary>{tr("체험 데이터 설정", "Demo data")}</summary>
          <p>
            {tr(
              "현재 탭의 체험 기록만 교체합니다.",
              "Replaces demo data in this tab only.",
            )}
          </p>
          {action(tr("첫 사용자로 시작", "Start empty"), () => {
            save(initial(true));
            filterBy("");
          })}
          {action(tr("예시 복원", "Restore sample"), () => {
            save(initial());
            filterBy("");
          })}
        </details>
      </>
    );
  }
  function timer() {
    const r = recipes[c.recipe],
      st = r.steps[c.index],
      next = r.steps[c.index + 1];
    const total =
      1000 * (st.durationS - (r.steps[c.index - 1]?.durationS ?? 0));
    const left = remaining(c, total),
      finished = c.done || (!next && left === 0);
    const elapsed = c.done ? c.elapsed : c.elapsed + total - left;
    const change = (patch: Partial<Clock>) =>
      save({ clock: { ...c, ...patch } });
    const setRecipe = (i: number) => {
      if (
        (!c.started && !c.index) ||
        finished ||
        confirm(tr("진행 중인 추출을 초기화할까요?", "Reset this brew?"))
      )
        save({ clock: clock(i) });
    };
    return (
      <>
        {heading(
          finished
            ? tr("추출 완료", "Brew complete")
            : tr("브루 타이머", "Brew timer"),
        )}
        <select
          aria-label={tr("레시피", "Recipe")}
          value={c.recipe}
          onChange={(e) => setRecipe(+e.target.value)}
        >
          {recipes.map((v, i) => (
            <option key={i} value={i}>
              {v.name}
            </option>
          ))}
        </select>
        <section className="dial">
          <strong aria-live="polite">
            {c.index + 1} / {r.steps.length} · {st.title}
          </strong>
          <time role="timer">{formatDuration(finished ? 0 : left)}</time>
          <progress
            value={finished ? 1 : 1 - left / total}
            max={1}
            aria-label={tr("단계 진행", "Step progress")}
          />
          {finished ? (
            <p>
              {tr("측정 시간", "Measured time")} {Math.floor(elapsed / 1000)} s
            </p>
          ) : (
            <>
              <p>{st.instruction}</p>
              <h2>
                {tr("누적 목표", "Target total")} {st.targetWaterG} g
              </h2>
              {next && (
                <small>
                  {tr("다음", "Next")} · {next.title} {next.targetWaterG} g
                </small>
              )}
            </>
          )}
        </section>
        {!finished &&
          left > 0 &&
          action(
            c.end
              ? tr("일시정지", "Pause")
              : c.started
                ? tr("계속", "Resume")
                : tr("시작", "Start"),
            () =>
              change(
                c.end
                  ? { end: 0, left }
                  : { started: true, end: Date.now() + left },
              ),
            true,
          )}
        {!finished &&
          action(
            next
              ? tr("다음 단계", "Next step")
              : tr("추출 완료", "Finish brew"),
            () =>
              change(
                next
                  ? {
                      index: c.index + 1,
                      left: -1,
                      end: 0,
                      elapsed,
                      started: false,
                    }
                  : { done: true, left: 0, end: 0, elapsed },
              ),
            !left,
          )}
        {action(
          tr("기록 열기", "Open log"),
          () => {
            const d = {
              ...blank(beans[0] ?? "", c.recipe),
              suggest: Math.floor(elapsed / 1000),
              partial: !finished,
            };
            if (draft) {
              if (c.end) change({ left, end: 0 });
              ask(d);
            } else {
              save({ draft: d, clock: { ...c, left, end: 0, done: finished } });
              go(d.bean ? "/quick?timer=1" : "/beans?new=1");
            }
          },
          finished,
        )}
        {action(tr("처음부터", "Reset"), () => setRecipe(c.recipe))}
      </>
    );
  }
  function form(d: Cup) {
    const parent = d.parent != null ? cups[d.parent] : null;
    const set = (p: Partial<Cup>) => save({ draft: { ...d, ...p } });
    const field = (label: string, k: "temp" | "seconds" | "ml") => (
      <label>
        {label}
        <input
          type="number"
          inputMode="decimal"
          min="0.01"
          step="any"
          value={d[k]}
          onChange={(e) => set({ [k]: e.target.value })}
        />
      </label>
    );
    const valid =
      !parent ||
      d.change === "none" ||
      (d.change === "temp" &&
        Number(d.temp) > 0 &&
        Number(d.temp) !== Number(parent.temp));
    return (
      <>
        {heading(
          quick,
          parent ? d.bean + " · " + recipes[d.recipe].name : undefined,
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid || !d.bean) return;
            save({
              cups: [...cups, { ...d, suggest: undefined }],
              draft: null,
            });
            go("/logs/" + cups.length, { replace: true });
          }}
        >
          {parent ? (
            <>
              <fieldset>
                <legend>{tr("이번 기록만", "This brew only")}</legend>
                <section className="buttons">
                  {action(
                    temp,
                    () => set({ change: "temp", temp: "" }),
                    d.change === "temp",
                  )}
                  {action(
                    tr("변경 없음", "No change"),
                    () => set({ change: "none", temp: parent.temp }),
                    d.change === "none",
                  )}
                </section>
              </fieldset>
              {d.change === "temp" && field(temp + " (°C)", "temp")}
            </>
          ) : (
            <>
              <label>
                {t("nav.beans")}
                <select
                  value={d.bean}
                  onChange={(e) => set({ bean: e.target.value })}
                >
                  {beans.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
              <label>
                {t("nav.recipes")}
                <select
                  value={d.recipe}
                  onChange={(e) =>
                    set({ recipe: +e.target.value, suggest: undefined })
                  }
                >
                  {recipes.map((r, i) => (
                    <option key={i} value={i}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          <small>
            {tr("계획", "Plan")} · {recipes[d.recipe].doseG} g /{" "}
            {recipes[d.recipe].waterG} g · {tr("목표 컵", "Target cup")}{" "}
            {recipes[d.recipe].targetCupMl} ml
          </small>
          <section className="fields">
            {field(volume, "ml")}
            {field(time, "seconds")}
          </section>
          {!!d.suggest &&
            action(
              (d.partial
                ? tr("중간 측정 적용", "Apply partial time")
                : tr("측정 시간 적용", "Apply measured time")) +
                " · " +
                d.suggest +
                " s",
              () => set({ seconds: String(d.suggest) }),
            )}
          <details>
            <summary>{tr("추출 조건과 평점", "Conditions & rating")}</summary>
            {!parent && field(temp + " (°C)", "temp")}
            {rating(tr("브루 평점", "Brew rating"), d.rating, (rating) =>
              set({ rating }),
            )}
            <label>
              {tr("메모", "Notes")}
              <input
                value={d.note}
                onChange={(e) => set({ note: e.target.value })}
              />
            </label>
          </details>
          {parent && (
            <p role="status">
              {tr("이번 기록만", "This brew only")} ·{" "}
              {d.change === "temp"
                ? temp +
                  " " +
                  measure(parent.temp, "°C") +
                  " → " +
                  measure(d.temp, "°C")
                : d.change
                  ? tr("변경 없음", "No change")
                  : tr("변경 여부를 선택하세요", "Choose a change")}
            </p>
          )}
          <Button
            type="submit"
            variant="primary"
            label={tr("기록 저장", "Save log")}
            isDisabled={!valid}
          />
        </form>
        {action(tr("초안 버리기", "Discard draft"), () => {
          if (
            confirm(tr("작성 중인 기록을 버릴까요?", "Discard this draft?"))
          ) {
            save({ draft: null });
            go("/");
          }
        })}
      </>
    );
  }
  function tasting() {
    const a = s.pending[id] ?? emptyTaste();
    const set = (p: Partial<Taste>) =>
      save({ pending: { ...s.pending, [id]: { ...a, ...p } } });
    return (
      <>
        {heading(taste, cup.bean + " · #" + (id + 1))}
        <FlavorPicker
          selected={a.flavors}
          onChange={(flavors) => set({ flavors })}
        />
        <label>
          {tr("내 메모", "My notes")}
          <input
            value={a.note}
            onChange={(e) => set({ note: e.target.value })}
          />
        </label>
        <details>
          <summary>
            {tr("감각 점수", "Sensory scores")} ·{" "}
            {a.scores.filter(Boolean).length}/7
          </summary>
          {scores.map((v, i) => (
            <section key={v}>
              {rating(v, a.scores[i], (n) =>
                set({ scores: a.scores.map((x, k) => (i === k ? n : x)) }),
              )}
            </section>
          ))}
        </details>
        <details>
          <summary>{tr("로스터 표기 보기", "View roaster notes")}</summary>
          {cup.bean === "Ethiopia Guji"
            ? tr("과일 · 레몬", "Fruity · Lemon")
            : missing}
        </details>
        <section className="save">
          {action(
            tr("평가 저장", "Save tasting"),
            () => {
              const pending = { ...s.pending };
              delete pending[id];
              save({
                pending,
                tastes: { ...s.tastes, [id]: [...(s.tastes[id] ?? []), a] },
              });
              go("/logs/" + id, { replace: true });
            },
            true,
            !a.note.trim() &&
              !a.scores.some(Boolean) &&
              !Object.values(a.flavors).flat().length,
          )}
        </section>
      </>
    );
  }
  function comparison() {
    if (cup?.parent == null)
      return (
        <>
          {heading(compare)}
          {cups.map(
            (x, i) =>
              x.parent != null && (
                <Link key={i} to={"/compare?id=" + i}>
                  #{i + 1} · {x.bean}
                </Link>
              ),
          )}
        </>
      );
    const p = cups[cup.parent];
    return (
      <>
        {heading(compare, cup.bean + " · " + recipes[cup.recipe].name)}
        <article className="hero">
          <small>
            {cup.change === "none" ? tr("변경 없음", "No change") : temp}
          </small>
          <h2>
            {measure(p.temp, "°C")} → {measure(cup.temp, "°C")}
          </h2>
          {p.temp && cup.temp && (
            <strong>
              {+(Number(cup.temp) - Number(p.temp)).toFixed(2)} °C
            </strong>
          )}
        </article>
        <table>
          <thead>
            <tr>
              <th>{tr("항목", "Metric")}</th>
              <th>
                {tr("이전", "Before")} #{cup.parent + 1}
              </th>
              <th>
                {tr("이번", "Now")} #{id + 1}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th>{tr("목표 컵 (ml)", "Target (ml)")}</th>
              <td>{recipes[p.recipe].targetCupMl}</td>
              <td>{recipes[cup.recipe].targetCupMl}</td>
            </tr>
            {(
              [
                [volume, "ml"],
                [time, "seconds"],
                [tr("브루 평점", "Brew rating"), "rating"],
              ] as const
            ).map(([label, k]) => (
              <tr key={k}>
                <th>{label}</th>
                <td>{p[k] || missing}</td>
                <td>{cup[k] || missing}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {action(again, () => repeat(id), true)}
        {action(taste, () => go("/taste?id=" + id))}
      </>
    );
  }
  function page() {
    if (conflict)
      return (
        <>
          {heading(
            tr("작성 중인 기록이 있어요", "Draft in progress"),
            draft?.bean,
          )}
          {action(
            tr("기록 이어쓰기", "Resume log"),
            () => {
              ask(null);
              go(draft?.bean ? "/quick" : "/beans?new=1");
            },
            true,
          )}
          {action(tr("취소", "Cancel"), () => ask(null))}
        </>
      );
    if (path === "/timer") return timer();
    if (path === "/quick" && (draft || beans.length))
      return form(draft ?? blank(beans[0]));
    if (path === "/taste" && cup) return tasting();
    if (path === "/compare") return comparison();
    if (path.startsWith("/logs/")) return detail(Number(path.split("/")[2]));
    if (path === "/logs")
      return (
        <>
          {heading(t("nav.logs"))}
          {action(quick, () => start(blank(beans[0] ?? "")), true)}
          {filter && action(filter + " ×", () => filterBy(""))}
          {cups
            .map((v, i) => (!filter || v.bean === filter ? summary(i) : null))
            .reverse()}
        </>
      );
    if (path === "/recipes")
      return (
        <>
          {heading(t("nav.recipes"))}
          {recipes.map((r, i) => (
            <article key={r.name}>
              <h2>{r.name}</h2>
              <p>
                {r.doseG} g · {r.waterG} g ·{" "}
                {formatDuration(r.steps.at(-1)!.durationS * 1000)}
              </p>
              <section className="buttons">
                {action(
                  t("nav.timer"),
                  () => {
                    if (
                      c.recipe !== i &&
                      (c.started || c.index) &&
                      !confirm(tr("타이머 초기화", "Reset timer?"))
                    )
                      return;
                    if (c.recipe !== i) save({ clock: clock(i) });
                    go("/timer");
                  },
                  true,
                )}
                {action(quick, () => start(blank(beans[0] ?? "", i)))}
              </section>
            </article>
          ))}
        </>
      );
    if (path === "/beans")
      return (
        <>
          {heading(t("nav.beans"))}
          <label>
            {tr("이름", "Name")}
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          {action(
            tr("저장", "Save"),
            () => {
              const bean = name.trim();
              save({
                beans: [...beans, bean],
                draft: params.has("new")
                  ? { ...(draft ?? blank(bean)), bean }
                  : draft,
              });
              setName("");
              if (params.has("new")) go("/quick", { replace: true });
            },
            true,
            !name.trim() || beans.includes(name.trim()),
          )}
          {beans.map((v) => (
            <Link key={v} to="/logs" onClick={() => filterBy(v)}>
              {v} →
            </Link>
          ))}
        </>
      );
    return home();
  }
  return (
    <AppShell
      mobileNav={false}
      sideNav={
        <SideNav header={<SideNavHeading heading="BrewLog" headingHref="/" />}>
          <SideNavSection title="v2">
            {tabs.map((v, i) => (
              <SideNavItem
                key={v}
                href={v}
                label={t(nav[i])}
                isSelected={path === v}
              />
            ))}
          </SideNavSection>
        </SideNav>
      }
    >
      <Layout contentWidth={560}>
        <RouteFocus />
        <section className="demo">
          <header className="brand">
            <Link to="/">
              BrewLog <small>v2 · {tr("체험용", "Demo")}</small>
            </Link>
            {action(getLocale() === "ko" ? "EN" : "한국어", () =>
              setLocale(getLocale() === "ko" ? "en" : "ko"),
            )}
          </header>
          {error && (
            <p role="alert">
              {tr(
                "탭 복구 불가 · 새로고침 시 사라집니다",
                "Session unavailable · reload loses changes",
              )}
            </p>
          )}
          {page()}
        </section>
        <footer className="mobile-nav-spacer" />
      </Layout>
      <BottomNav />
    </AppShell>
  );
}
