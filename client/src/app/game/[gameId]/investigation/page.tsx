// Place at: client/src/app/game/[gameId]/investigation/page.tsx
"use client";

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import { Oswald, Courier_Prime } from "next/font/google";
import {
  ApiError, askQuestion, getGame, getInvestigation, saveMarks, saveNotes,
  type Game, type Investigation, type Mark, type Message, type Note,
} from "@/lib/api";

const display = Oswald({ weight: ["600", "700"], subsets: ["latin"], display: "swap", variable: "--inv-display" });
const body = Courier_Prime({ weight: ["400", "700"], subsets: ["latin"], display: "swap", variable: "--inv-body" });

const ICONS = {
  policy: "M480-80q-140-35-230-162.5T160-522v-238l320-120 320 120v238q0 78-21.5 154.5T703-225L563-359q-19 11-40.16 18-21.16 7-42.84 7-62 0-105.5-43T331-482.5q0-62.5 43.5-106T480-632q62 0 105.5 43.5T629-482q0 21-6 42t-19 38l88 84q24-43 36-96.5T740-522v-198.48L480-815l-260 94.52V-522q0 131 72.5 236.5T480.2-142q28.8-8 70.3-33t65.5-48l42 43q-35 32-83.5 60.5T480-80Zm63-339.5q26-25.5 26-63T542.8-546q-26.21-26-63-26-36.8 0-62.8 26t-26 63.5q0 37.5 26.2 63 26.21 25.5 63 25.5 36.8 0 62.8-25.5ZM479-484Z",
  chevron_left: "M561-240 320-481l241-241 43 43-198 198 198 198-43 43Z",
  chevron_right: "M530-481 332-679l43-43 241 241-241 241-43-43 198-198Z",
  forum: "M880-81 721-240H300q-24.75 0-42.37-17.63Q240-275.25 240-300v-80h440q24.75 0 42.38-17.63Q740-415.25 740-440v-280h80q24.75 0 42.38 17.62Q880-684.75 880-660v579ZM140-425l75-75h405v-320H140v395ZM80-280v-540q0-24.75 17.63-42.38Q115.25-880 140-880h480q24.75 0 42.38 17.62Q680-844.75 680-820v320q0 24.75-17.62 42.37Q644.75-440 620-440H240L80-280Zm60-220v-320 320Z",
  person_add: "M730-400v-130H600v-60h130v-130h60v130h130v60H790v130h-60ZM252-523q-42-42-42-108t42-108q42-42 108-42t108 42q42 42 42 108t-42 108q-42 42-108 42t-108-42ZM40-160v-94q0-35 17.5-63.5T108-360q75-33 133.5-46.5T360-420q60 0 118 13.5T611-360q33 15 51 43t18 63v94H40Zm60-60h520v-34q0-16-9-30.5T587-306q-71-33-120-43.5T360-360q-58 0-107.5 10.5T132-306q-15 7-23.5 21.5T100-254v34Zm324.5-346.5Q450-592 450-631t-25.5-64.5Q399-721 360-721t-64.5 25.5Q270-670 270-631t25.5 64.5Q321-541 360-541t64.5-25.5ZM360-631Zm0 411Z",
  send: "M120-160v-640l760 320-760 320Zm60-93 544-227-544-230v168l242 62-242 60v167Zm0 0v-457 457Z",
};

function Icon({ name, className = "" }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg className={`icon ${className}`} viewBox="0 -960 960 960" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className={`inv ${display.variable} ${body.variable}`}>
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

export default function InvestigationPage() {
  const router = useRouter();
  const { gameId } = useParams<{ gameId: string }>();
  const [data, setData] = useState<{ game: Game; investigation: Investigation } | null>(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    getGame(gameId)
      .then(async (game) => setData({ game, investigation: await getInvestigation(game.id) }))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) router.replace("/login");
        else setLoadError(err.message);
      });
  }, [gameId, router]);

  if (!data) {
    return (
      <Shell>
        <p role="status" className="loading">
          {loadError || "Opening the investigation..."}
          {loadError && (
            <button type="button" className="ghost" onClick={() => router.push("/dashboard")}>Back to dashboard</button>
          )}
        </p>
      </Shell>
    );
  }
  return <Desk key={data.game.id} {...data} />;
}

/** Runs saves one after another, so an older list never overwrites a newer one. */
function useSaveQueue(report: (problem: string) => void) {
  const queue = useRef<Promise<void>>(Promise.resolve());
  return {
    queue,
    add(save: () => Promise<void>) {
      report("");
      queue.current = queue.current.then(save).catch((err) => report(`Not saved: ${err.message}`));
    },
  };
}

function Desk({ game, investigation }: { game: Game; investigation: Investigation }) {
  const router = useRouter();
  const [problem, setProblem] = useState("");
  const saves = useSaveQueue(setProblem);
  const [marks, setMarks] = useState<Mark[]>(game.marks);
  const caseNo = String(game.case_number).padStart(3, "0");

  function updateMarks(next: Mark[]) {
    setMarks(next);
    saves.add(() => saveMarks(game.id, next));
  }

  return (
    <Shell>
      <Timeline
        marks={marks}
        onChange={updateMarks}
        header={
          <div className="brand">
            <Icon name="policy" className="brass big" />
            <span className="name">Gumshoe</span>
            <span className="eyebrow">• CASE No. {caseNo}</span>
            {problem && <span role="alert" className="problem">{problem}</span>}
          </div>
        }
        onCaseFile={async () => { await saves.queue.current; router.push(`/game/${game.id}`); }}
      />
      <main>
        <Characters initial={investigation.notes} onChange={(notes) => saves.add(() => saveNotes(game.id, notes))} />
        <Chat gameId={game.id} title={game.case.title} initial={investigation.messages} />
        <Helper hints={investigation.hints} />
      </main>
    </Shell>
  );
}

/* ---------- Timeline ---------- */

const CARD_W = 164;
const GROW = 640;
type Draft = { id: string | null; x: number; time: string; note: string };

/** Two rows of cards. A card that would overlap slides right, with a line back to its pin. */
function layOut(marks: Mark[]) {
  const end = [-Infinity, -Infinity]; // right edge of the last card above and below
  return [...marks]
    .sort((a, b) => a.x - b.x)
    .map((mark) => {
      const wanted = mark.x - CARD_W / 2;
      const row = Math.max(wanted, end[0] + 6) <= Math.max(wanted, end[1] + 6) ? 0 : 1;
      const left = Math.max(wanted, end[row] + 6);
      end[row] = left + CARD_W;
      return { mark, above: row === 0, left };
    });
}

function Timeline({ marks, onChange, header, onCaseFile }: {
  marks: Mark[]; onChange: (marks: Mark[]) => void; header: ReactNode; onCaseFile: () => void;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [extra, setExtra] = useState(() => ({ left: GROW + Math.max(0, -Math.min(0, ...marks.map((m) => m.x))), right: 0 }));
  const scroller = useRef<HTMLDivElement>(null);
  const oldLeft = useRef(extra.left);
  const placed = layOut(marks);
  const width = extra.left + Math.max(1600, ...placed.map((p) => p.left + CARD_W + GROW)) + extra.right;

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
    if (!el || oldLeft.current !== extra.left) return;
    if (el.scrollLeft <= 160) setExtra((e) => ({ ...e, left: e.left + GROW }));
    else if (el.scrollLeft + el.clientWidth >= width - 280) setExtra((e) => ({ ...e, right: e.right + GROW }));
  }

  function finish(next: Mark[]) {
    onChange(next);
    setDraft(null);
  }

  function save(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const time = draft.time.trim();
    const note = draft.note.trim();
    if (!time || !note) return;
    if (draft.id) finish(marks.map((m) => (m.id === draft.id ? { ...m, time, note } : m)));
    else finish([...marks, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, x: draft.x, time, note }]);
  }

  const scrollBy = (left: number) => scroller.current?.scrollBy({ left, behavior: "smooth" });

  return (
    <section aria-label="Investigation header and timeline" className="top">
      <header>
        {header}
        <div className="controls">
          <button type="button" className="square" aria-label="Scroll timeline left" onClick={() => scrollBy(-280)}><Icon name="chevron_left" /></button>
          <button type="button" className="square" aria-label="Scroll timeline right" onClick={() => scrollBy(280)}><Icon name="chevron_right" /></button>
          <button type="button" className="ghost" onClick={onCaseFile}>Case File</button>
        </div>
      </header>

      <div className="strip">
        <div className="scroller" ref={scroller} onScroll={growAtEdges}>
          <div className="track" style={{ width }}>
            <button
              type="button"
              className="axis"
              aria-label="Add a time and note to the timeline"
              onClick={(e) => {
                const el = scroller.current!;
                // A keyboard "click" has no pointer position, so use the middle of the view.
                const x = e.detail === 0 ? el.scrollLeft + el.clientWidth / 2 : e.clientX - e.currentTarget.getBoundingClientRect().left;
                setDraft({ id: null, x: Math.round(x - extra.left), time: "", note: "" });
              }}
            />
            <svg className="links" width={width} height="124" aria-hidden="true">
              {placed.map(({ mark, above, left }) => (
                <line key={mark.id} x1={mark.x + extra.left} y1="62" x2={left + extra.left + CARD_W / 2} y2={above ? 48 : 76} />
              ))}
            </svg>
            {placed.map(({ mark, above, left }) => (
              <div key={mark.id}>
                <span className="pin" style={{ left: mark.x + extra.left }} />
                <button
                  type="button"
                  className="mark"
                  title={`${mark.time} ${mark.note}`}
                  style={{ left: left + extra.left, top: above ? 2 : 76 }}
                  onClick={() => setDraft({ ...mark })}
                >
                  <strong>{mark.time}</strong>
                  <span>{mark.note}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {draft && (
        // Floats over the page, so opening it moves nothing.
        <form className="editor" onSubmit={save} key={draft.id ?? `new-${draft.x}`} onKeyDown={(e) => e.key === "Escape" && setDraft(null)}>
          <label className="time">
            Time
            <input autoFocus required maxLength={20} placeholder="9:15 p.m." value={draft.time} onChange={(e) => setDraft({ ...draft, time: e.target.value })} />
          </label>
          <label className="grow">
            Note
            <input required maxLength={140} placeholder="Event note..." value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
          </label>
          {draft.id && <button type="button" className="danger" onClick={() => finish(marks.filter((m) => m.id !== draft.id))}>Delete</button>}
          <button type="button" className="quiet" onClick={() => setDraft(null)}>Cancel</button>
          <button type="submit" className="red">Save</button>
        </form>
      )}
    </section>
  );
}

/* ---------- Characters ---------- */

function Characters({ initial, onChange }: { initial: Note[]; onChange: (notes: Note[]) => void }) {
  const [notes, setNotes] = useState(initial);
  const [adding, setAdding] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const added = useRef(false);

  useEffect(() => {
    if (added.current) list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [notes]);

  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = String(form.get("name")).trim();
    const note = String(form.get("note")).trim();
    if (!name || !note) return;
    const next = [...notes, { name, note, suspect: false }];
    added.current = true;
    setNotes(next);
    setAdding(false);
    onChange(next);
  }

  return (
    <aside aria-label="Suspect and character notes" className="people">
      <h2>Characters</h2>
      <button type="button" className="ghost" aria-expanded={adding} onClick={() => setAdding(!adding)}>
        <Icon name="person_add" /> Mark the character
      </button>
      {adding && (
        <form className="person-form" onSubmit={save}>
          <label>Character name<input name="name" autoFocus required maxLength={40} placeholder="e.g. Clara" /></label>
          <label>Short note<textarea name="note" rows={2} required maxLength={300} placeholder="What do you remember about them?" /></label>
          <div className="actions">
            <button type="button" className="quiet" onClick={() => setAdding(false)}>Cancel</button>
            <button type="submit" className="red">Save</button>
          </div>
        </form>
      )}
      <ul ref={list} className="scroll">
        {notes.map((person, i) => (
          <li key={i}>
            <div>
              <strong>{person.name}</strong>
              <small>{person.suspect ? "SUSPECT" : "NOTED"}</small>
            </div>
            <p>{person.note}</p>
          </li>
        ))}
      </ul>
    </aside>
  );
}

/* ---------- Chat ---------- */

function Chat({ gameId, title, initial }: { gameId: number; title: string; initial: Message[] }) {
  const router = useRouter();
  const [messages, setMessages] = useState(initial);
  const [text, setText] = useState("");
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const feed = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  // Keep the newest message in view.
  useEffect(() => {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [messages, pending]);

  // The box grows with the text, up to the height set in the CSS.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [text]);

  async function send(e?: FormEvent) {
    e?.preventDefault();
    const question = text.trim();
    if (!question || pending) return;
    setPending(question);
    setText("");
    setError("");
    try {
      const message = await askQuestion(gameId, question);
      setMessages((all) => [...all, message]);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) router.replace("/login");
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
      setText((current) => current || question);
    } finally {
      setPending("");
      box.current?.focus();
    }
  }

  function handleKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  }

  return (
    <section aria-label="Interrogation" className="chat">
      <header>
        <h1><Icon name="forum" className="crimson big" /> Interrogation answers</h1>
        <span className="eyebrow">AI CASE DESK</span>
      </header>

      <div ref={feed} className="scroll feed" aria-live="polite">
        {messages.length === 0 && !pending && (
          <p className="empty">{title}<br />Ask about a suspect, a place or an object to begin.</p>
        )}
        {messages.map((m) => (
          <div key={m.id} className="turn">
            <p className="question">{m.question}</p>
            <p className="answer">{m.answer}</p>
          </div>
        ))}
        {pending && (
          <div className="turn">
            <p className="question">{pending}</p>
            <p className="answer muted">Checking the case files...</p>
          </div>
        )}
      </div>

      {error && <p role="alert" className="problem">{error}</p>}
      <form className="composer" onSubmit={send}>
        <textarea
          ref={box}
          rows={1}
          maxLength={500}
          autoFocus
          aria-label="Ask the AI a question about the case"
          placeholder="Ask about the case..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKey}
        />
        <button type="submit" className="red" disabled={!text.trim() || !!pending}>
          Ask AI <Icon name="send" />
        </button>
      </form>
    </section>
  );
}

/* ---------- Lee ---------- */

function Helper({ hints }: { hints: string[] }) {
  const [shown, setShown] = useState(-1);
  const next = () => setShown((i) => (i + 1) % hints.length);
  return (
    <aside aria-label="Case helper Lee" className="helper">
      <div role="status" className="bubble">
        <p>{shown < 0 ? "hii I am Lee , need some help ?" : hints[shown]}</p>
        <small>TAP ME</small>
      </div>
      <button type="button" aria-label="Click Lee for a case hint" onClick={next}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/chang/lee.png" alt="Lee, the detective's helper" />
      </button>
    </aside>
  );
}

const css = `
body{margin:0;background:#231A14}
.inv, .inv *{box-sizing:border-box}
/* Exactly one screen: the page never scrolls, only the panels inside it. */
.inv{position:fixed; inset:0; display:flex; flex-direction:column; overflow:hidden; background:#231A14; color:#F1DFD5;
  font:400 14px/22px var(--inv-body),'Courier Prime',monospace; -webkit-font-smoothing:antialiased}
.inv h1, .inv h2, .inv p, .inv ul{margin:0; padding:0}
.inv h1, .inv h2, .inv .name{font-family:var(--inv-display),'Oswald',sans-serif; text-transform:uppercase; font-weight:600}
.inv h1, .inv h2, .inv .name{font-size:22px; line-height:28px; letter-spacing:.75px}
.inv button, .inv input, .inv textarea{font:inherit; color:inherit; margin:0}
.inv button{cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:6px; flex:none; border:0; border-radius:2px; background:transparent; padding:0}
.inv button:disabled{opacity:.5; cursor:default}
.inv :focus-visible{outline:2px solid #D4A438; outline-offset:1px}
.inv .wallpaper{position:absolute; inset:0; opacity:.2; pointer-events:none; color:#50443D}
.inv .wallpaper svg{display:block; width:100%; height:100%}
.inv .icon{width:18px; height:18px; flex:none; fill:currentColor}
.inv .icon.big{width:24px; height:24px}
.inv .brass{color:#D4A438}
.inv .crimson{color:#A91D1A}
.inv .muted{color:#D4C3BA}
.inv .eyebrow{color:#D4A438; font-size:12px; letter-spacing:.5px}
.inv .problem{color:#FF8A80; font-size:12px}
.inv .loading{position:relative; margin:auto; padding:24px; display:flex; flex-direction:column; align-items:center; gap:16px}
.inv .red{background:#A91D1A; color:#fff; font-weight:700; padding:6px 16px}
.inv button.red{background:#A91D1A; padding:6px 16px}
.inv button.ghost{border:1px solid #D4A438; color:#D4A438; padding:6px 16px; font-size:12px}
.inv button.ghost:hover{background:#5C4200; color:#FFDEA2}
.inv button.square{width:32px; height:32px; border:1px solid #50443D; color:#D4C3BA}
.inv button.quiet{border:1px solid #50443D; color:#D4C3BA; padding:6px 10px}
.inv button.danger{border:1px solid #DE3730; color:#DE3730; padding:6px 10px}

.inv .top{position:relative; z-index:3; flex:none; width:100%; max-width:1152px; margin:0 auto; padding:8px 24px 4px; display:flex; flex-direction:column; gap:6px}
.inv .top header{display:flex; justify-content:space-between; align-items:center; gap:16px}
.inv .brand{display:flex; align-items:center; gap:8px; min-width:0}
.inv .controls{display:flex; gap:8px}
.inv .strip{background:#2E231C; border:1px solid #50443D; border-radius:4px; padding:4px}
.inv .scroller{overflow-x:auto; overflow-y:hidden; overscroll-behavior-x:contain; background:#271E18; scrollbar-width:thin; scrollbar-color:#50443D #231A14}
.inv .track{position:relative; height:124px; user-select:none}
.inv button.axis{position:absolute; left:0; top:52px; width:100%; height:20px; cursor:crosshair; border-radius:0;
  background:linear-gradient(#50443D,#50443D) center/100% 2px no-repeat, repeating-linear-gradient(90deg, transparent 0 40px, #50443D 40px 41px, transparent 41px 80px) center/80px 10px repeat-x}
.inv button.axis:hover{background-image:linear-gradient(#D4A438,#D4A438), repeating-linear-gradient(90deg, transparent 0 40px, #50443D 40px 41px, transparent 41px 80px)}
.inv .links{position:absolute; left:0; top:0; pointer-events:none; stroke:#D4A438; stroke-width:1}
.inv .pin{position:absolute; top:56px; width:12px; height:12px; margin-left:-6px; border-radius:50%; background:#A91D1A; border:2px solid #D4A438; pointer-events:none}
.inv button.mark{position:absolute; width:164px; height:46px; flex-direction:column; align-items:stretch; justify-content:center; gap:0; padding:2px 8px; text-align:left;
  background:#392E28; border:1px solid #50443D; border-radius:4px; font-size:12px; line-height:16px}
.inv button.mark:hover{border-color:#D4A438}
.inv .mark strong{color:#D4A438; font-weight:400}
.inv .mark span{white-space:nowrap; overflow:hidden; text-overflow:ellipsis}
.inv .editor{position:absolute; left:24px; right:24px; top:100%; display:flex; flex-wrap:wrap; align-items:flex-end; gap:8px; padding:8px; background:#392E28; border:1px solid #D4A438; border-radius:4px; box-shadow:0 12px 30px #000a}
.inv label{display:flex; flex-direction:column; gap:4px; font-size:12px; text-transform:uppercase; color:#D4C3BA}
.inv label.time{width:128px}
.inv label.grow{flex:1; min-width:192px}
.inv input, .inv label textarea{width:100%; padding:4px 8px; background:#231A14; border:1px solid #50443D; border-radius:2px; font-size:14px; resize:none; text-transform:none; color:#F1DFD5}

.inv main{position:relative; flex:1; min-height:0; display:grid; grid-template-columns:3fr 6fr 3fr; grid-template-rows:minmax(0,1fr); gap:16px; padding:8px 0}
.inv .scroll{flex:1; min-height:0; overflow-y:auto; overscroll-behavior:contain; scrollbar-width:thin; scrollbar-color:#50443D #231A14}
.inv .people, .inv .chat{min-height:0; display:flex; flex-direction:column; gap:8px; background:#2E231C; border:1px solid #50443D; padding:12px 16px}
.inv .people{border-left:0; border-radius:0 4px 4px 0}
.inv .people > h2{border-bottom:1px solid #50443D; padding-bottom:6px}
.inv .person-form{flex:none; max-height:60%; overflow-y:auto; display:flex; flex-direction:column; gap:8px; padding:8px; background:#392E28; border:1px solid #D4A438; border-radius:4px}
.inv .actions{display:flex; justify-content:flex-end; gap:6px}
.inv ul{list-style:none; display:flex; flex-direction:column; gap:8px; padding-right:4px}
.inv li{flex:none; padding:8px; background:#392E28; border:1px solid #50443D; border-radius:4px; color:#D4C3BA; overflow-wrap:anywhere}
.inv li div{display:flex; justify-content:space-between; gap:8px; margin-bottom:4px}
.inv li strong{color:#D4A438; font-size:16px}
.inv li small{font-size:12px}

.inv .chat{border-radius:4px}
.inv .chat header{display:flex; justify-content:space-between; align-items:center; gap:8px; border-bottom:1px solid #50443D; padding-bottom:6px}
.inv .chat h1{display:flex; align-items:center; gap:8px}
.inv .feed{display:flex; flex-direction:column; gap:20px; padding-right:8px}
.inv .empty{margin:auto; text-align:center; color:#D4C3BA}
.inv .turn{flex:none; display:flex; flex-direction:column; gap:10px; overflow-wrap:anywhere; white-space:pre-wrap}
.inv .question{align-self:flex-end; max-width:80%; padding:8px 14px; background:#463932; border-radius:14px 14px 2px 14px}
.inv .answer{font-size:16px; line-height:26px}
.inv .composer{flex:none; display:flex; align-items:flex-end; gap:8px; padding:8px 8px 8px 16px; background:#231A14; border:1px solid #50443D; border-radius:16px}
.inv .composer:focus-within{border-color:#D4A438}
.inv .composer textarea{flex:1; min-width:0; max-height:132px; padding:6px 0; resize:none; background:transparent; border:0; outline:0; font-size:16px; line-height:24px}
.inv .composer button{border-radius:10px; min-height:36px}

.inv .helper{min-height:0; display:flex; flex-direction:column; justify-content:flex-end; align-items:center; gap:8px; padding:0 12px}
.inv .bubble{flex:none; max-width:100%; max-height:45%; overflow:hidden; text-align:center; padding:10px 20px; background:#392E28; border:2px solid #D4A438; border-radius:28px}
.inv .bubble small{color:#D4A438; font-size:12px}
.inv .helper button{flex:0 1 320px; min-height:0; width:100%}
.inv .helper img{width:100%; height:100%; object-fit:contain; object-position:bottom}

@media (max-width:900px){
  .inv{position:static; min-height:100dvh; overflow:visible}
  .inv main{grid-template-columns:1fr; grid-template-rows:320px 480px 360px; padding:8px 16px}
}
`;