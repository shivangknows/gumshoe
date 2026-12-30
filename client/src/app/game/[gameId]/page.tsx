// Place at: frontend/src/app/game/[gameId]/page.tsx
"use client";

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import { Oswald, Courier_Prime } from "next/font/google";
import { ApiError, getGame, saveMarks, type Game, type Mark } from "@/lib/api";

const display = Oswald({ weight: ["600", "700"], subsets: ["latin"], display: "swap", variable: "--case-display" });
const body = Courier_Prime({ weight: ["400", "700"], subsets: ["latin"], display: "swap", variable: "--case-body" });

const ICONS = {
  policy: "M480-80q-140-35-230-162.5T160-522v-238l320-120 320 120v238q0 78-21.5 154.5T703-225L563-359q-19 11-40.16 18-21.16 7-42.84 7-62 0-105.5-43T331-482.5q0-62.5 43.5-106T480-632q62 0 105.5 43.5T629-482q0 21-6 42t-19 38l88 84q24-43 36-96.5T740-522v-198.48L480-815l-260 94.52V-522q0 131 72.5 236.5T480.2-142q28.8-8 70.3-33t65.5-48l42 43q-35 32-83.5 60.5T480-80Zm63-339.5q26-25.5 26-63T542.8-546q-26.21-26-63-26-36.8 0-62.8 26t-26 63.5q0 37.5 26.2 63 26.21 25.5 63 25.5 36.8 0 62.8-25.5ZM479-484Z",
  arrow_forward: "M686-450H160v-60h526L438-758l42-42 320 320-320 320-42-42 248-248Z",
  arrow_back: "m274-450 248 248-42 42-320-320 320-320 42 42-248 248h526v60H274Z",
  chevron_left: "M561-240 320-481l241-241 43 43-198 198 198 198-43 43Z",
  chevron_right: "M530-481 332-679l43-43 241 241-241 241-43-43 198-198Z",
  add: "M450-450H200v-60h250v-250h60v250h250v60H510v250h-60v-250Z",
  close: "m249-207-42-42 231-231-231-231 42-42 231 231 231-231 42 42-231 231 231 231-42 42-231-231-231 231Z",
  schedule: "m627-287 45-45-159-160v-201h-60v225l174 181ZM480-80q-82 0-155-31.5t-127.5-86Q143-252 111.5-325T80-480q0-82 31.5-155t86-127.5Q252-817 325-848.5T480-880q82 0 155 31.5t127.5 86Q817-708 848.5-635T880-480q0 82-31.5 155t-86 127.5Q708-143 635-111.5T480-80Zm0-400Zm0 340q140 0 240-100t100-240q0-140-100-240T480-820q-140 0-240 100T140-480q0 140 100 240t240 100Z",
  warning: "m40-120 440-760 440 760H40Zm104-60h672L480-760 144-180Zm361.5-65.68q8.5-8.67 8.5-21.5 0-12.82-8.68-21.32-8.67-8.5-21.5-8.5-12.82 0-21.32 8.68-8.5 8.67-8.5 21.5 0 12.82 8.68 21.32 8.67 8.5 21.5 8.5 12.82 0 21.32-8.68ZM454-348h60v-224h-60v224Zm26-122Z",
};

function Icon({ name, className = "" }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg className={`icon ${className}`} viewBox="0 -960 960 960" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

// Timeline geometry, in pixels.
const CARD_W = 192;
const CARD_H = 84;
const LANE = CARD_H + 12;
const AXIS_GAP = 28;
const GROW = 640;

/** Gives each mark a row (above or below the line) where it touches no other card. */
function layOut(marks: Mark[]) {
  const rightEdge: number[] = [];
  const placed = [...marks]
    .sort((a, b) => a.x - b.x)
    .map((mark) => {
      let lane = 0;
      while (lane < rightEdge.length && mark.x - CARD_W / 2 < rightEdge[lane] + 8) lane++;
      rightEdge[lane] = mark.x + CARD_W / 2;
      return { mark, above: lane % 2 === 0, level: Math.floor(lane / 2) };
    });
  const levels = (above: boolean) => Math.max(1, ...placed.filter((p) => p.above === above).map((p) => p.level + 1));
  const axis = AXIS_GAP + levels(true) * LANE;
  return { placed, axis, height: axis + AXIS_GAP + levels(false) * LANE };
}

type Draft = { id: string | null; x: number; time: string; note: string };

function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className={`case ${display.variable} ${body.variable}`}>
        <div className="wallpaper" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="detective-wallpaper" width="220" height="220" patternUnits="userSpaceOnUse">
                <g fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="44" cy="44" r="16" />
                  <line x1="56" y1="56" x2="72" y2="72" strokeWidth="2.5" strokeLinecap="round" />
                  <path d="M128 52 Q150 26 172 52 Z" />
                  <ellipse cx="150" cy="54" rx="34" ry="6" />
                  <circle cx="145" cy="145" r="10" />
                  <path d="M155 145H192M180 145V154M190 145V154" />
                  <path d="M40 165C40 145 68 145 68 165M46 168C46 153 62 153 62 168" strokeWidth="1.8" />
                </g>
                <text x="98" y="114" fill="currentColor" fontSize="22">?</text>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#detective-wallpaper)" />
          </svg>
        </div>
        {children}
      </div>
    </>
  );
}

export default function CaseFilePage() {
  const router = useRouter();
  const { gameId } = useParams<{ gameId: string }>();
  const [game, setGame] = useState<Game | null>(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    getGame(gameId)
      .then(setGame)
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) router.replace("/login");
        else setLoadError(err.message);
      });
  }, [gameId, router]);

  if (!game) {
    return (
      <Shell>
        <p role="status" className="loading">
          {loadError || "Opening the case file..."}
          {loadError && (
            <button type="button" className="ghost" onClick={() => router.push("/dashboard")}>Back to dashboard</button>
          )}
        </p>
      </Shell>
    );
  }
  return <CaseFile key={game.id} game={game} />;
}

function CaseFile({ game }: { game: Game }) {
  const router = useRouter();
  const [marks, setMarks] = useState<Mark[]>(game.marks);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [status, setStatus] = useState("");
  const [extra, setExtra] = useState(() => ({
    left: GROW + Math.max(0, -Math.min(0, ...game.marks.map((m) => m.x))),
    right: 0,
  }));
  const scroller = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const oldLeft = useRef(extra.left);
  const saving = useRef<Promise<void>>(Promise.resolve());
  const changes = useRef(0);

  const { placed, axis, height } = layOut(marks);
  const width = extra.left + Math.max(1600, ...marks.map((m) => m.x + GROW)) + extra.right;

  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = oldLeft.current - 40;
  }, []);

  // When the line grows to the left, keep the same spot on screen.
  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollLeft += extra.left - oldLeft.current;
    oldLeft.current = extra.left;
  }, [extra.left]);

  function growAtEdges() {
    const el = scroller.current;
    // Wait until a pending growth to the left has been applied.
    if (!el || oldLeft.current !== extra.left) return;
    if (el.scrollLeft <= 160) setExtra((e) => ({ ...e, left: e.left + GROW }));
    else if (el.scrollLeft + el.clientWidth >= width - 280) setExtra((e) => ({ ...e, right: e.right + GROW }));
  }

  // Saves run one after another, so an older list never overwrites a newer one.
  function update(next: Mark[]) {
    setMarks(next);
    setDraft(null);
    setStatus("SAVING...");
    const change = ++changes.current;
    saving.current = saving.current.then(() =>
      saveMarks(game.id, next).then(
        () => { if (change === changes.current) setStatus("SAVED"); },
        (err) => { if (change === changes.current) setStatus(`NOT SAVED: ${err.message}`); },
      ),
    );
  }

  function addAt(x: number) {
    setDraft({ id: null, x: Math.round(x), time: "", note: "" });
  }

  function handleAxisClick(e: MouseEvent<HTMLButtonElement>) {
    // A keyboard "click" has no pointer position, so use the middle of the view.
    const el = scroller.current!;
    const x = e.detail === 0
      ? el.scrollLeft + el.clientWidth / 2
      : e.clientX - track.current!.getBoundingClientRect().left;
    addAt(x - extra.left);
  }

  function save(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const time = draft.time.trim();
    const note = draft.note.trim();
    if (!time || !note) return;
    if (draft.id) update(marks.map((m) => (m.id === draft.id ? { ...m, time, note } : m)));
    else update([...marks, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, x: draft.x, time, note }]);
  }

  const scrollBy = (left: number) => scroller.current?.scrollBy({ left, behavior: "smooth" });
  const caseNo = String(game.case_number).padStart(3, "0");

  return (
    <Shell>
      <header className="top">
        <div className="brand">
          <Icon name="policy" className="brass big" />
          <span>Gumshoe</span>
        </div>
        <button type="button" className="red" onClick={async () => { await saving.current; router.push(`/game/${game.id}/investigation`); }}>
          Continue the investigation <Icon name="arrow_forward" />
        </button>
      </header>

      <main>
        <section aria-label="Case timeline diagram" className="panel">
          <div className="row">
            <div>
              <p className="eyebrow">CASE No. {caseNo} <span>• INTERACTIVE EVIDENCE TIMELINE</span></p>
              <h1>Reconstruct the timeline</h1>
              <p className="muted">Scroll left or right with two fingers or the arrows. Click the line to add a time and note, or click a card to edit it.</p>
            </div>
            <div className="controls">
              <button type="button" className="square" aria-label="Scroll timeline left" onClick={() => scrollBy(-280)}><Icon name="chevron_left" /></button>
              <button type="button" className="square" aria-label="Scroll timeline right" onClick={() => scrollBy(280)}><Icon name="chevron_right" /></button>
              <button type="button" className="ghost small" onClick={() => { setExtra((e) => ({ ...e, right: e.right + GROW })); scrollBy(400); }}>
                <Icon name="add" /> Extend track
              </button>
            </div>
          </div>

          <div className="scroller" ref={scroller} onScroll={growAtEdges}>
            <div className="track" ref={track} style={{ width, height }}>
              <button type="button" className="axis" style={{ top: axis - 16 }} aria-label="Add a time and note to the timeline" onClick={handleAxisClick} />
              {placed.map(({ mark, above, level }) => {
                const left = mark.x + extra.left;
                const gap = AXIS_GAP + level * LANE;
                return (
                  <div key={mark.id}>
                    <span className="stem" style={{ left, top: above ? axis - gap : axis, height: gap }} />
                    <span className="pin" style={{ left, top: axis }} />
                    <button
                      type="button"
                      className="mark"
                      title={mark.note}
                      style={{ left: left - CARD_W / 2, top: above ? axis - gap - CARD_H : axis + gap }}
                      onClick={() => setDraft({ ...mark })}
                    >
                      <strong>{mark.time}</strong>
                      <span>{mark.note}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {draft && (
            <form className="editor" onSubmit={save} key={draft.id ?? `new-${draft.x}`}>
              <div className="row">
                <h2 className="brass">{draft.id ? "Edit timeline mark" : "Add timeline mark"}</h2>
                <button type="button" className="plain" aria-label="Close timeline editor" onClick={() => setDraft(null)}><Icon name="close" /></button>
              </div>
              <div className="fields">
                <label>
                  Time
                  <input autoFocus required maxLength={20} placeholder="e.g. 9:15 p.m." value={draft.time} onChange={(e) => setDraft({ ...draft, time: e.target.value })} />
                </label>
                <label>
                  Note
                  <input required maxLength={140} placeholder="Write what happened at this time..." value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
                </label>
              </div>
              <div className="actions">
                {draft.id && (
                  <button type="button" className="danger" onClick={() => update(marks.filter((m) => m.id !== draft.id))}>Delete mark</button>
                )}
                <button type="button" className="quiet" onClick={() => setDraft(null)}>Cancel</button>
                <button type="submit" className="red">Save mark</button>
              </div>
            </form>
          )}
        </section>

        <article className="panel story">
          <div className="row head">
            <div>
              <p className="eyebrow">CASE DOSSIER BRIEFING</p>
              <h2>{game.case.title}</h2>
            </div>
            <p className="eyebrow muted">{game.case.suspects.length} SUSPECTS • {game.case.suspects.join(" • ")}</p>
          </div>
          <div className="columns">
            <div>
              {game.case.story.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
            </div>
            <aside>
              <h2 className="brass">Key clues</h2>
              <ul>
                {game.case.key_clues.map((clue, i) => (
                  <li key={i}>
                    <Icon name={clue.important ? "warning" : "schedule"} className={clue.important ? "crimson" : "brass"} />
                    <span>{clue.text}</span>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </article>
      </main>

      <footer>
        <div>
          <button type="button" className="ghost" onClick={async () => { await saving.current; router.push("/dashboard"); }}>
            <Icon name="arrow_back" /> Back
          </button>
          <span aria-live="polite">{marks.length} TIMELINE MARK{marks.length === 1 ? "" : "S"} RECORDED{status && ` • ${status}`}</span>
        </div>
      </footer>
    </Shell>
  );
}

const css = `
body{margin:0;background:#231A14}
.case, .case *{box-sizing:border-box}
.case{position:relative; min-height:100vh; display:flex; flex-direction:column; justify-content:space-between; overflow-x:hidden;
  background:#231A14; color:#F1DFD5; font:400 14px/22px var(--case-body),'Courier Prime',monospace; -webkit-font-smoothing:antialiased}
.case h1, .case h2, .case p, .case ul{margin:0; padding:0}
.case h1, .case h2, .case .brand span{font-family:var(--case-display),'Oswald',sans-serif; text-transform:uppercase}
.case h1{font-size:32px; line-height:38px; letter-spacing:1px; font-weight:700}
.case h2{font-size:24px; line-height:30px; letter-spacing:.75px; font-weight:600}
.case button, .case input{font:inherit; color:inherit; margin:0}
.case button{cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:8px; border-radius:2px; background:transparent; border:0}
.case :focus-visible{outline:2px solid #D4A438; outline-offset:2px}
.case .wallpaper{position:fixed; inset:0; opacity:.2; pointer-events:none; color:#50443D}
.case .wallpaper svg{display:block; width:100%; height:100%}
.case .icon{width:18px; height:18px; flex:none; fill:currentColor}
.case .icon.big{width:24px; height:24px}
.case .brass{color:#D4A438}
.case .crimson{color:#A91D1A}
.case .muted{color:#D4C3BA}
.case .loading{position:relative; margin:auto; padding:24px; display:flex; flex-direction:column; align-items:center; gap:16px}

.case header.top, .case main, .case footer div{position:relative; width:100%; max-width:1152px; margin:0 auto}
.case header.top{display:flex; justify-content:space-between; align-items:center; gap:16px; padding:24px 32px 16px}
.case .brand{display:flex; align-items:center; gap:8px}
.case .brand span{font-size:24px; font-weight:600; letter-spacing:.05em}
.case main{flex:1; display:flex; flex-direction:column; gap:32px; padding:24px 32px}
.case .panel{background:#2E231C; border:1px solid #50443D; border-radius:4px; padding:32px; display:flex; flex-direction:column; gap:16px}
.case .row{display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:16px}
.case .eyebrow{color:#D4A438; font-size:12px; line-height:16px; letter-spacing:.5px; text-transform:uppercase}
.case .eyebrow span, .case .eyebrow.muted{color:#D4C3BA}
.case .controls{display:flex; gap:8px}
.case .panel > .row > div:first-child{flex:1 1 440px}

.case button.red{background:#A91D1A; color:#fff; font-weight:700; padding:8px 24px}
.case button.red:hover{background:#92060C}
.case button.ghost{border:1px solid #D4A438; color:#D4A438; font-weight:700; padding:8px 24px}
.case button.ghost:hover{background:#5C4200; color:#FFDEA2}
.case button.ghost.small{font-size:12px; font-weight:400; padding:8px 16px}
.case button.square{width:36px; height:36px; border:1px solid #50443D; color:#D4C3BA}
.case button.quiet{border:1px solid #50443D; color:#D4C3BA; font-weight:700; padding:8px 16px}
.case button.square:hover, .case button.quiet:hover{border-color:#D4A438; color:#D4A438}
.case button.plain{width:32px; height:32px; color:#D4C3BA}
.case button.danger{border:1px solid #DE3730; color:#DE3730; font-weight:700; padding:8px 16px}

.case .scroller{overflow-x:auto; overscroll-behavior-x:contain; background:#271E18; border:1px solid #50443D; border-radius:4px}
.case .track{position:relative; user-select:none}
.case button.axis{position:absolute; left:0; width:100%; height:32px; padding:0; cursor:crosshair; border-radius:0;
  background:linear-gradient(#50443D,#50443D) center/100% 4px no-repeat, repeating-linear-gradient(90deg, transparent 0 40px, #50443D 40px 41px, transparent 41px 80px) center/80px 12px repeat-x}
.case button.axis:hover{background-image:linear-gradient(#D4A438,#D4A438), repeating-linear-gradient(90deg, transparent 0 40px, #50443D 40px 41px, transparent 41px 80px)}
.case .stem{position:absolute; width:1px; background:#D4A438; pointer-events:none}
.case .pin{position:absolute; width:16px; height:16px; margin:-8px 0 0 -8px; border-radius:50%; background:#A91D1A; border:2px solid #D4A438; pointer-events:none}
.case button.mark{position:absolute; z-index:1; width:192px; height:84px; flex-direction:column; align-items:stretch; justify-content:flex-start; gap:4px; padding:8px; text-align:left;
  background:#392E28; border:1px solid #50443D; border-radius:4px}
.case button.mark:hover{border-color:#D4A438}
.case .mark strong{color:#D4A438; font-size:12px; line-height:16px; font-weight:400}
.case .mark span{display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; overflow-wrap:anywhere; line-height:20px}

.case .editor{background:#392E28; border:1px solid #D4A438; border-radius:4px; padding:24px; display:flex; flex-direction:column; gap:16px}
.case .fields{display:grid; grid-template-columns:1fr 2fr; gap:16px}
.case label{display:flex; flex-direction:column; gap:4px; font-size:12px; text-transform:uppercase; color:#D4C3BA}
.case input{width:100%; padding:8px 16px; background:#231A14; border:1px solid #50443D; border-radius:2px; font-size:14px; line-height:22px}
.case input:focus{border-color:#D4A438}
.case .actions{display:flex; flex-wrap:wrap; justify-content:flex-end; gap:8px}

.case .head{border-bottom:1px solid #50443D; padding-bottom:16px}
.case .columns{display:grid; grid-template-columns:2fr 1fr; gap:24px; align-items:start}
.case .columns > div{display:flex; flex-direction:column; gap:16px; font-size:16px; line-height:26px}
.case aside{background:#392E28; border:1px solid #50443D; border-radius:4px; padding:16px; display:flex; flex-direction:column; gap:8px; color:#D4C3BA}
.case ul{list-style:none; display:flex; flex-direction:column; gap:8px}
.case li{display:flex; align-items:flex-start; gap:8px}
.case li .icon{margin-top:2px}

.case footer{position:relative; background:#463932; border-top:1px solid #50443D; padding:16px 32px}
.case footer div{display:flex; justify-content:space-between; align-items:center; gap:16px; font-size:12px; letter-spacing:.5px; color:#D4C3BA}
.case footer button{font-size:14px}

@media (max-width:900px){
  .case .columns, .case .fields{grid-template-columns:1fr}
}
`;