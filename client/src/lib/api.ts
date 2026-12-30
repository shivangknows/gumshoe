// Requests go to this website, and next.config.js passes them on to the server.
const API_URL = "/api";

export type User = { id: number; name: string; email: string };

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function request<T>(path: string, method: "GET" | "POST" | "PUT", body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      credentials: "include", // send and receive the login cookie
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Can’t reach the server. Is the backend running?", 0);
  }

  if (!res.ok) {
    const data = await res.json().catch(() => null);
    const detail = data?.detail;
    // FastAPI sends validation errors as a list, other errors as text.
    // A 500 without details usually means the website could not reach the server.
    const fallback = res.status >= 500 ? "Can’t reach the server. Is the backend running?" : "Something went wrong. Try again.";
    const message = Array.isArray(detail)
      ? detail.map((d) => `${d.loc?.at(-1)}: ${d.msg}`).join(". ")
      : detail ?? fallback;
    throw new ApiError(message, res.status);
  }

  return (res.status === 204 ? undefined : await res.json()) as T;
}

export const register = (name: string, email: string, password: string) =>
  request<User>("/auth/register", "POST", { name, email, password });
export const login = (email: string, password: string) =>
  request<User>("/auth/login", "POST", { email, password });
export const getMe = () => request<User>("/auth/me", "GET");
export const logout = () => request<void>("/auth/logout", "POST");

export type Difficulty = "easy" | "medium" | "hard";
export type Mark = { id: string; x: number; time: string; note: string };
export type Game = {
  id: number;
  case_number: number;
  difficulty: Difficulty;
  case: {
    title: string;
    story: string[];
    suspects: string[];
    key_clues: { text: string; important: boolean }[];
  };
  marks: Mark[];
};

export const startGame = (difficulty: Difficulty) => request<Game>("/games", "POST", { difficulty });
export const getGame = (id: string) => request<Game>(`/games/${encodeURIComponent(id)}`, "GET");
export const saveMarks = (id: number, marks: Mark[]) => request<void>(`/games/${id}/marks`, "PUT", { marks });

export type Message = { id: number; question: string; answer: string };
export type Note = { name: string; note: string; suspect: boolean };
export type Investigation = { messages: Message[]; notes: Note[]; hints: string[] };

export const getInvestigation = (id: number) => request<Investigation>(`/games/${id}/investigation`, "GET");
export const saveNotes = (id: number, notes: Note[]) => request<void>(`/games/${id}/notes`, "PUT", { notes });
export const askQuestion = (id: number, question: string) =>
  request<Message>(`/games/${id}/questions`, "POST", { question });