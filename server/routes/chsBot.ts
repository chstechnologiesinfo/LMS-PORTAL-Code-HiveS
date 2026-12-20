import type { FastifyInstance } from 'fastify';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

interface ChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatBody {
  message: string;
  history?: ChatHistoryItem[];
}

interface BotReplyEntry {
  id: string;
  keywords: string[];
  reply: string;
}

interface BotRepliesConfig {
  fallbackReply: string;
  entries: BotReplyEntry[];
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repliesPath = path.resolve(__dirname, '../knowledge/botReplies.json');

function loadBotReplies(): BotRepliesConfig {
  return JSON.parse(readFileSync(repliesPath, 'utf-8')) as BotRepliesConfig;
}

function findBotReply(message: string): { reply: string; matchedId: string | null } {
  const config = loadBotReplies();
  const normalized = message
    .toLowerCase()
    .replace(/[^\w\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = new Set(normalized.split(' '));

  let bestEntry: BotReplyEntry | null = null;
  let bestScore = 0;

  for (const entry of config.entries) {
    let score = 0;
    for (const rawKeyword of entry.keywords) {
      const keyword = rawKeyword.toLowerCase().trim();
      if (!keyword) continue;

      if (keyword.includes(' ')) {
        if (normalized.includes(keyword)) {
          score += 3;
        }
      } else if (words.has(keyword)) {
        score += 1;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  return bestEntry
    ? { reply: bestEntry.reply, matchedId: bestEntry.id }
    : { reply: config.fallbackReply, matchedId: null };
}

export default async function chsBotRoutes(fastify: FastifyInstance) {
  fastify.post<{ Body: ChatBody }>(
    '/api/chs-bot/chat',
    {
      config: { rateLimit: { max: 30, timeWindow: '1 minute' } },
      schema: {
        body: {
          type: 'object',
          additionalProperties: false,
          required: ['message'],
          properties: {
            message: { type: 'string', minLength: 1, maxLength: 2000 },
            history: {
              type: 'array',
              maxItems: 10,
              items: {
                type: 'object',
                additionalProperties: false,
                required: ['role', 'content'],
                properties: {
                  role: { type: 'string', enum: ['user', 'assistant'] },
                  content: { type: 'string', minLength: 1, maxLength: 2000 },
                },
              },
            },
          },
        },
      },
    },
    async (request) => {
      const { reply: replyText, matchedId } = findBotReply(request.body.message);
      return {
        success: true,
        assistant: 'CHS BOT',
        reply: replyText,
        matchedId,
      };
    }
  );
}
