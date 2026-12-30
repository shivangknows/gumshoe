// Place at: frontend/src/app/dashboard/page.tsx
"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { Oswald, Courier_Prime } from "next/font/google";
import { ApiError, getMe, logout, startGame, type User } from "@/lib/api";

const display = Oswald({ weight: ["600", "700"], subsets: ["latin"], display: "swap", variable: "--dash-display" });
const body = Courier_Prime({ weight: ["400", "700"], subsets: ["latin"], display: "swap", variable: "--dash-body" });

// Material Symbols shapes, inlined so no icon font has to load.
const ICONS = {
  policy: "M480-80q-140-35-230-162.5T160-522v-238l320-120 320 120v238q0 78-21.5 154.5T703-225L563-359q-19 11-40.16 18-21.16 7-42.84 7-62 0-105.5-43T331-482.5q0-62.5 43.5-106T480-632q62 0 105.5 43.5T629-482q0 21-6 42t-19 38l88 84q24-43 36-96.5T740-522v-198.48L480-815l-260 94.52V-522q0 131 72.5 236.5T480.2-142q28.8-8 70.3-33t65.5-48l42 43q-35 32-83.5 60.5T480-80Zm63-339.5q26-25.5 26-63T542.8-546q-26.21-26-63-26-36.8 0-62.8 26t-26 63.5q0 37.5 26.2 63 26.21 25.5 63 25.5 36.8 0 62.8-25.5ZM479-484Z",
  folder_open: "M140-160q-23 0-41.5-18.5T80-220v-520q0-23 18.5-41.5T140-800h281l60 60h339q23 0 41.5 18.5T880-680H455l-60-60H140v520l102-400h698L833-206q-6 24-22 35t-41 11H140Zm63-60h572l84-340H287l-84 340Zm0 0 84-340-84 340Zm-63-460v-60 60Z",
  description: "M319-250h322v-60H319v60Zm0-170h322v-60H319v60ZM220-80q-24 0-42-18t-18-42v-680q0-24 18-42t42-18h361l219 219v521q0 24-18 42t-42 18H220Zm331-554v-186H220v680h520v-494H551ZM220-820v186-186 680-680Z",
  mystery: "M440-220q125 0 212.5-87.5T740-520q0-125-87.5-212.5T440-820q-125 0-212.5 87.5T140-520q0 125 87.5 212.5T440-220Zm0-300Zm0 160q-83 0-147.5-44.5T200-520q28-70 92.5-115T440-680q82 0 146.5 45T680-520q-29 71-93.5 115.5T440-360Zm0-60q55 0 101-26.5t72-73.5q-26-46-72-73t-101-27q-56 0-102 27t-72 73q26 47 72 73.5T440-420Zm0-50q20 0 35-14.5t15-35.5q0-20-15-35t-35-15q-21 0-35.5 15T390-520q0 21 14.5 35.5T440-470Zm0 310q-75 0-140.5-28.5t-114-77q-48.5-48.5-77-114T80-520q0-74 28.5-139.5t77-114.5q48.5-49 114-77.5T440-880q74 0 139.5 28.5T694-774q49 49 77.5 114.5T800-520q0 67-22.5 126T715-287l164 165-42 42-165-165q-48 40-107 62.5T440-160Z",
};

function Icon({ name, className = "" }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg className={`icon ${className}`} viewBox="0 -960 960 960" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

const CASES = [
  { key: "easy", title: "Easy", icon: "folder_open", brief: "Let's solve a short case for now", time: "Estimated time is 5-8 minutes" },
  { key: "medium", title: "Medium", icon: "description", brief: "Let's go through a file", time: "Estimated time is 20 to 30 minutes" },
  { key: "hard", title: "Hard", icon: "mystery", brief: "This one is a real head-scratcher", time: "Estimated time is 2-3 hours" },
] as const;

type CaseKey = (typeof CASES)[number]["key"];

const css = `
body{margin:0;background:#231A14}
.dash, .dash *{box-sizing:border-box}
.dash{
  position:relative; min-height:100vh; display:flex; flex-direction:column; justify-content:space-between;
  overflow-x:hidden; background:#231A14; color:#F1DFD5; line-height:1.5; -webkit-font-smoothing:antialiased;
  font-family:var(--dash-body),'Courier Prime',monospace;
}
.dash h1, .dash h2, .dash p{margin:0}
.dash .loading{margin:auto; padding:24px}
.dash button{font-family:inherit; cursor:pointer; margin:0}
.dash :focus-visible{outline:2px solid #D4A438; outline-offset:2px}
.dash .wallpaper{position:fixed; inset:0; z-index:0; opacity:.2; overflow:hidden; pointer-events:none; color:#50443D}
.dash .wallpaper svg{display:block; width:100%; height:100%}
.dash .icon{width:24px; height:24px; flex:none; fill:currentColor; color:#D4A438}
.dash .icon.red{color:#A91D1A}

.dash header.top, .dash main{position:relative; z-index:1; width:100%; max-width:1024px; margin:0 auto}
.dash header.top{display:flex; align-items:center; justify-content:space-between; gap:16px; padding:24px 24px 16px}
.dash .brand{display:flex; align-items:center; gap:8px; min-width:0}
.dash .brand span{font:700 20px/28px var(--dash-display),'Oswald',sans-serif; letter-spacing:.05em; text-transform:uppercase}
.dash .logout{
  flex:none; background:transparent; border:1px solid #D4A438; color:#D4A438; border-radius:2px;
  padding:8px 16px; font-size:14px; line-height:20px; font-weight:700; letter-spacing:.5px; transition:background-color 120ms, color 120ms;
}
.dash .logout:hover{background:#5C4200; color:#FFDEA2}

.dash main{flex:1; display:flex; flex-direction:column; justify-content:center; gap:32px; padding:32px 24px}
.dash .heading{display:flex; flex-direction:column; align-items:center; gap:8px; text-align:center}
.dash h1{font:700 32px/38px var(--dash-display),'Oswald',sans-serif; letter-spacing:1px; text-transform:uppercase; text-wrap:balance}
.dash .heading p{max-width:65ch; color:#D4C3BA; font-size:16px; line-height:24px; text-wrap:pretty}

.dash .grid{display:grid; grid-template-columns:minmax(0,1fr); gap:24px; align-items:stretch}
.dash .card{
  display:flex; flex-direction:column; justify-content:space-between; gap:24px; padding:32px; cursor:pointer;
  background:#2E231C; border:1px solid #50443D; border-radius:4px; transition:background-color 120ms, border-color 120ms;
}
.dash .card:hover{border-color:#D4A438; background:#392E28}
.dash .card.open{order:-1; background:#392E28; border:2px solid #D4A438}
.dash .stack{display:flex; flex-direction:column; gap:16px}
.dash .card-head{display:flex; align-items:center; justify-content:space-between; gap:8px}
.dash h2{font:700 32px/38px var(--dash-display),'Oswald',sans-serif; letter-spacing:1px; text-transform:uppercase}
.dash .hint{color:#D4C3BA; font-size:14px; line-height:22px}
.dash .details{display:flex; flex-direction:column; gap:8px; padding-top:8px; border-top:1px solid #50443D}
.dash .brief{font-size:20px; line-height:28px; font-weight:700; text-wrap:pretty}
.dash .time{color:#D4A438; font-size:14px; line-height:22px}
.dash .action{padding-top:16px}
.dash .continue{
  width:100%; display:flex; justify-content:center; background:#A91D1A; color:#fff; border:0; border-radius:2px;
  padding:16px 32px; font-size:14px; line-height:20px; font-weight:700; letter-spacing:.5px; transition:background-color 120ms;
}
.dash .continue:hover{background:#92060C}
.dash .continue:disabled{opacity:.6; cursor:wait}

.dash .desk{position:relative; z-index:1; width:100%; background:#463932; border-top:1px solid #50443D; padding:16px 24px}
.dash .desk div{max-width:1024px; margin:0 auto; display:flex; align-items:center; justify-content:space-between; gap:16px; font-size:12px; line-height:16px; letter-spacing:.5px}
.dash .desk span:first-child{color:#D4C3BA}
.dash .desk span:last-child{color:#D4A438}

@media (min-width:768px){
  .dash header.top{padding-left:32px; padding-right:32px}
  .dash main{padding-left:32px; padding-right:32px}
  .dash .desk{padding-left:32px; padding-right:32px}
  .dash .brand span{font-weight:600; font-size:24px; line-height:30px; letter-spacing:.75px}
  .dash .logout{padding-left:24px; padding-right:24px}
  .dash h1{font-size:48px; line-height:54px; letter-spacing:1.5px}
  .dash .grid{grid-template-columns:repeat(3,minmax(0,1fr))}
  .dash .grid.has-open{grid-template-columns:repeat(2,minmax(0,1fr))}
  .dash .card.open{grid-column:span 2}
}
`;

export default function DashboardPage() {
  const router = useRouter();
  const [active, setActive] = useState<CaseKey | null>(null);
  const [status, setStatus] = useState("NO CASE SELECTED");
  const [user, setUser] = useState<User | null>(null);
  const [loadError, setLoadError] = useState("");
  const [starting, setStarting] = useState(false);

  // Only logged-in players may stay on this page.
  useEffect(() => {
    getMe()
      .then(setUser)
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) router.replace("/login");
        else setLoadError(err.message);
      });
  }, [router]);

  function toggle(key: CaseKey) {
    const next = active === key ? null : key;
    setActive(next);
    setStatus(next ? `SELECTED: ${next.toUpperCase()} CASE` : "NO CASE SELECTED");
  }

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>, key: CaseKey) {
    // Keys pressed on the Continue button belong to the button, not the card.
    if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    toggle(key);
  }

  async function startCase(key: CaseKey) {
    if (starting) return;
    setStarting(true);
    setStatus("PREPARING CASE... THIS CAN TAKE A MINUTE");
    try {
      const game = await startGame(key);
      router.push(`/game/${game.id}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) router.replace("/login");
      else setStatus(err instanceof Error ? err.message.toUpperCase() : "COULD NOT OPEN THE CASE");
      setStarting(false);
    }
  }

  async function logOut() {
    setStatus("LOGGING OUT...");
    try {
      await logout();
    } catch (err) {
      // 401 means the session has already ended, so leaving is still right.
      if (!(err instanceof ApiError && err.status === 401)) {
        setStatus("LOG OUT FAILED. TRY AGAIN.");
        return;
      }
    }
    router.replace("/");
  }

  if (!user) {
    return (
      <>
        <style dangerouslySetInnerHTML={{ __html: css }} />
        <div className={`dash ${display.variable} ${body.variable}`}>
          <p role="status" className="loading">{loadError || "Opening your desk..."}</p>
        </div>
      </>
    );
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className={`dash ${display.variable} ${body.variable}`}>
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

        <header className="top">
          <div className="brand">
            <Icon name="policy" />
            <span>Gumshoe</span>
          </div>
          <button type="button" className="logout" onClick={logOut}>Log out</button>
        </header>

        <main>
          <section className="heading">
            <h1>Choose your case file</h1>
            <p>Select a difficulty dossier below to begin your investigation.</p>
          </section>

          <section aria-label="Case difficulty selection">
            <div className={active ? "grid has-open" : "grid"}>
              {CASES.map((c) => {
                const open = active === c.key;
                return (
                  <div
                    key={c.key}
                    role="button"
                    tabIndex={0}
                    aria-expanded={open}
                    className={open ? "card open" : "card"}
                    onClick={() => toggle(c.key)}
                    onKeyDown={(e) => handleKeyDown(e, c.key)}
                  >
                    <div className="stack">
                      <div className="card-head">
                        <h2>{c.title}</h2>
                        <Icon name={c.icon} className={c.key === "hard" ? "red" : ""} />
                      </div>
                      {open ? (
                        <div className="details">
                          <p className="brief">{c.brief}</p>
                          <p className="time">{c.time}</p>
                        </div>
                      ) : (
                        <p className="hint">Click to open case brief</p>
                      )}
                    </div>
                    {open && (
                      <div className="action">
                        <button
                          type="button"
                          className="continue"
                          disabled={starting}
                          onClick={(e) => { e.stopPropagation(); startCase(c.key); }}
                        >
                          Continue
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </main>

        <footer className="desk">
          <div>
            <span>CASE DESK READY</span>
            <span aria-live="polite">{status}</span>
          </div>
        </footer>
      </div>
    </>
  );
}