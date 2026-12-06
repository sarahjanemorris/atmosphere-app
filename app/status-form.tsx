"use client";

import { useState } from "react";

const OPTIONS = ["👍", "😊", "🎉", "🤔", "😴", "🔥", "☕", "💻"];

export function StatusForm() {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function post(status: string) {
    setPending(true);
    setMessage(null);
    const res = await fetch("/api/status", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const body = await res.json();
    setPending(false);
    setMessage(res.ok ? `Posted ${status}` : `Error: ${body.error ?? res.status}`);
  }

  return (
    <div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {OPTIONS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            disabled={pending}
            onClick={() => post(emoji)}
            style={{ fontSize: 28, padding: "4px 10px" }}
          >
            {emoji}
          </button>
        ))}
      </div>
      {message && <p>{message}</p>}
    </div>
  );
}
