import { createServer } from "node:http";
import { Server } from "socket.io";

const httpServer = createServer();
const io = new Server(httpServer, { cors: { origin: process.env.CLIENT_ORIGIN || "*" } });
const rooms = new Map();

io.on("connection", socket => {
  socket.on("join_room", roomName => {
    const room = String(roomName || "mesa-demo").slice(0,80);
    socket.join(room);
    socket.emit("table_snapshot", rooms.get(room) || []);
  });
  socket.on("table_event", event => {
    if (!event || typeof event.room !== "string") return;
    const room = event.room.slice(0,80);
    const safeEvent = { type: event.type, area: event.area, token: event.token, message: event.message };
    const history = rooms.get(room) || [];
    history.push(safeEvent);
    rooms.set(room, history.slice(-100));
    socket.to(room).emit("table_event", safeEvent);
  });
});

const port = Number(process.env.PORT || 3001);
httpServer.listen(port, () => console.log(`VTT realtime server listening on :${port}`));