// Place at: frontend/src/app/register/page.tsx
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bebas_Neue, Special_Elite } from "next/font/google";
import { register } from "@/lib/api";

const display = Bebas_Neue({ weight: "400", subsets: ["latin"], display: "swap", variable: "--font-display" });
const body = Special_Elite({ weight: "400", subsets: ["latin"], display: "swap", variable: "--font-body" });

const css = `
:root{
  --bg:#241710; --ink:#1B1A17; --cream:#F3EEDF;
  --red-deep:#9E1F18; --red-text:#8E1B14; --wood:#6B4228; --gold-hi:#FFD27A;
  --wallpaper:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22240%22%20height%3D%22240%22%20fill%3D%22none%22%20stroke%3D%22%23D9BC93%22%20stroke-opacity%3D%22.14%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Ccircle%20cx%3D%2238%22%20cy%3D%2238%22%20r%3D%2216%22%2F%3E%3Cpath%20d%3D%22M50%2050l18%2018%22%2F%3E%3Cpath%20d%3D%22M128%2052q4-30%2018-28%208%208%2016%200%2014-2%2018%2028M112%2054q42%2014%2084%200%22%2F%3E%3Cpath%20d%3D%22M30%20130h26q2%2026%2022%2024t14-22h-18q0%2010-9%2010t-7-12H30zM84%20122q-8-10%202-18%22%2F%3E%3Ccircle%20cx%3D%22160%22%20cy%3D%22124%22%20r%3D%2211%22%2F%3E%3Cpath%20d%3D%22M171%20124h40M198%20124v12M209%20124v9%22%2F%3E%3Cpath%20d%3D%22M42%20208q-6-30%2014-30t14%2030M50%20212q-4-26%206-26t6%2028M57%20216v-20%22%2F%3E%3Cpath%20d%3D%22M128%20190q10-16%2018-2t-6%2030q-14%206-12-28M178%20176q10-16%2018-2t-6%2030q-14%206-12-28%22%2F%3E%3Ctext%20x%3D%22104%22%20y%3D%22112%22%20font-size%3D%2226%22%20fill%3D%22%23D9BC93%22%20fill-opacity%3D%22.14%22%20stroke%3D%22none%22%3E%3F%3C%2Ftext%3E%3C%2Fsvg%3E");
}
body{margin:0;background:var(--bg)}

.noir{
  min-height:100dvh; display:grid; place-items:center; padding:16px; box-sizing:border-box;
  background:var(--bg) var(--wallpaper);
  font-family:var(--font-body),'Courier New',monospace;
}
.noir :focus-visible{outline:3px solid var(--gold-hi); outline-offset:3px}

.card{
  width:100%; max-width:360px; box-sizing:border-box; padding:28px;
  background:var(--cream); color:var(--ink); border-top:14px solid var(--wood);
  box-shadow:0 20px 40px #000; display:flex; flex-direction:column; gap:8px;
}
.card h1{margin:0 0 12px; color:var(--red-text); font:400 42px/1 var(--font-display),sans-serif; letter-spacing:1px}

.field{
  width:100%; height:42px; box-sizing:border-box; padding:0 10px;
  border:1px solid #57503F; background:#fff; color:inherit; font:inherit;
}
.field:focus{border-color:var(--red-text)}

.show{display:flex; align-items:center; gap:8px; margin-top:2px; cursor:pointer}
.show input{width:18px; height:18px; margin:0; accent-color:var(--red-deep)}

.error{margin:0; min-height:20px; color:var(--red-text)}

.submit{height:46px; background:var(--red-deep); color:#fff; border:0; font:inherit; cursor:pointer; transition:filter .15s}
.submit:hover:not(:disabled){filter:brightness(1.2)}
.submit:disabled{opacity:.6; cursor:wait}

.links{display:flex; flex-direction:column; gap:6px; margin-top:8px; text-align:center}
.card a{color:var(--ink)}
.card a:hover{color:var(--red-text)}
`;

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;

    const form = new FormData(e.currentTarget);
    const password = String(form.get("password") ?? "");
    if (password !== String(form.get("confirm") ?? "")) {
      setError("Passwords don’t match.");
      return;
    }

    setError("");
    setLoading(true);
    try {
      await register(String(form.get("name")), String(form.get("email")), password);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
      setLoading(false);
    }
  }

  const passwordType = showPasswords ? "text" : "password";

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <main className={`noir ${display.variable} ${body.variable}`}>
        <form
          className="card"
          onSubmit={handleSubmit}
          onChange={() => { if (error) setError(""); }}
          aria-busy={loading}
        >
          <h1>Open your file</h1>

          <label htmlFor="name">Detective name</label>
          <input id="name" name="name" className="field" required autoComplete="nickname" />

          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" className="field" required autoComplete="email" />

          <label htmlFor="password">Password</label>
          <input id="password" name="password" type={passwordType} className="field" required minLength={8} autoComplete="new-password" />

          <label htmlFor="confirm">Confirm password</label>
          <input id="confirm" name="confirm" type={passwordType} className="field" required minLength={8} autoComplete="new-password" />

          <label className="show">
            <input type="checkbox" checked={showPasswords} onChange={(e) => setShowPasswords(e.target.checked)} />
            Show passwords
          </label>

          <p role="alert" className="error">{error}</p>

          <button type="submit" className="submit" disabled={loading}>
            {loading ? "Opening file…" : "Sign up"}
          </button>

          <div className="links">
            <Link href="/login">Already have a file? Log in</Link>
            <Link href="/">Back to home</Link>
          </div>
        </form>
      </main>
    </>
  );
}