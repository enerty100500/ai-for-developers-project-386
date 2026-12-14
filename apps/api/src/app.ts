import express from "express";
import { eventTypeCreation } from "./create-event-type.js";
import { openDatabase } from "./database.js";

export function createApp(database = openDatabase(":memory:")) {
  const app = express();
  app.use("/event-types", eventTypeCreation(database));
  const listEventTypes = database.prepare(`
    SELECT id, title, description, duration_minutes AS durationMinutes
    FROM event_types
    ORDER BY id
  `);

  app.get("/health", (_request, response) => {
    response.status(200).json({ status: "ok" });
  });

  app.get("/event-types", (_request, response) => {
    try {
      response.status(200).json(listEventTypes.all());
    } catch (error) {
      console.error("Could not read event types", error);
      response.status(503).json({
        code: "TEMPORARY_UNAVAILABLE",
        message: "Каталог пока недоступен. Попробуйте позже.",
      });
    }
  });

  return app;
}
