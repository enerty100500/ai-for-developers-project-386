import React from "react";
import { createRoot } from "react-dom/client";

function App() {
  if (window.location.pathname === "/booking") {
    return (
      <main>
        <h1>Запись на встречу</h1>
        <p>Онлайн-запись пока недоступна.</p>
      </main>
    );
  }

  return (
    <main>
      <h1>Календарь звонков</h1>
      <p>Календарь помогает записаться на встречу в удобное время.</p>
      <a href="/booking">Записаться</a>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
