import { useEffect, useState, type FormEvent } from "react";
import { createEventType, listBookings, listEventTypes, type Booking } from "./api/generated/index.js";
import { SiteHeader } from "./SiteHeader.js";

type Submission =
  | { status: "idle" | "saving" }
  | { status: "saved"; title: string }
  | { status: "error"; message: string };

type UpcomingBookings =
  | { status: "loading" | "error" }
  | { status: "ready"; bookings: (Booking & { eventTypeTitle: string })[] };

const timeZone = "Europe/Moscow";
const moscowDate = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone,
});
const moscowTime = new Intl.DateTimeFormat("ru-RU", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone,
});

export function OwnerPage() {
  const [submission, setSubmission] = useState<Submission>({ status: "idle" });
  const [upcoming, setUpcoming] = useState<UpcomingBookings>({ status: "loading" });

  useEffect(() => {
    const request = new AbortController();
    const options = { signal: request.signal, throwOnError: true } as const;

    async function loadBookings() {
      try {
        const { data: bookings } = await listBookings(options);
        const eventTypes = bookings.length > 0 ? (await listEventTypes(options)).data : [];
        const titles = new Map(eventTypes.map(({ id, title }) => [id, title]));
        if (!request.signal.aborted) {
          setUpcoming({
            status: "ready",
            bookings: bookings.map((booking) => ({
              ...booking,
              eventTypeTitle: titles.get(booking.eventTypeId) ?? booking.eventTypeId,
            })),
          });
        }
      } catch {
        if (!request.signal.aborted) {
          setUpcoming({ status: "error" });
        }
      }
    }

    void loadBookings();
    return () => request.abort();
  }, []);

  async function submitEventType(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setSubmission({ status: "saving" });

    const { data, error } = await createEventType({
      body: {
        id: String(fields.get("id") ?? ""),
        title: String(fields.get("title") ?? ""),
        description: String(fields.get("description") ?? ""),
        durationMinutes: Number(fields.get("durationMinutes")),
      },
    });

    if (data) {
      form.reset();
      setSubmission({ status: "saved", title: data.title });
      return;
    }

    const fieldMessages = Object.values(error?.fieldErrors ?? {}).join(" ");
    setSubmission({
      status: "error",
      message: error?.code
        ? fieldMessages || error.message
        : "Не удалось сохранить тип встречи. Попробуйте позже.",
    });
  }

  return (
    <div className="site-page">
      <SiteHeader showHomeLink />
      <main className="owner-page">
        <p className="eyebrow">Управление календарём</p>
        <h1>Календарь владельца</h1>
        <p className="page-lead">Предстоящие встречи и доступные гостям форматы.</p>
        <section aria-labelledby="upcoming-bookings-heading">
          <h2 id="upcoming-bookings-heading">Предстоящие записи</h2>
          {upcoming.status === "loading" && <p role="status">Загружаем записи…</p>}
          {upcoming.status === "error" && (
            <p role="alert">Предстоящие записи пока недоступны. Попробуйте позже.</p>
          )}
          {upcoming.status === "ready" && (
            upcoming.bookings.length === 0 ? (
              <p className="empty-state">Пока нет предстоящих записей.</p>
            ) : (
              <ul className="owner-booking-list">
                {upcoming.bookings.map((booking) => {
                  const start = new Date(booking.startsAt);
                  const end = new Date(booking.endsAt);
                  return (
                    <li key={booking.id}>
                      <h3>{booking.eventTypeTitle}</h3>
                      <p>{moscowDate.format(start)}, {moscowTime.format(start)}–{moscowTime.format(end)} МСК</p>
                      <p>{booking.guestName} · {booking.guestEmail}</p>
                      {booking.comment && <p>{booking.comment}</p>}
                    </li>
                  );
                })}
              </ul>
            )
          )}
        </section>
        <section>
          <h2 id="create-event-type-heading">Создать тип встречи</h2>
          <form
            aria-labelledby="create-event-type-heading"
            onSubmit={(event) => void submitEventType(event)}
          >
            <fieldset className="event-type-fields" disabled={submission.status === "saving"}>
              <label>
                Идентификатор
                <input name="id" required />
              </label>
              <label>
                Название
                <input name="title" required />
              </label>
              <label>
                Описание
                <textarea name="description" rows={3} />
              </label>
              <label>
                Длительность (минуты)
                <input
                  name="durationMinutes"
                  type="number"
                  min={1}
                  max={Number.MAX_SAFE_INTEGER}
                  step={1}
                  required
                />
              </label>
              <button type="submit" className="booking-link">
                {submission.status === "saving" ? "Сохраняем…" : "Создать тип встречи"}
              </button>
            </fieldset>
            {submission.status === "error" && <p role="alert">{submission.message}</p>}
            {submission.status === "saved" && <p role="status">Тип встречи «{submission.title}» создан.</p>}
          </form>
          <p><a href="/booking">Посмотреть каталог встреч</a></p>
        </section>
      </main>
    </div>
  );
}
