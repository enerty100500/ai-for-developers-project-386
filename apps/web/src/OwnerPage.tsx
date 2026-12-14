import { useState, type FormEvent } from "react";
import { createEventType } from "./api/generated/index.js";

type Submission =
  | { status: "idle" | "saving" }
  | { status: "saved"; title: string }
  | { status: "error"; message: string };

export function OwnerPage() {
  const [submission, setSubmission] = useState<Submission>({ status: "idle" });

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
    <main className="owner-page">
      <h1>Календарь владельца</h1>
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
  );
}
