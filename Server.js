import http from "http";
import { WebSocketServer } from "ws";

const PORT = process.env.PORT || 8080;
const rooms = new Map();

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Subway 3P WebSocket Server OK");
});

const wss = new WebSocketServer({ server });

wss.on("connection", (ws) => {
  let currentRoom = null;

  ws.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === "join" && msg.room) {
      currentRoom = String(msg.room).toUpperCase();
      if (!rooms.has(currentRoom)) rooms.set(currentRoom, new Set());
      const clients = rooms.get(currentRoom);

      if (!clients.has(ws) && clients.size >= 3) {
        ws.send(JSON.stringify({ type: "room_full", room: currentRoom }));
        return;
      }
      clients.add(ws);
      return;
    }

    if (!currentRoom || !rooms.has(currentRoom)) return;
    for (const peer of rooms.get(currentRoom)) {
      if (peer !== ws && peer.readyState === 1) {
        peer.send(JSON.stringify(msg));
      }
    }
  });

  ws.on("close", () => {
    if (currentRoom && rooms.has(currentRoom)) {
      rooms.get(currentRoom).delete(ws);
      if (rooms.get(currentRoom).size === 0) rooms.delete(currentRoom);
    }
  });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
