import express from "express";
import {
  getAvailableSlots,
  getBookingSchedule,
  prepareBookingOverlapLookup,
  prepareEventTypeDurationLookup,
} from "./availability.js";
import { bookingCreation } from "./create-booking.js";
import { eventTypeCreation } from "./create-event-type.js";
import { openDatabase } from "./database.js";

export function createApp(database = openDatabase(":memory:"), now = Date.now) {
  const app = express();
  app.use("/event-types", eventTypeCreation(database));
  const listEventTypes = database.prepare(`
    SELECT id, title, description, duration_minutes AS durationMinutes
    FROM event_types
    ORDER BY id
  `);
  const findEventTypeDuration = prepareEventTypeDurationLookup(database);
  const findBookingOverlaps = prepareBookingOverlapLookup(database);
  app.use("/bookings", bookingCreation(database, now, findEventTypeDuration, findBookingOverlaps));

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

  app.get("/event-types/:eventTypeId/slots", (request, response) => {
    try {
      const eventType = findEventTypeDuration(request.params.eventTypeId);
      if (!eventType) {
        response.status(404).json({
          code: "EVENT_TYPE_NOT_FOUND",
          message: "Тип встречи не найден.",
        });
        return;
      }

      const schedule = getBookingSchedule(now());
      const slots = getAvailableSlots(schedule, eventType.durationMinutes, findBookingOverlaps);
      response.status(200).json({
        dateFrom: schedule.dateFrom,
        dateTo: schedule.dateTo,
        timeZone: schedule.timeZone,
        slots: slots.map(({ startsAt, endsAt }) => ({
          startsAt: new Date(startsAt).toISOString(),
          endsAt: new Date(endsAt).toISOString(),
        })),
      });
    } catch (error) {
      console.error("Could not read available slots", error);
      response.status(503).json({
        code: "TEMPORARY_UNAVAILABLE",
        message: "Свободное время пока недоступно. Попробуйте позже.",
      });
    }
  });

  return app;
}
