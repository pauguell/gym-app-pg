import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Botón de Felicidades" },
      { name: "description", content: "Pulsa el botón verde y recibe una sorpresa." },
      { property: "og:title", content: "Botón de Felicidades" },
      { property: "og:description", content: "Pulsa el botón verde y recibe una sorpresa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4">
      <button
        onClick={() => setMessage("Felicidades!")}
        className="rounded-full bg-green-600 px-8 py-4 text-lg font-semibold text-white shadow-lg transition-transform hover:scale-105 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 active:scale-95"
      >
        Púlsame
      </button>
      {message && (
        <p className="animate-bounce text-3xl font-bold text-foreground">
          {message}
        </p>
      )}
    </div>
  );
}
