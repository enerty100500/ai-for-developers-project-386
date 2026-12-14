import { useEffect, useState } from "react";
import { listEventTypes, type EventType } from "./api/generated/index.js";

type Catalog =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; eventTypes: EventType[] };

export function BookingPage() {
  const [catalog, setCatalog] = useState<Catalog>({ status: "loading" });

  useEffect(() => {
    const request = new AbortController();
    void listEventTypes({ signal: request.signal, throwOnError: true })
      .then(({ data }) => {
        if (!request.signal.aborted) {
          setCatalog({ status: "ready", eventTypes: data });
        }
      })
      .catch(() => {
        if (!request.signal.aborted) {
          setCatalog({ status: "error" });
        }
      });

    return () => request.abort();
  }, []);

  return (
    <main className="booking-page">
      <h1>Запись на встречу</h1>
      {catalog.status === "loading" && <p role="status">Загружаем типы встреч…</p>}
      {catalog.status === "error" && (
        <p role="alert">Каталог пока недоступен. Попробуйте позже.</p>
      )}
      {catalog.status === "ready" && (
        catalog.eventTypes.length === 0 ? (
          <p>Пока нет доступных типов встреч.</p>
        ) : (
          <ul>
            {catalog.eventTypes.map((eventType) => (
              <li key={eventType.id}>
                <h2>{eventType.title}</h2>
                <p>{eventType.description}</p>
                <p>Длительность: {eventType.durationMinutes} мин.</p>
              </li>
            ))}
          </ul>
        )
      )}
    </main>
  );
}
