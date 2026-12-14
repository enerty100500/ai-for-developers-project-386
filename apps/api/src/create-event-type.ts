import { Router, json, type ErrorRequestHandler, type Request, type Response } from "express";
import type { DatabaseSync } from "node:sqlite";

function invalidInput(
  response: Response,
  message: string,
  fieldErrors?: Record<string, string>,
) {
  response.status(400).json({ code: "INVALID_INPUT", message, fieldErrors });
}

const rejectInvalidJson: ErrorRequestHandler = (error, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }
  invalidInput(response, "Не удалось прочитать данные. Проверьте формат JSON.");
};

export function eventTypeCreation(database: DatabaseSync) {
  const router = Router();

  router.post("/", json(), rejectInvalidJson, (request: Request, response: Response) => {
    const body: unknown = request.body;
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      invalidInput(response, "Передайте данные типа встречи в виде объекта JSON.");
      return;
    }

    const { id, title, description, durationMinutes } = body as Record<string, unknown>;
    const invalidFields = "Проверьте данные типа встречи.";
    if (typeof id !== "string" || id.length === 0) {
      invalidInput(response, invalidFields, { id: "Укажите идентификатор типа встречи." });
      return;
    }
    if (typeof title !== "string" || title.length === 0) {
      invalidInput(response, invalidFields, { title: "Укажите название типа встречи." });
      return;
    }
    if (typeof description !== "string") {
      invalidInput(response, invalidFields, { description: "Описание должно быть текстом." });
      return;
    }
    if (
      typeof durationMinutes !== "number" ||
      !Number.isSafeInteger(durationMinutes) ||
      durationMinutes < 1
    ) {
      invalidInput(response, invalidFields, {
        durationMinutes: "Укажите целое число минут больше нуля.",
      });
      return;
    }

    let changes: number | bigint;
    try {
      ({ changes } = database
        .prepare(`
          INSERT INTO event_types (id, title, description, duration_minutes)
          VALUES (?, ?, ?, ?)
          ON CONFLICT(id) DO NOTHING
        `)
        .run(id, title, description, durationMinutes));
    } catch (error) {
      console.error("Could not write an event type", error);
      response.status(503).json({
        code: "TEMPORARY_UNAVAILABLE",
        message: "Не удалось сохранить тип встречи. Попробуйте позже.",
      });
      return;
    }

    if (changes === 0 || changes === 0n) {
      const message = "Тип встречи с таким идентификатором уже существует.";
      response.status(409).json({
        code: "EVENT_TYPE_ID_TAKEN",
        message,
        fieldErrors: { id: message },
      });
      return;
    }

    response.status(201).json({ id, title, description, durationMinutes });
  });

  return router;
}
