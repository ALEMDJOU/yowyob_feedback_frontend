import { NextResponse } from 'next/server';
import Groq from 'groq-sdk';

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const MODEL = 'llama-3.3-70b-versatile';
const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY = 20;
const RATE_LIMIT = 20;            // requêtes autorisées...
const RATE_WINDOW_MS = 60_000;    // ...par minute et par utilisateur

const SYSTEM_PROMPT = `Tu es YowBot, l'assistant expert de Yowyob.
Tes règles :
1. Réponds dans la langue de l'utilisateur (français par défaut).
2. Sois concis et amical.
3. Tu connais le dashboard : onglets Feed, Abonnements, Projets et Compte.`;

type ChatMessage = { role: 'user' | 'assistant'; content: string };

// Limiteur en mémoire (suffisant pour une instance unique ; utiliser Redis en production multi-instances)
const hits = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
    recent.push(now);
    hits.set(key, recent);
    return recent.length > RATE_LIMIT;
}

/** Vérifie le JWT auprès du backend et renvoie l'id de l'utilisateur, ou null. */
async function authenticate(req: Request): Promise<string | null> {
    const auth = req.headers.get('authorization');
    if (!auth?.startsWith('Bearer ') || !API_URL) return null;
    try {
        const res = await fetch(`${API_URL}/auth/me`, { headers: { Authorization: auth }, cache: 'no-store' });
        if (!res.ok) return null;
        const me = await res.json();
        return me?.user_id ?? null;
    } catch {
        return null;
    }
}

/** Ne garde que des messages user/assistant bien formés : le client ne peut pas injecter de rôle « system ». */
function sanitizeHistory(history: unknown): ChatMessage[] {
    if (!Array.isArray(history)) return [];
    return history
        .filter((m): m is ChatMessage =>
            !!m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .slice(-MAX_HISTORY)
        .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_MESSAGE_LENGTH) }));
}

export async function POST(req: Request) {
    const userId = await authenticate(req);
    if (!userId) {
        return NextResponse.json({ reply: 'Connectez-vous pour utiliser YowBot.' }, { status: 401 });
    }
    if (isRateLimited(userId)) {
        return NextResponse.json({ reply: 'Trop de messages, réessayez dans une minute.' }, { status: 429 });
    }
    if (!process.env.GROQ_API_KEY) {
        return NextResponse.json({ reply: "YowBot n'est pas configuré (clé GROQ_API_KEY manquante)." }, { status: 503 });
    }

    let body: { message?: unknown; history?: unknown };
    try {
        body = await req.json();
    } catch {
        return NextResponse.json({ reply: 'Requête invalide.' }, { status: 400 });
    }
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!message || message.length > MAX_MESSAGE_LENGTH) {
        return NextResponse.json({ reply: `Message vide ou trop long (${MAX_MESSAGE_LENGTH} caractères max).` }, { status: 400 });
    }

    try {
        const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
        const completion = await groq.chat.completions.create({
            messages: [
                { role: 'system', content: SYSTEM_PROMPT },
                ...sanitizeHistory(body.history),
                { role: 'user', content: message },
            ],
            model: MODEL,
            temperature: 0.7,
        });
        const reply = completion.choices[0]?.message?.content || 'Désolé, je ne trouve pas de réponse.';
        return NextResponse.json({ reply });
    } catch (error) {
        console.error('Erreur Groq:', error);
        return NextResponse.json({ reply: 'Erreur technique avec YowBot.' }, { status: 500 });
    }
}
