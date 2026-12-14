import { useEffect, useState } from "react";
import {
  listEventTypes,
  listEventTypeSlots,
  type AvailableSlot,
  type EventType,
  type EventTypeAvailability,
} from "./api/generated/index.js";

type Catalog =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; eventTypes: EventType[] };

type Calendar =
  | { eventType: EventType; status: "error" }
  | { eventType: EventType; status: "ready"; availability: EventTypeAvailability };

const DAY = 24 * 60 * 60 * 1000;
const dateLabel = new Intl.DateTimeFormat("ru-RU", {
  weekday: "short",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

function BookingCalendar({ availability }: { availability: EventTypeAvailability }) {
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot>();
  const { dateFrom, dateTo, slots, timeZone } = availability;
  const moscowDate = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeZone });
  const timeLabel = new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone });
  const dates = new Map<string, AvailableSlot[]>();
  const firstDay = Date.parse(`${dateFrom}T00:00:00Z`);
  const lastDay = Date.parse(`${dateTo}T00:00:00Z`);

  for (let day = firstDay; day <= lastDay; day += DAY) {
    dates.set(new Date(day).toISOString().slice(0, 10), []);
  }
  for (const slot of slots) {
    dates.get(moscowDate.format(Date.parse(slot.startsAt)))?.push(slot);
  }

  const slotsOnSelectedDate = dates.get(selectedDate);
  const formatTime = ({ startsAt, endsAt }: AvailableSlot) =>
    `${timeLabel.format(Date.parse(startsAt))}–${timeLabel.format(Date.parse(endsAt))}`;

  return (
    <>
      <p>Часовой пояс владельца: Москва (МСК, {timeZone}).</p>
      {slots.length === 0 ? (
        <p>На ближайшие 14 дней свободного времени нет.</p>
      ) : (
        <label>
          Дата встречи{" "}
          <select
            value={selectedDate}
            onChange={(event) => {
              setSelectedDate(event.target.value);
              setSelectedSlot(undefined);
            }}
          >
            <option value="">Выберите дату</option>
            {[...dates].map(([date, daySlots]) => (
              <option key={date} value={date} disabled={daySlots.length === 0}>
                {dateLabel.format(Date.parse(`${date}T00:00:00Z`))}
                {daySlots.length === 0 ? " — нет свободного времени" : ""}
              </option>
            ))}
          </select>
        </label>
      )}
      {slotsOnSelectedDate && (
        <fieldset className="booking-times">
          <legend>Свободное время</legend>
          {slotsOnSelectedDate.map((slot) => (
            <label key={slot.startsAt}>
              <input
                type="radio"
                name="booking-slot"
                value={slot.startsAt}
                checked={selectedSlot?.startsAt === slot.startsAt}
                onChange={() => setSelectedSlot(slot)}
              />
              {formatTime(slot)}
            </label>
          ))}
        </fieldset>
      )}
      {selectedSlot && <p role="status">Выбрано: {formatTime(selectedSlot)} МСК.</p>}
    </>
  );
}

export function BookingPage() {
  const [catalog, setCatalog] = useState<Catalog>({ status: "loading" });
  const [selectedType, setSelectedType] = useState<EventType>();
  const [calendar, setCalendar] = useState<Calendar>();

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

  useEffect(() => {
    if (!selectedType) {
      return;
    }

    const request = new AbortController();
    void listEventTypeSlots({
      path: { eventTypeId: selectedType.id },
      signal: request.signal,
      throwOnError: true,
    })
      .then(({ data }) => {
        if (!request.signal.aborted) {
          setCalendar({ eventType: selectedType, status: "ready", availability: data });
        }
      })
      .catch(() => {
        if (!request.signal.aborted) {
          setCalendar({ eventType: selectedType, status: "error" });
        }
      });

    return () => request.abort();
  }, [selectedType]);

  const currentCalendar = calendar?.eventType === selectedType ? calendar : undefined;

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
                <button
                  type="button"
                  aria-label={`Выбрать тип встречи: ${eventType.title}`}
                  aria-pressed={selectedType === eventType}
                  onClick={() => {
                    if (selectedType !== eventType) {
                      setSelectedType(eventType);
                      setCalendar(undefined);
                    }
                  }}
                >
                  Выбрать тип встречи
                </button>
              </li>
            ))}
          </ul>
        )
      )}
      {selectedType && (
        <section aria-labelledby="booking-calendar-heading">
          <h2 id="booking-calendar-heading">Выбор времени: {selectedType.title}</h2>
          {!currentCalendar && <p role="status">Загружаем свободное время…</p>}
          {currentCalendar?.status === "error" && (
            <p role="alert">Свободное время пока недоступно. Попробуйте позже.</p>
          )}
          {currentCalendar?.status === "ready" && (
            <BookingCalendar key={selectedType.id} availability={currentCalendar.availability} />
          )}
        </section>
      )}
    </main>
  );
}
