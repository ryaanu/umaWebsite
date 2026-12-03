
import http from 'node:http';

const PORT = Number(process.env.PORT || 3000);

// Discord configuration
// Set DISCORD_BOT_TOKEN in Railway Variables.
const TOKEN = process.env.DISCORD_BOT_TOKEN;
const CHANNEL_ID =
  process.env.DISCORD_UPDATES_CHANNEL_ID || '1571918162364989470';

const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';
const CACHE_TTL_MS =
  Math.max(15, Number(process.env.CACHE_TTL_SECONDS || 90)) * 1000;

const DISCORD_API = 'https://discord.com/api/v10';

let cache = {
  expiresAt: 0,
  messages: []
};

function send(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });

  res.end(status === 204 ? undefined : JSON.stringify(payload));
}

async function getMessages() {
  if (cache.expiresAt > Date.now()) {
    return {
      messages: cache.messages,
      cached: true
    };
  }

  if (!TOKEN) {
    throw new Error('DISCORD_BOT_TOKEN is not configured.');
  }

  const response = await fetch(
    `${DISCORD_API}/channels/${encodeURIComponent(CHANNEL_ID)}/messages?limit=25`,
    {
      headers: {
        Authorization: `Bot ${TOKEN}`,
        'User-Agent': 'umaLauncher-Website/1.0'
      },
      signal: AbortSignal.timeout(10000)
    }
  );

  if (!response.ok) {
    throw new Error(`Discord API returned HTTP ${response.status}.`);
  }

  const raw = await response.json();

  if (!Array.isArray(raw)) {
    throw new Error('Discord returned an unexpected response.');
  }

  const messages = raw.map((message) => {
    const author = message.author || {};

    const avatar = author.avatar
      ? `https://cdn.discordapp.com/avatars/${author.id}/${author.avatar}.png?size=64`
      : `https://cdn.discordapp.com/embed/avatars/${Number(author.discriminator || 0) % 5}.png`;

    return {
      id: message.id,
      content: message.content || '',
      timestamp: message.timestamp,

      author: {
        name:
          message.member?.nick ||
          author.global_name ||
          author.username ||
          'umaLauncher team',
        avatar
      },

      attachments: (message.attachments || []).map((file) => ({
        name: file.filename,
        url: file.url,
        contentType: file.content_type || ''
      })),

      url: `https://discord.com/channels/${message.guild_id || '@me'}/${CHANNEL_ID}/${message.id}`
    };
  });

  cache = {
    expiresAt: Date.now() + CACHE_TTL_MS,
    messages
  };

  return {
    messages,
    cached: false
  };
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    return send(res, 204, {});
  }

  const url = new URL(
    req.url || '/',
    `http://${req.headers.host || 'localhost'}`
  );

  // Health check
  if (url.pathname === '/health' && req.method === 'GET') {
    return send(res, 200, {
      ok: true,
      service: 'umaLauncher changelog API',
      discordConfigured: Boolean(TOKEN),
      channelConfigured: Boolean(CHANNEL_ID)
    });
  }

  // Changelog endpoint
  if (url.pathname !== '/api/changelogs' || req.method !== 'GET') {
    return send(res, 404, {
      error: 'Not found'
    });
  }

  try {
    const result = await getMessages();

    return send(res, 200, result);
  } catch (error) {
    console.error('[changelogs]', error.message);

    return send(res, 503, {
      error: 'Changelogs are temporarily unavailable.'
    });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`umaLauncher changelog API listening on port ${PORT}`);
  console.log(`Discord updates channel: ${CHANNEL_ID}`);

  if (!TOKEN) {
    console.warn(
      'DISCORD_BOT_TOKEN is missing. Configure it in Railway variables.'
    );
  }
});
