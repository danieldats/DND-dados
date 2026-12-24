import { createServer } from "node:http";
import { randomInt } from "node:crypto";
import { Server } from "socket.io";
import { evaluateFormula } from "./src/engine/formulaEngine.js";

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
    if (!socket.rooms.has(room)) return;
    const safeEvent = { type: event.type, area: event.area, token: event.token, message: event.message };
    const history = rooms.get(room) || [];
    history.push(safeEvent);
    rooms.set(room, history.slice(-100));
    socket.to(room).emit("table_event", safeEvent);
  });

  // Las tiradas se calculan aquí: nunca se acepta un total calculado por el cliente.
  socket.on("roll_request", request => {
    if (!request || typeof request.room !== "string" || typeof request.formula !== "string") return;
    const room = request.room.slice(0,80);
    if (!socket.rooms.has(room) || request.formula.length > 500) return;
    try {
      const result = evaluateFormula(request.formula, [], [], {}, {
        rng: sides => randomInt(1, sides + 1)
      });
      const entry = {
        type: "log",
        message: `${String(request.characterName || "Jugador").slice(0,60)}: ${String(request.actionName || "Tirada").slice(0,80)} — ${result.total} [${result.trace.join(" | ")}]`
      };
      const history = rooms.get(room) || [];
      history.push(entry);
      rooms.set(room, history.slice(-100));
      io.to(room).emit("roll_result", { ...entry, total: result.total, trace: result.trace, diceResults: result.diceResults });
      io.to(room).emit("table_event", entry);
    } catch (error) {
      socket.emit("roll_error", { message: error instanceof Error ? error.message : "No se pudo resolver la fórmula." });
    }
  });
});

const port = Number(process.env.PORT || 3001);
httpServer.listen(port, () => console.log(`VTT realtime server listening on :${port}`));
