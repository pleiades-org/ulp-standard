/**
 * ULP Reference Host Server (Node.js)
 * Represents the background daemon running inside your chat application.
 * Run with: node server.js
 */

const http = require('http');

const DEFAULT_PORT = 8989;
const MAX_PAYLOAD_SIZE = 16 * 1024; // 16 KB
const PRESENCE_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes

// In-memory store for active presences
let currentPresences = new Map();

const server = http.createServer((req, res) => {
    // 1. CORS Headers (Strictly Localhost)
    res.setHeader('Access-Control-Allow-Origin', '[http://127.0.0.1](http://127.0.0.1)');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // Reject non-localhost origins
    if (req.headers.origin && !req.headers.origin.includes('127.0.0.1') && !req.headers.origin.includes('localhost')) {
        res.writeHead(403);
        return res.end(JSON.stringify({ error: "Forbidden origin" }));
    }

    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        return res.end();
    }

    // 2. Routing
    if (req.url === '/health' && req.method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ status: 'ok', version: '1.0.0', app_name: 'ULP Reference Host' }));
    }

    if (req.url === '/presence' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => {
            body += chunk.toString();
            if (body.length > MAX_PAYLOAD_SIZE) {
                req.destroy(); // Terminate connection if payload is too large
            }
        });

        req.on('end', () => {
            try {
                const payload = JSON.parse(body);
                
                // Validate required fields
                if (!payload.client_id || !payload.name) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    return res.end(JSON.stringify({ error: "Missing required fields: client_id, name" }));
                }

                // Store presence and start timeout (heartbeat logic)
                if (currentPresences.has(payload.client_id)) {
                    clearTimeout(currentPresences.get(payload.client_id).timeout);
                }

                const timeout = setTimeout(() => {
                    console.log(`[ULP] Presence for ${payload.client_id} timed out.`);
                    currentPresences.delete(payload.client_id);
                    broadcastToUI();
                }, PRESENCE_TIMEOUT_MS);

                currentPresences.set(payload.client_id, { data: payload, timeout });

                console.log(`[ULP] Updated Presence: ${payload.name} - ${payload.details || ''}`);
                broadcastToUI();

                res.writeHead(200, { 'Content-Type': 'application/json' });
                return res.end(JSON.stringify({ success: true }));
            } catch (e) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                return res.end(JSON.stringify({ error: "Invalid JSON body" }));
            }
        });
        return;
    }

    if (req.url === '/presence' && req.method === 'DELETE') {
        // In a real app, you'd parse the client_id from headers or query params
        // For simplicity, we clear all
        currentPresences.clear();
        console.log(`[ULP] Presence cleared.`);
        broadcastToUI();
        res.writeHead(200);
        return res.end(JSON.stringify({ success: true }));
    }

    // 404 Fallback
    res.writeHead(404);
    res.end();
});

// Mock function to represent sending data to your Tauri Frontend
function broadcastToUI() {
    const activeData = Array.from(currentPresences.values()).map(p => p.data);
    // In Tauri, this would be: app.emit("presence-update", activeData);
}

// Ensure strict local binding
server.listen(DEFAULT_PORT, '127.0.0.1', () => {
    console.log(`[ULP] Host Server running securely on http://127.0.0.1:${DEFAULT_PORT}`);
});
