/**
 * Local Development Server for Aryan Mishra Portfolio
 * Serves static assets and provides the /api/chat endpoint with Groq AI.
 * Zero external dependencies required (Node.js 18+ native http & fetch).
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

// Load environment variables from .env if present
function loadEnv() {
    const envPath = path.join(__dirname, '.env');
    if (fs.existsSync(envPath)) {
        const content = fs.readFileSync(envPath, 'utf8');
        content.split('\n').forEach(line => {
            const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
            if (match) {
                const key = match[1];
                let value = (match[2] || '').trim();
                if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
                if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
                if (!process.env[key]) {
                    process.env[key] = value;
                }
            }
        });
    }
}

loadEnv();

const PORT = process.env.PORT || 3000;
const chatHandler = require('./api/chat.js');

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.woff2': 'font/woff2',
    '.woff': 'font/woff',
    '.ttf': 'font/ttf'
};

const server = http.createServer(async (req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname;

    // Route to API handler
    if (pathname === '/api/chat') {
        try {
            await chatHandler(req, res);
        } catch (err) {
            console.error('API Error:', err);
            if (!res.headersSent) {
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: 'Internal Server Error' }));
            }
        }
        return;
    }

    // Serve static files
    let relativePath = pathname === '/' ? '/index.html' : pathname;
    // Security check against directory traversal
    const safePath = path.normalize(decodeURIComponent(relativePath)).replace(/^(\.\.[\/\\])+/, '');
    const filePath = path.join(__dirname, safePath);

    fs.stat(filePath, (err, stats) => {
        if (err || !stats.isFile()) {
            res.statusCode = 404;
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
            res.end('404 Not Found');
            return;
        }

        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';

        res.statusCode = 200;
        res.setHeader('Content-Type', contentType);
        fs.createReadStream(filePath).pipe(res);
    });
});

server.listen(PORT, () => {
    const hasKey = Boolean(process.env.GROQ_API_KEY);
    console.log(`\n=================================================`);
    console.log(`🚀 Portfolio running at: http://localhost:${PORT}`);
    console.log(`🤖 AI Chat API endpoint: http://localhost:${PORT}/api/chat`);
    console.log(`🔑 Groq API Key: ${hasKey ? 'CONFIGURED ✅' : 'MISSING ⚠️ (Set GROQ_API_KEY in .env)'}`);
    console.log(`=================================================\n`);
});
