"use client";

import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { LazyMotion, MotionConfig, domMax, m, type Transition } from "motion/react";
import { ArrowTopRightIcon } from "@radix-ui/react-icons";

import {
  DEFAULT_PROOF_ID,
  LAYERS,
  PROOFS,
  TOOLS,
  getProofsForTool,
  getToolSince,
  type ToolId,
} from "@/content/skills";

type Point = { x: number; y: number };
type Box = { id: ToolId; left: number; right: number; top: number; bottom: number; cx: number; cy: number };
type Stop = { toolId: ToolId; at: number };
type Connector = { d: string; ports: Point[]; stops: Stop[]; length: number };
type EntranceState = "pending" | "entering" | "done";

const ENTRANCE_MS = 1700;
// Must match the CSS: the reveal draws in 1.1s, after a .55s wait on the first entrance.
// Paced to be watched: the board is a showcase, opened a few times per visit.
const REVEAL_MS = 1100;
const FIRST_REVEAL_DELAY_MS = 550;
const PULSE_PX_PER_MS = 0.25;
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
const SELECT_SPRING: Transition = { type: "spring", bounce: 0.18, duration: 0.7 };
const NO_CONNECTOR: Connector = { d: "", ports: [], stops: [], length: 0 };
const fmt = (p: Point) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

// Edge-to-edge runs between consecutive tools: a short sagging span within a row,
// an S-bend (vertical tangents) wherever the run drops to the next row or layer.
// Stops record where along the run each tool is reached, so the pulse and the
// tool "reps" stay in sync. Lengths are chord estimates: close enough for timing.
function toConnector(boxes: Box[]): Connector {
  const segments: string[] = [];
  const ports: Point[] = [];
  const stops: Stop[] = boxes.length ? [{ toolId: boxes[0].id, at: 0 }] : [];
  let length = 0;
  boxes.forEach((b, i) => {
    if (i === 0) return;
    const a = boxes[i - 1];
    const sameRow = Math.abs(a.cy - b.cy) < 2;
    const start = sameRow ? { x: a.right, y: a.cy } : { x: a.cx, y: a.bottom };
    const end = sameRow ? { x: b.left, y: b.cy } : { x: b.cx, y: b.top };
    if (sameRow) {
      const sag = Math.min(8, (end.x - start.x) * 0.25);
      segments.push(`M${fmt(start)} Q${fmt({ x: (start.x + end.x) / 2, y: start.y + sag })} ${fmt(end)}`);
    } else {
      const midY = (start.y + end.y) / 2;
      segments.push(`M${fmt(start)} C${fmt({ x: start.x, y: midY })} ${fmt({ x: end.x, y: midY })} ${fmt(end)}`);
    }
    ports.push(start, end);
    length += Math.hypot(end.x - start.x, end.y - start.y) * (sameRow ? 1.05 : 1.2);
    stops.push({ toolId: b.id, at: length });
  });
  return { d: segments.join(" "), ports, length, stops: stops.map((s) => ({ ...s, at: length ? s.at / length : 0 })) };
}

// One pass of light along the cable; each tool does a single "rep" as the light reaches it.
function playPulse(board: HTMLElement, connector: Connector, delay: number): Animation[] {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !connector.stops.length) return [];
  const duration = clamp(connector.length / PULSE_PX_PER_MS, 1400, 3200);
  const animations: Animation[] = [];
  const packet = board.querySelector<HTMLElement>(".blueprint-packet");
  if (packet && connector.d) {
    packet.style.offsetPath = `path("${connector.d}")`;
    animations.push(
      packet.animate(
        [
          { offsetDistance: "0%", opacity: 0 },
          { opacity: 1, offset: 0.06 },
          { opacity: 1, offset: 0.94 },
          { offsetDistance: "100%", opacity: 0 },
        ],
        { duration, delay, easing: "linear", fill: "both" },
      ),
    );
  }
  for (const { toolId, at } of connector.stops) {
    const chip = board.querySelector<HTMLElement>(`[data-tool="${toolId}"]`);
    if (!chip) continue;
    const timing = { delay: delay + at * duration, easing: EASE_OUT };
    animations.push(
      chip.animate([{ transform: "scale(1)" }, { transform: "scale(1.06)", offset: 0.35 }, { transform: "scale(1)" }], { ...timing, duration: 650 }),
      chip.animate(
        [{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, offset: 0.3 }, { opacity: 0, transform: "scale(1.12)" }],
        { ...timing, duration: 850, pseudoElement: "::after" },
      ),
      chip.animate(
        [
          { opacity: 0, transform: "translateY(4px) rotate(-20deg)" },
          { opacity: 1, transform: "translateY(-2px) rotate(16deg)", offset: 0.3 },
          { opacity: 1, transform: "translateY(-4px) rotate(-14deg)", offset: 0.6 },
          { opacity: 0, transform: "translateY(-8px) rotate(0deg)" },
        ],
        { ...timing, duration: 1200, pseudoElement: "::before" },
      ),
    );
    const dot = chip.querySelector<HTMLElement>(".blueprint-node-dot");
    if (dot) {
      animations.push(dot.animate([{ transform: "scale(1)" }, { transform: "scale(2.2)", offset: 0.3 }, { transform: "scale(1)" }], { ...timing, duration: 650 }));
    }
  }
  return animations;
}

const toolName = (id: ToolId) => TOOLS.find((tool) => tool.id === id)?.name ?? id;

export function SkillsBlueprint() {
  const [toolId, setToolId] = useState<ToolId | null>(null);
  const [proofId, setProofId] = useState(DEFAULT_PROOF_ID);
  const [entrance, setEntrance] = useState<EntranceState | null>(null);
  const [connector, setConnector] = useState<Connector>(NO_CONNECTOR);
  const boardRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLUListElement>(null);
  const firstRevealRef = useRef(false);
  const maskId = `blueprint-mask-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  const active = PROOFS.find((p) => p.id === proofId) ?? PROOFS[0];
  const tool = TOOLS.find((t) => t.id === toolId);
  const matchCount = toolId ? getProofsForTool(toolId).length : PROOFS.length;
  const isRevealed = entrance === "entering" || entrance === "done";

  // Without JS the board renders fully visible; with JS it waits off-screen, then draws in once.
  useLayoutEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    setEntrance("pending");
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        firstRevealRef.current = true;
        setEntrance("entering");
        timer = setTimeout(() => setEntrance("done"), ENTRANCE_MS);
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    observer.observe(board);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, []);

  // Re-measure on every resize, but only replay the pulse when the project changes
  // (or the board is first revealed).
  useLayoutEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    const measure = () => {
      const rect = board.getBoundingClientRect();
      const originX = rect.left + board.clientLeft;
      const originY = rect.top + board.clientTop;
      const boxes = Array.from(board.querySelectorAll<HTMLElement>("[data-tool]"))
        .filter((el) => active.tools.includes(el.dataset.tool as ToolId))
        .map((el) => {
          const r = el.getBoundingClientRect();
          const left = r.left - originX;
          const top = r.top - originY;
          return { id: el.dataset.tool as ToolId, left, top, right: left + r.width, bottom: top + r.height, cx: left + r.width / 2, cy: top + r.height / 2 };
        });
      return toConnector(boxes);
    };
    const initial = measure();
    setConnector(initial);
    const observer = new ResizeObserver(() => setConnector(measure()));
    observer.observe(board);
    let animations: Animation[] = [];
    if (isRevealed) {
      const delay = REVEAL_MS + (firstRevealRef.current ? FIRST_REVEAL_DELAY_MS : 0);
      firstRevealRef.current = false;
      animations = playPulse(board, initial, delay);
    }
    return () => {
      observer.disconnect();
      animations.forEach((a) => a.cancel());
    };
  }, [active, isRevealed]);

  function selectTool(id: ToolId) {
    if (id === toolId) {
      setToolId(null);
      return;
    }
    setToolId(id);
    const matches = getProofsForTool(id);
    const next = active.tools.includes(id) ? active : matches[0];
    setProofId(next.id);
    // On narrow screens the rail scrolls sideways: bring the first matching project into view.
    const rail = railRef.current;
    const card = rail?.querySelector<HTMLElement>(`[data-proof="${matches[0].id}"]`);
    if (rail && card && rail.scrollWidth > rail.clientWidth) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      rail.scrollTo({ left: card.offsetLeft, behavior: reduce ? "auto" : "smooth" });
    }
  }

  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <div className="blueprint">
          <div className="blueprint-grid">
            <div ref={boardRef} className="blueprint-board" data-entrance={entrance ?? undefined}>
              {connector.d && entrance !== "pending" && (
                <svg className="blueprint-trace" aria-hidden="true">
                  <defs>
                    <mask id={maskId} maskUnits="userSpaceOnUse">
                      <path key={active.id} className="blueprint-trace-reveal" d={connector.d} pathLength={1} />
                    </mask>
                  </defs>
                  <g key={active.id} className="blueprint-cable" mask={`url(#${maskId})`}>
                    <path className="blueprint-cable-sheath" d={connector.d} />
                    <path className="blueprint-cable-core" d={connector.d} />
                    <path className="blueprint-cable-glint" d={connector.d} />
                    {connector.ports.map((p, i) => (
                      <g key={i} className="blueprint-port" transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
                        <circle r={3.5} />
                        <circle r={1.2} className="blueprint-port-pin" />
                      </g>
                    ))}
                  </g>
                </svg>
              )}
              <span className="blueprint-packet" aria-hidden="true" />
              <ol className="blueprint-layers">
                {LAYERS.map((layer, layerIndex) => (
                  <li key={layer.id} className="blueprint-layer" style={{ "--layer": layerIndex } as CSSProperties}>
                    <div className="blueprint-layer-head">
                      <span className="font-mono text-xs text-gold-ink">0{layerIndex + 1}</span>
                      <h3 className="text-sm font-semibold text-foreground">{layer.title}</h3>
                      <p className="text-xs leading-relaxed text-muted-foreground">{layer.summary}</p>
                    </div>
                    <ul className="blueprint-nodes" aria-label={`${layer.title} tools`}>
                      {TOOLS.filter((t) => t.layer === layer.id).map((t) => (
                        <li key={t.id}>
                          <button
                            type="button"
                            data-tool={t.id}
                            data-on={active.tools.includes(t.id) || undefined}
                            aria-pressed={toolId === t.id}
                            onClick={() => selectTool(t.id)}
                            className="blueprint-node"
                            style={{ "--i": TOOLS.indexOf(t) } as CSSProperties}
                          >
                            {toolId === t.id && (
                              <m.span layoutId="blueprint-tool-selection" className="blueprint-node-fill" transition={SELECT_SPRING} aria-hidden />
                            )}
                            <span className="blueprint-node-dot" aria-hidden="true" />
                            <span className="relative">{t.name}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </div>

            <aside className="blueprint-panel" aria-label="Proof">
              <div aria-live="polite">
                {tool ? (
                  <>
                    <p className="font-mono text-xs text-gold-ink">
                      Since {getToolSince(tool.id)} · {LAYERS.find((l) => l.id === tool.layer)?.title}
                    </p>
                    <h3 className="mt-1 text-lg font-semibold tracking-tight text-foreground">{tool.name}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{tool.context}</p>
                  </>
                ) : (
                  <>
                    <h3 className="text-lg font-semibold tracking-tight text-foreground">Proof, not percentages</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      Every tool here is backed by work you can open. Pick a tool, or pick a project below to wire up its stack.
                    </p>
                  </>
                )}
              </div>

              <div aria-live="polite" className="blueprint-detail">
                <p className="font-mono text-xs text-muted-foreground">
                  {active.kind} · {active.years}
                </p>
                <h4 className="mt-1 text-base font-semibold text-foreground">{active.name}</h4>
                <p className="mt-1 text-sm leading-relaxed text-foreground">{active.summary}</p>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  <span className="font-medium text-foreground">Shipped together:</span>{" "}
                  {active.tools.map(toolName).join(" · ")}
                </p>
                {(active.liveUrl || active.codeUrl) && (
                  <p className="mt-2 flex flex-wrap gap-x-5">
                    {active.liveUrl && (
                      <a href={active.liveUrl} target="_blank" rel="noopener noreferrer" className="blueprint-link">
                        Live site <ArrowTopRightIcon aria-hidden />
                      </a>
                    )}
                    {active.codeUrl && (
                      <a href={active.codeUrl} target="_blank" rel="noopener noreferrer" className="blueprint-link">
                        Source code <ArrowTopRightIcon aria-hidden />
                      </a>
                    )}
                  </p>
                )}
              </div>
            </aside>

            <section className="blueprint-work" aria-label="Shipped work">
              <p className="mb-2 font-mono text-xs uppercase tracking-wider text-muted-foreground">
                Shipped work{tool ? ` · ${matchCount} of ${PROOFS.length} use ${tool.name}` : ` · ${PROOFS.length} projects`}
              </p>
              <m.ul ref={railRef} layoutScroll className="blueprint-rail">
                {PROOFS.map((p) => {
                  const usesTool = toolId ? p.tools.includes(toolId) : false;
                  return (
                    <li key={p.id} data-proof={p.id}>
                      <button
                        type="button"
                        aria-pressed={p.id === proofId}
                        data-match={usesTool || undefined}
                        onClick={() => setProofId(p.id)}
                        className="blueprint-card spotlight-card"
                      >
                        {p.id === proofId && (
                          <m.span layoutId="blueprint-proof-selection" className="blueprint-card-fill" transition={SELECT_SPRING} aria-hidden />
                        )}
                        <span className="relative font-mono text-xs text-muted-foreground">
                          {p.kind} · {p.years}
                        </span>
                        <span className="relative text-sm font-medium text-foreground">{p.name}</span>
                        {usesTool && tool && (
                          <span className="blueprint-card-tag">
                            <span className="blueprint-node-dot" aria-hidden="true" />
                            Uses {tool.name}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </m.ul>
            </section>
          </div>
        </div>
      </MotionConfig>
    </LazyMotion>
  );
}
