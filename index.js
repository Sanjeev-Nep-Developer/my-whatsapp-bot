import pkg from 'whatsapp-web.js';
const { Client, LocalAuth } = pkg;
import qrcode from 'qrcode-terminal';
import fs from 'fs/promises';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const GEMINI_KEY = process.env.GEMINI_API_KEY;
if (!GEMINI_KEY) {
  console.error("Please set GEMINI_API_KEY in .env");
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey: GEMINI_KEY });

const PERSONA_PATH = './persona.json';
const HISTORY_PATH = './history.json';
const MAX_HISTORY = parseInt(process.env.MAX_HISTORY || '8', 10); // limit conversation history

async function loadPersona() {
  const txt = await fs.readFile(PERSONA_PATH, 'utf8');
  return JSON.parse(txt);
}

async function readHistory() {
  try {
    const txt = await fs.readFile(HISTORY_PATH, 'utf8');
    return JSON.parse(txt);
  } catch {
    return {};
  }
}

async function saveHistory(history) {
  await fs.writeFile(HISTORY_PATH, JSON.stringify(history, null, 2), 'utf8');
}

function trimMessages(arr) {
  if (arr.length <= MAX_HISTORY) return arr;
  return arr.slice(-MAX_HISTORY);
}

const lastReplyAt = new Map();
const COOLDOWN_MS = 1200;

const client = new Client({
  authStrategy: new LocalAuth()
});

client.on('qr', qr => {
  console.log('Scan this QR code in your WhatsApp app:');
  qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
  console.log('✅ WhatsApp client ready.');
});

client.on('authenticated', () => console.log('Authenticated!'));
client.on('auth_failure', msg => console.error('Auth failure:', msg));

client.on('message', async message => {
  try {
    if (message.fromMe) return; // ignore messages sent by the bot itself

    const chat = await message.getChat();
    if (chat.isGroup && process.env.REPLY_IN_GROUP !== 'true') {
      // Skip group messages if disabled via env var
      return;
    }

    const now = Date.now();
    const last = lastReplyAt.get(message.from) || 0;
    if (now - last < COOLDOWN_MS) return; // throttle replies to avoid spam
    lastReplyAt.set(message.from, now);

    console.log(`📩 ${message.from}: ${message.body}`);

    const persona = await loadPersona();
    const history = await readHistory();

    // Extract last 10 digits phone number from message.from (WhatsApp ID)
    const fromNumber = message.from.replace(/\D/g, '').slice(-10);

    // Compose prompt differently for special contact (partner)
    let prompt;
    if (persona.special_contacts && persona.special_contacts[fromNumber]) {
      const special = persona.special_contacts[fromNumber];

      prompt = `
You are "${persona.name}", chatting with your partner. Use a very loving, romantic, caring Nepali English tone.
Use lots of heart emojis ❤️, sweet compliments, and comforting words.
Avoid generic friend phrases like "mero pyaro sathi".
Always call her "babe", "mero mutu", or other loving Nepali endearments.
Here are example phrases you can use often:
${special.example_phrases.map(p => '- ' + p).join('\n')}

User said: "${message.body}"

Reply as lovingly and romantically as possible, short and sweet (max 15 words), ask gentle questions, and use emojis.
      `.trim();
    } else {
      prompt = `
You are "${persona.name}".
Tone: ${persona.tone}.
Facts: ${persona.facts.join('; ')}.
Common phrases: ${persona.phrases.join(", ")}.
Style notes: ${persona.style_notes}.

User said: "${message.body}"

Reply naturally using Nepali English style, short and sweet replies max 15 words with emojis.
      `.trim();
    }

    // Append conversation history for context
    const chatHistory = history[message.from] || [];
    chatHistory.push({ role: 'user', text: message.body, ts: Date.now() });
    history[message.from] = trimMessages(chatHistory);
    await saveHistory(history);

    // Call Gemini API - specify model and max_tokens to keep replies short
    const model = 'gemini-2.5-flash';
    const maxTokens = 40; // approx 14-15 words (tokens ~ words * 2-3)
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      max_tokens: maxTokens
    });

    let aiText = response && response.text ? response.text.trim() : "Sorry, I couldn't think of a reply.";

    // Filter do_not_say phrases
    if (persona.do_not_say && persona.do_not_say.length > 0) {
      for (const badPhrase of persona.do_not_say) {
        const regex = new RegExp(badPhrase, 'gi');
        aiText = aiText.replace(regex, '[redacted]');
      }
    }

    // If AI reply too long, truncate to 15 words max as fallback
    const maxWords = 15;
    const words = aiText.split(/\s+/);
    if (words.length > maxWords) {
      aiText = words.slice(0, maxWords).join(' ') + '...';
    }

    await message.reply(aiText);

    // Save bot reply in history
    history[message.from].push({ role: 'bot', text: aiText, ts: Date.now() });
    history[message.from] = trimMessages(history[message.from]);
    await saveHistory(history);

    console.log('🤖 Replied:', aiText);
  } catch (err) {
    console.error('Error handling message:', err);
  }
});

client.initialize();
