import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { createApp } from "../src/app.js";
import { openDatabase } from "../src/database.js";

test("the event type catalog returns exactly the types saved in SQLite", async (t) => {
  const database = openDatabase(":memory:");
  const server = createApp(database).listen(0, "127.0.0.1");
  t.after(async () => {
    try {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    } finally {
      database.close();
    }
  });
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  const url = `http://127.0.0.1:${port}/event-types`;

  const emptyResponse = await fetch(url);
  assert.equal(emptyResponse.status, 200);
  assert.deepEqual(await emptyResponse.json(), []);

  database
    .prepare("INSERT INTO event_types (id, title, description, duration_minutes) VALUES (?, ?, ?, ?)")
    .run("consultation", "Консультация", "Обсудим ваш вопрос", 45);

  const response = await fetch(url);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), [
    {
      id: "consultation",
      title: "Консультация",
      description: "Обсудим ваш вопрос",
      durationMinutes: 45,
    },
  ]);
});
