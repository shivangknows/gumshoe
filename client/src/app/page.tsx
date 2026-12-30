// Place at: frontend/src/app/page.tsx
// Server component on purpose (no "use client"): nothing here needs state anymore.

import type { Metadata } from "next";
import Link from "next/link";
import { Bebas_Neue, Special_Elite } from "next/font/google";

export const metadata: Metadata = {
  title: "Gumshoe | AI Detective Game",
  description: "Someone here is lying. Question suspects, break alibis, prove it.",
};

// next/font self-hosts the fonts: no render-blocking @import, no flash of unstyled text.
const display = Bebas_Neue({ weight: "400", subsets: ["latin"], display: "swap", variable: "--font-display" });
const body = Special_Elite({ weight: "400", subsets: ["latin"], display: "swap", variable: "--font-body" });

const css = `
:root{
  --bg:#241710; --ink:#1B1A17; --cream:#F3EEDF; --paper-dim:#D8CBB5;
  --gold:#E9B44C; --gold-hi:#FFD27A; --red:#B3261E; --red-deep:#9E1F18; --red-text:#8E1B14;
  --wood:#6B4228; --wood-edge:#8A5A36;
  --wallpaper:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22240%22%20height%3D%22240%22%20fill%3D%22none%22%20stroke%3D%22%23D9BC93%22%20stroke-opacity%3D%22.14%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Ccircle%20cx%3D%2238%22%20cy%3D%2238%22%20r%3D%2216%22%2F%3E%3Cpath%20d%3D%22M50%2050l18%2018%22%2F%3E%3Cpath%20d%3D%22M128%2052q4-30%2018-28%208%208%2016%200%2014-2%2018%2028M112%2054q42%2014%2084%200%22%2F%3E%3Cpath%20d%3D%22M30%20130h26q2%2026%2022%2024t14-22h-18q0%2010-9%2010t-7-12H30zM84%20122q-8-10%202-18%22%2F%3E%3Ccircle%20cx%3D%22160%22%20cy%3D%22124%22%20r%3D%2211%22%2F%3E%3Cpath%20d%3D%22M171%20124h40M198%20124v12M209%20124v9%22%2F%3E%3Cpath%20d%3D%22M42%20208q-6-30%2014-30t14%2030M50%20212q-4-26%206-26t6%2028M57%20216v-20%22%2F%3E%3Cpath%20d%3D%22M128%20190q10-16%2018-2t-6%2030q-14%206-12-28M178%20176q10-16%2018-2t-6%2030q-14%206-12-28%22%2F%3E%3Ctext%20x%3D%22104%22%20y%3D%22112%22%20font-size%3D%2226%22%20fill%3D%22%23D9BC93%22%20fill-opacity%3D%22.14%22%20stroke%3D%22none%22%3E%3F%3C%2Ftext%3E%3C%2Fsvg%3E");
}
body{margin:0;background:var(--bg)}

.noir{
  min-height:100dvh; display:flex; flex-direction:column; box-sizing:border-box;
  background:var(--bg) var(--wallpaper); color:var(--cream);
  font-family:var(--font-body),'Courier New',monospace;
}
.noir :focus-visible{outline:3px solid var(--gold-hi); outline-offset:3px}

.top{display:flex; justify-content:space-between; align-items:center; padding:16px 20px}
.noir a.brand{font:400 32px/1 var(--font-display),sans-serif; letter-spacing:3px; color:var(--cream); text-decoration:none}
.noir a.brand:hover{color:var(--gold-hi)}

.btn{
  display:inline-flex; align-items:center; justify-content:center; box-sizing:border-box;
  min-height:44px; padding:0 26px; font:400 16px var(--font-body),monospace;
  text-decoration:none; cursor:pointer; transition:filter .15s;
}
.btn:hover{filter:brightness(1.2)}
.noir .btn-ghost{color:var(--gold); border:2px solid var(--gold); background:transparent}
.noir .btn-red{color:#fff; background:var(--red); border:0; padding:0 30px; font-size:17px}

.main{flex:1; min-height:0; display:flex; flex-direction:column; align-items:center; text-align:center; padding:0 16px; overflow:hidden}
.main h1{margin:0; font:400 clamp(40px,min(9vh,13vw),84px)/1 var(--font-display),sans-serif; letter-spacing:2px}
.tagline{margin:6px 0 14px; font-size:17px; color:var(--paper-dim); max-width:36ch}

/* Mobile first: show the centre of the scene (the evidence board) at a readable size. */
.scene{flex:none; width:760px; max-width:none; height:auto; align-self:center; margin-top:12px; font-family:var(--font-body),monospace}
.scene text{font-family:var(--font-body),monospace}

.desk{height:56px; flex:none; background:var(--wood); border-top:10px solid var(--wood-edge)}

/* Desktop: lock to the viewport and let the scene fill the free space. */
@media (min-width:641px){
  .noir{height:100dvh; min-height:560px}
  .top{padding:16px 32px}
  .scene{flex:1; min-height:0; width:100%; max-width:100%; align-self:stretch; margin-top:8px}
}
`;

export default function Landing() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className={`noir ${display.variable} ${body.variable}`}>
        <header className="top">
          <Link href="/" className="brand">Gumshoe</Link>
          <Link href="/login" className="btn btn-ghost">Log in</Link>
        </header>

        <main className="main">
          <h1>Someone here is lying</h1>
          <p className="tagline">An AI detective game. Question suspects, break alibis, prove it.</p>
          <Link href="/register" className="btn btn-red">Start investigating</Link>

          <svg
            className="scene"
            role="img"
            aria-label="A detective’s desk with a lit lamp, an evidence board and a fedora hat"
            viewBox="0 0 1200 440"
            preserveAspectRatio="xMidYMax meet"
            fill="#1B1A17"
          >
            <rect x="310" y="20" width="580" height="350" fill="#B98A55" stroke="#5A3A22" strokeWidth="16" />
            <path d="M425 110L600 250L775 110L425 110" fill="none" stroke="#B3261E" strokeWidth="3" />
            <g transform="translate(425 115) rotate(-6)"><rect x="-58" y="-40" width="116" height="92" fill="#F3EEDF" /><text y="34" textAnchor="middle" fontSize="18">Ada</text><circle cy="-6" r="17" fill="#2B2A27" /><path d="M-27 22Q0-2 27 22Z" fill="#2B2A27" /><circle cy="-38" r="7" fill="#B3261E" /></g>
            <g transform="translate(775 115) rotate(5)"><rect x="-58" y="-40" width="116" height="92" fill="#F3EEDF" /><text y="34" textAnchor="middle" fontSize="18">Clara</text><circle cy="-6" r="17" fill="#2B2A27" /><path d="M-27 22Q0-2 27 22Z" fill="#2B2A27" /><circle cy="-38" r="7" fill="#B3261E" /></g>
            <g transform="translate(600 255) rotate(-2)"><rect x="-58" y="-40" width="116" height="92" fill="#F3EEDF" /><text y="34" textAnchor="middle" fontSize="18">Bruno</text><circle cy="-6" r="17" fill="#2B2A27" /><path d="M-27 22Q0-2 27 22Z" fill="#2B2A27" /><circle cy="-38" r="7" fill="#B3261E" /></g>

            <text x="600" y="120" fontSize="64" textAnchor="middle" fill="#8E1B14">?</text>
            <text x="420" y="300" fontSize="18" textAnchor="middle">9:15 p.m.</text>
            <text x="785" y="300" fontSize="18" textAnchor="middle">missing ledger</text>
            <path d="M175 165L40 430H390Z" fill="#FFD27A" opacity=".16" />
            <g stroke="#D9A441" strokeWidth="10" fill="none" strokeLinecap="round"><path d="M80 420L60 270L165 135" /></g>
            <path d="M135 110Q205 80 240 160L130 188Z" fill="#D9A441" />
            <ellipse cx="185" cy="175" rx="55" ry="12" transform="rotate(-14 185 175)" fill="#FFF0C2" />
            <ellipse cx="80" cy="424" rx="55" ry="12" fill="#D9A441" />
            <g transform="translate(1030 395)"><ellipse rx="150" ry="28" fill="#0B0F0F" /><path d="M-82-8Q-85-105-40-112Q0-88 40-112Q85-105 82-8Q0 18-82-8Z" fill="#4B3A2C" /><path d="M-83-36Q0-10 83-36L82-10Q0 18-82-10Z" fill="#9E1F18" /></g>
            <g fill="none" stroke="#D9A441" strokeWidth="9"><circle cx="330" cy="405" r="28" /><path d="M355 420L410 434" strokeLinecap="round" /></g>

            <g transform="rotate(-3 640 420)"><rect x="560" y="398" width="170" height="40" fill="#F3EEDF" /><text x="645" y="424" fontSize="18" textAnchor="middle">CASE No. 001</text></g>
            <g transform="translate(935 20)">
              <rect width="230" height="240" fill="#2A1B12" stroke="#8A5A36" strokeWidth="10" />
              <path d="M0 80H230M0 160H230" stroke="#8A5A36" strokeWidth="8" />
              <path fill="#9E1F18" d="M14 20h18v56H14zM112 14h20v62h-20zM60 98h16v58H60zM170 184h20v52h-20z" />
              <path fill="#D9A441" d="M34 28h14v48H34zM164 24h16v52h-16zM18 104h22v52H18zM126 180h16v56h-16z" />
              <path fill="#4F6B62" d="M50 16h22v60H50zM182 32h24v44h-24zM150 96h18v60h-18zM16 178h24v58H16z" />
              <path fill="#C9BFA6" d="M74 30h12v46H74zM42 110h14v46H42zM170 108h14v48h-14zM44 190h14v46H44z" />
              <path fill="#6D4C7D" d="M134 26l16-4 12 52-16 4zM78 94h20v62H78zM62 182h18v54H62z" />
            </g>
          </svg>
        </main>

        <div aria-hidden="true" className="desk" />
      </div>
    </>
  );
}