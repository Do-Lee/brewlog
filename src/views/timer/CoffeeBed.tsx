import { memo, useId, useMemo } from "react";
import { t } from "../../i18n";
import { bedPoint, pourFrame, type Plan } from "../../services/pour-guide";

const grains = Array.from({ length: 620 }, (_, i) => {
  const r = 63 * Math.sqrt(i / 620),
    a = i * 2.39996;
  return (
    <ellipse
      key={i}
      cx={r * Math.cos(a)}
      cy={r * Math.sin(a)}
      rx={0.7 + (i % 5) * 0.27}
      ry={0.6 + (i % 4) * 0.23}
      opacity={0.18 + (i % 6) * 0.04}
      fill={i % 3 ? "var(--bed-dark)" : "var(--bed-clay)"}
    />
  );
});

const Bowl = memo(function Bowl({
  id,
  tilt,
  flat,
  v60,
}: {
  id: string;
  tilt: number;
  flat: boolean;
  v60: boolean;
}) {
  const height = Math.sqrt(1 - tilt ** 2);
  const base = flat ? 49 : v60 ? 21 : 23;
  const depth = v60 ? (87 - base) * Math.sqrt(3) : 89;
  const project = (radius: number, angle: number, z: number) =>
    [radius * Math.cos(angle), radius * Math.sin(angle) * tilt - z * height]
      .map((n) => n.toFixed(2))
      .join(",");
  const panels = Array.from({ length: 36 }, (_, i) => {
    const a = (i * Math.PI) / 36,
      b = ((i + 1) * Math.PI) / 36;
    return (
      <polygon
        key={i}
        points={[
          project(87, a, 0),
          project(87, b, 0),
          project(base, b, -depth),
          project(base, a, -depth),
        ].join(" ")}
        fill={i % 2 ? "var(--bed-guide)" : "var(--bed-dark)"}
        opacity={0.04 + 0.11 * Math.abs(Math.cos(a))}
      />
    );
  });
  return (
    <>
      <defs>
        <linearGradient id={id + "wall"}>
          {["clay", "guide", "paper", "clay", "paper"].map((c, i) => (
            <stop key={i} offset={i / 4} stopColor={"var(--bed-" + c + ")"} />
          ))}
        </linearGradient>
        <radialGradient id={id + "coffee"} cx=".42" cy=".42" r=".6">
          <stop stopColor="var(--bed-light)" />
          <stop offset="1" stopColor="var(--bed-dark)" />
        </radialGradient>
      </defs>
      <ellipse
        cy={(depth + 10) * height}
        rx="63"
        ry={16 * height}
        fill="var(--bed-dark)"
        opacity=".12"
      />
      {v60 && (
        <path
          d={
            tilt === 1
              ? "M80 -12 Q117 -14 112 8 Q108 20 80 12"
              : "M79 1 C138 -20 124 55 52 55"
          }
          fill="none"
          stroke={"url(#" + id + "wall)"}
          strokeWidth="12"
        />
      )}
      {tilt < 1 && (
        <>
          <ellipse
            cy={depth * height}
            rx="53"
            ry={24 * tilt}
            stroke="var(--bed-clay)"
            fill={"url(#" + id + "wall)"}
          />
          <path
            d={`M-87 0L${-base} ${height * depth} a${base} ${base * tilt} 0 0 0 ${base * 2} 0L87 0Z`}
            fill={"url(#" + id + "wall)"}
          />
          {panels}
          {v60 &&
            Array.from({ length: 14 }, (_, i) => {
              const a = i * 0.175;
              const path = Array.from({ length: 18 }, (_, j) => {
                const k = j / 17;
                return project(87 - (87 - base) * k, a + k * 0.65, -depth * k);
              });
              return (
                <path
                  key={i}
                  d={"M" + path.join(" L")}
                  fill="none"
                  stroke="var(--bed-guide)"
                  strokeWidth="2"
                  opacity=".55"
                />
              );
            })}
        </>
      )}
      <g transform={"scale(1 " + tilt + ")"}>
        <ellipse
          rx="87"
          ry="87"
          fill={"url(#" + id + "wall)"}
          stroke="var(--bed-clay)"
          strokeWidth="1.5"
        />
        <circle
          r="80"
          fill="var(--bed-paper)"
          stroke="var(--bed-clay)"
          strokeWidth="2"
        />
        {Array.from({ length: v60 ? 24 : 48 }, (_, i) => (
          <path
            key={i}
            transform={"rotate(" + (v60 ? 15 : 7.5) * i + ")"}
            d={
              v60
                ? "M0 -79 Q-3 -69 -17 -60"
                : flat
                  ? "M0 -78L0 -62"
                  : "M0 -78L-6 -62"
            }
            stroke="var(--bed-clay)"
            strokeWidth="2"
            opacity=".64"
          />
        ))}
      </g>
      <g transform={`translate(0 ${11 * height}) scale(1 ${tilt})`}>
        <circle r="65" fill={"url(#" + id + "coffee)"} />
        {grains}
      </g>
    </>
  );
});

export function CoffeeBed({
  plan,
  elapsed,
  top,
  flat = false,
  v60 = false,
  reduced = false,
  running = false,
}: {
  plan: Plan;
  elapsed: number;
  top: boolean;
  flat?: boolean;
  v60?: boolean;
  reduced?: boolean;
  running?: boolean;
}) {
  const id = useId();
  const { phase, progress } = pourFrame(plan, elapsed);
  const pouring = phase !== "drain" && phase !== "swirl";
  const tilt = top ? 1 : 0.62,
    height = Math.sqrt(1 - tilt ** 2);
  const { pattern } = plan;
  const trail = useMemo(
    () =>
      Array.from({ length: 181 }, (_, i) =>
        bedPoint(pattern, i / 180)
          .map((n) => (n * 65).toFixed(2))
          .join(","),
      ),
    [pattern],
  );
  const fraction = reduced
    ? 0
    : pattern === "circle"
      ? progress * Math.max(1, Math.round(plan.seconds / 4))
      : progress;
  const covered = pattern === "spiral" ? fraction : fraction % 1;
  const cursor = Math.floor(covered * 180);
  const [u, v] = bedPoint(pattern, fraction);
  const x = u * 65,
    y = v * 65 * tilt + 11 * height;
  const spin = phase === "swirl" && !reduced ? elapsed * 6 : 0;
  return (
    <svg
      className="coffee-bed"
      viewBox={v60 ? "-120 -102 240 220" : "-104 -103 208 206"}
      role="img"
      aria-label={t("pour.route", t(`pour.${phase}`))}
    >
      <g transform={top ? undefined : "translate(0 -5) scale(.95)"}>
        <g
          transform={
            spin
              ? `translate(${6 * Math.cos(spin)} ${4 * Math.sin(spin)})`
              : undefined
          }
        >
          <Bowl id={id} tilt={tilt} flat={flat} v60={v60} />
          {v60 && (plan.start > 0 || elapsed > 0) && (
            <g transform={`translate(0 ${11 * height}) scale(1 ${tilt})`}>
              <circle
                r="64"
                fill="var(--bed-dark)"
                opacity={plan.start > 0 || reduced ? 0.38 : 0.38 * progress}
              />
              {!reduced && cursor > 1 && (
                <path
                  d={"M" + trail.slice(0, cursor + 1).join(" L")}
                  stroke="var(--bed-dark)"
                  strokeWidth="17"
                  opacity=".44"
                  strokeLinecap="round"
                  fill="none"
                />
              )}
              {Array.from({ length: 44 }, (_, i) => {
                const angle = i * 2.4,
                  r = 56 + 5 * Math.sin(i * 17);
                return (
                  <circle
                    key={i}
                    cx={r * Math.cos(angle)}
                    cy={r * Math.sin(angle)}
                    r={0.6 + (i % 4) * 0.46}
                    fill="none"
                    stroke="var(--bed-paper)"
                    opacity=".42"
                    strokeWidth=".8"
                  />
                );
              })}
            </g>
          )}
          {pouring && (
            <g
              transform={`translate(0 ${11 * height}) scale(1 ${tilt})`}
              fill="none"
              stroke="var(--bed-guide)"
              strokeWidth="2.8"
              strokeLinecap="round"
            >
              {pattern === "center" ? (
                <circle r="10" strokeDasharray="2 5" />
              ) : (
                <>
                  {cursor > 0 && (
                    <path
                      d={"M" + trail.slice(0, cursor + 1).join(" L")}
                      opacity=".32"
                      strokeDasharray="3 6"
                    />
                  )}
                  <polyline
                    points={trail.slice(cursor).join(" ")}
                    strokeDasharray="3 6"
                  />
                  {(pattern === "circle" ? [0.22, 0.72] : [0.53, 0.89]).map(
                    (at) => {
                      const [x, y] = bedPoint(pattern, at);
                      const [nx, ny] = bedPoint(pattern, at + 0.001);
                      const angle =
                        (Math.atan2(ny - y, nx - x) * 180) / Math.PI;
                      return (
                        <path
                          key={at}
                          d="M-5 -5 L2 0 L-5 5"
                          strokeLinejoin="round"
                          strokeWidth="3.6"
                          transform={`translate(${65 * x} ${65 * y}) rotate(${angle})`}
                          opacity={at < covered ? 0.32 : 1}
                        />
                      );
                    },
                  )}
                  {reduced && pattern === "spiral" && (
                    <circle
                      cx={bedPoint(pattern, 1)[0] * 65}
                      cy={bedPoint(pattern, 1)[1] * 65}
                      r="3"
                      fill="var(--bed-guide)"
                    />
                  )}
                </>
              )}
            </g>
          )}
        </g>
        {pouring && (
          <g transform={`translate(${x} ${y})`} data-pour-position={pattern}>
            {running && !reduced && !top && (
              <>
                <path
                  data-stream="true"
                  d="M0 0 Q1 -35 3 -46"
                  fill="none"
                  stroke="var(--bed-water)"
                  strokeWidth="3.4"
                />
                <path
                  d="M0 0 Q1 -35 3 -46"
                  fill="none"
                  stroke="var(--bed-guide)"
                  strokeWidth="1"
                />
                <g>
                  <path
                    d="M2 -44 C13 -73 43 -39 67 -69"
                    fill="none"
                    stroke="var(--bed-clay)"
                    strokeWidth="12"
                  />
                  <path
                    d="M2 -47 C13 -76 43 -42 67 -72"
                    fill="none"
                    stroke="var(--bed-paper)"
                    strokeWidth="4"
                  />
                  <ellipse
                    cx="2"
                    cy="-44"
                    rx="5.5"
                    ry="2.5"
                    fill="var(--bed-dark)"
                    transform="rotate(18 2 -44)"
                  />
                </g>
              </>
            )}
            {running && !reduced ? (
              <>
                <ellipse
                  rx="11"
                  ry={11 * tilt}
                  fill="var(--bed-water)"
                  fillOpacity=".24"
                  stroke="var(--bed-water)"
                  strokeWidth="1.4"
                />
                <circle
                  r="5"
                  fill="var(--bed-water)"
                  stroke="var(--bed-dark)"
                  strokeWidth="1.5"
                />
              </>
            ) : (
              <circle
                r="6"
                stroke="var(--bed-guide)"
                strokeWidth="3"
                fill="none"
              />
            )}
          </g>
        )}
      </g>
    </svg>
  );
}
