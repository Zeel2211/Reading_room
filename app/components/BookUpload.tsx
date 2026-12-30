"use client";

import axios from "axios";
import { ChangeEvent, useState } from "react";

export default function BookUpload({
  onUploaded,
}: {
  onUploaded: (bookId: number) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  async function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;

    setLoading(true);
    setFailed(false);
    setMessage("Reading and indexing, this can take a while...");

    try {
      const { data } = await axios.post("/api/ingest", file, {
        headers: {
          "Content-Type": "application/pdf",
          "x-book-name": encodeURIComponent(file.name),
        },
      });
      setMessage(`${data.message} (${data.totalChunks} chunks)`);
      onUploaded(data.bookId);
    } catch (error) {
      setFailed(true);
      setMessage(
        axios.isAxiosError(error)
          ? error.response?.data?.error || error.message
          : "Something went wrong",
      );
    } finally {
      setLoading(false);
      input.value = ""; // lets you pick the same file again
    }
  }

  return (
    <div className="flex flex-col gap-3 w-full">
      {message && (
        <p className={`text-xs ${failed ? "text-[var(--color-danger)]" : "text-[var(--color-text-muted)]"}`}>
          {message}
        </p>
      )}
      <label
        className={`w-full btn-outline ${loading ? "opacity-50" : "cursor-pointer hover:bg-[var(--color-page)]"}`}
      >
        {loading ? "Processing..." : "Upload PDF"}
        <input
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleChange}
          disabled={loading}
          className="sr-only"
        />
      </label>
    </div>
  );
}