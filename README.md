# Universal Local Presence (ULP)

A lightweight, language-agnostic, and open standard for application Rich Presence. 

## The Problem
Proprietary Rich Presence systems (like Discord RPC) rely on OS-specific Inter-Process Communication (IPC) such as Windows Named Pipes or Unix Domain Sockets. They also require game developers to bundle heavy SDKs (like C++ libraries) and pre-upload image assets to closed developer dashboards.

## The Solution
**Universal Local Presence (ULP)** uses standard web protocols (HTTP/REST and WebSockets) over a strictly local loopback (`127.0.0.1`). 
- **Agnostic:** Any language that can send an HTTP POST request can set its presence. No SDKs required.
- **Dynamic Assets:** Pass direct URLs for images. No dashboards, no pre-uploading.
- **Cross-Platform:** Works identically on Windows, macOS, Linux, and even mobile environments.

---

## 1. Connection & Discovery

The Host Application (your chat client) spins up a local web server listening strictly on the local loopback address. 

* **Host Binding:** `127.0.0.1` (Never `0.0.0.0` or local network IPs)
* **Default Port:** `8989`
* **Fallback Ports:** If `8989` is taken, the host must attempt to bind to `8990` through `8999`. 
* **Discovery:** Clients should query `GET http://127.0.0.1:8989/health`. If it fails, iterate through the fallback ports until a `200 OK` is received.

---

## 2. The REST API

For applications that simply need to broadcast their status (fire-and-forget), the REST API is the preferred method.

### `GET /health`
Returns the status and version of the running ULP server.
**Response:** `200 OK`
```json
{
  "status": "ok",
  "version": "1.0.0",
  "app_name": "MyChatClient"
}
POST /presenceSets or updates the user's current presence. Clients should send this every 15-60 seconds as a heartbeat. If the host doesn't receive an update within 5 minutes, the presence is automatically dropped.Response: 200 OK or 400 Bad RequestDELETE /presenceClears the presence. Called when the external application closes or the user goes offline.Response: 200 OK3. The Payload SchemaBoth POST /presence and the WebSocket connection utilize the exact same JSON schema. Maximum payload size is 16 KB.FieldTypeRequiredDescriptionclient_idstringYesUnique identifier for your app (e.g., nexus_rpg_001).namestringYesThe display name of the application.statestringNoCurrent party/group status. Max 128 chars.detailsstringNoWhat the player is doing. Max 128 chars.timestampsobjectNostart and/or end Unix epoch times (in milliseconds).assetsobjectNoDirect image URLs. Keys: large_image, large_text, small_image, small_text.partyobjectNocurrent_size (int) and max_size (int).Example Payload{
  "client_id": "nexus_rpg",
  "name": "Nexus RPG",
  "state": "Exploring the Void",
  "details": "Level 42 Mage",
  "timestamps": {
    "start": 1719543821000
  },
  "assets": {
    "large_image": "https://assets.nexusgame.com/zones/void.png",
    "large_text": "The Void Sector"
  },
  "party": {
    "current_size": 1,
    "max_size": 4
  }
}
4. Security ConstraintsTo ensure the host machine remains secure, host applications MUST implement the following:Localhost Only: Only accept connections bound to 127.0.0.1.Strict CORS: Reject OPTIONS preflight requests from untrusted web browser origins to prevent malicious websites from spoofing presence.Rate Limiting: Drop connections from client_ids sending more than 10 updates per second.Size Limits: Reject JSON payloads exceeding 16 kilobytes.