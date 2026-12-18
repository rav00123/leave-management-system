"use client";

import { useState, FormEvent } from "react";
import { LeaveInput } from "@/lib/types";

type Props = {
  initial?: LeaveInput;
  submitLabel: string;
  onSubmit: (values: LeaveInput) => Promise<void>;
  onCancel: () => void;
};

export default function LeaveForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const [fromDate, setFromDate] = useState(initial?.fromDate ?? "");
  const [toDate, setToDate] = useState(initial?.toDate ?? "");
  const [reason, setReason] = useState(initial?.reason ?? "");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    // Dates are yyyy-mm-dd strings, so plain comparison works
    if (toDate < fromDate) {
      setError("End date cannot be before start date");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({ fromDate, toDate, reason });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg bg-white p-4 shadow">
      {error && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium">From</label>
          <input
            type="date"
            required
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full rounded border border-gray-300 p-2"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">To</label>
          <input
            type="date"
            required
            min={fromDate}
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full rounded border border-gray-300 p-2"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Reason</label>
        <textarea
          required
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="w-full rounded border border-gray-300 p-2"
        />
      </div>

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {submitting ? "Saving..." : submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded border border-gray-300 px-4 py-2 text-sm hover:bg-gray-100"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}