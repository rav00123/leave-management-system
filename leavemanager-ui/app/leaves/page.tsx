"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { api, ApiError } from "@/lib/api";
import { Leave, LeaveInput } from "@/lib/types";
import LeaveForm from "@/components/LeaveForm";
import StatusBadge from "@/components/StatusBadge";

// Inclusive number of days between two yyyy-mm-dd dates
function countDays(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1;
}

export default function LeavesPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Leave | null>(null);
  const [actingId, setActingId] = useState<number | null>(null); // row being approved or rejected

  // An expired or invalid token (401) sends the user back to login
  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        logout();
        router.replace("/login");
        return;
      }
      setError(err instanceof Error ? err.message : "Something went wrong");
    },
    [logout, router]
  );

  const load = useCallback(async () => {
    try {
      const data = await api<Leave[]>("/leaves");
      // Newest first, so the order stays the same after every reload
      setLeaves([...data].sort((a, b) => b.id - a.id));
      setError("");
    } catch (err) {
      handleError(err);
    } finally {
      setFetching(false);
    }
  }, [handleError]);

  // Route guard
  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  // Load the list once the user is known
  useEffect(() => {
    if (user) load();
  }, [user, load]);

  async function createLeave(input: LeaveInput) {
    await api<Leave>("/leaves", { method: "POST", body: JSON.stringify(input) });
    setShowForm(false);
    await load();
  }

  async function updateLeave(input: LeaveInput) {
    if (!editing) return;
    await api<Leave>(`/leaves/${editing.id}`, { method: "PUT", body: JSON.stringify(input) });
    setEditing(null);
    await load();
  }

  async function deleteLeave(id: number) {
    if (!window.confirm("Delete this leave request?")) return;
    try {
      await api<void>(`/leaves/${id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      handleError(err);
    }
  }

  // Approve or reject a pending request (manager and admin only)
  async function decide(leave: Leave, action: "approve" | "reject") {
    setError("");
    setNotice("");
    setActingId(leave.id);
    try {
      const updated = await api<Leave>(`/leaves/${leave.id}/${action}`, { method: "PUT" });

      // Replace only this one row with the server's updated version,
      // so the row stays in the list and shows the new status
      setLeaves((current) => current.map((l) => (l.id === updated.id ? updated : l)));

      setNotice(
        `${updated.employeeName}'s leave was ${action === "approve" ? "approved" : "rejected"}.`
      );
    } catch (err) {
      handleError(err);
      // Reload only on failure, e.g. 409 when someone else already decided it,
      // so the row shows its real status
      await load();
    } finally {
      setActingId(null);
    }
  }

  if (loading || !user) return <p className="p-6 text-gray-500">Loading...</p>;

  // Managers and admins also see other people's leaves, so show who they belong to
  const isReviewer = user.role === "MANAGER" || user.role === "ADMIN";
  const showEmployee = isReviewer;

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Leave Manager</h1>
          <p className="text-sm text-gray-600">
            {user.email} ({user.role})
          </p>
        </div>
        <button
          onClick={() => {
            logout();
            router.push("/login");
          }}
          className="rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100"
        >
          Logout
        </button>
      </header>

      {error && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
      {notice && <p className="rounded bg-green-50 p-2 text-sm text-green-700">{notice}</p>}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium">Leave requests</h2>
          <div className="flex gap-2">
            <button
              onClick={load}
              className="rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100"
            >
              Refresh
            </button>
            {!showForm && !editing && (
              <button
                onClick={() => setShowForm(true)}
                className="rounded bg-blue-600 px-3 py-1 text-sm font-medium text-white hover:bg-blue-700"
              >
                Apply for leave
              </button>
            )}
          </div>
        </div>

        {showForm && (
          <LeaveForm
            submitLabel="Submit request"
            onSubmit={createLeave}
            onCancel={() => setShowForm(false)}
          />
        )}

        {editing && (
          <LeaveForm
            key={editing.id}
            initial={{
              fromDate: editing.fromDate,
              toDate: editing.toDate,
              reason: editing.reason,
            }}
            submitLabel="Save changes"
            onSubmit={updateLeave}
            onCancel={() => setEditing(null)}
          />
        )}

        <div className="overflow-x-auto rounded-lg bg-white shadow">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50 text-gray-600">
              <tr>
                {showEmployee && <th className="p-3">Employee</th>}
                <th className="p-3">From</th>
                <th className="p-3">To</th>
                <th className="p-3">Days</th>
                <th className="p-3">Reason</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {fetching && (
                <tr>
                  <td colSpan={7} className="p-4 text-gray-500">
                    Loading...
                  </td>
                </tr>
              )}

              {!fetching && leaves.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-4 text-gray-500">
                    No leave requests yet.
                  </td>
                </tr>
              )}

              {leaves.map((leave) => {
                const isOwn = leave.employeeEmail === user.email;
                const isPending = leave.status === "PENDING";

                // Your own pending request can be edited or deleted
                const canChange = isOwn && isPending;
                // Someone else's pending request can be approved or rejected by a reviewer
                const canReview = isReviewer && isPending && !isOwn;

                return (
                  <tr key={leave.id} className="border-b last:border-0">
                    {showEmployee && <td className="p-3">{leave.employeeName}</td>}
                    <td className="p-3">{leave.fromDate}</td>
                    <td className="p-3">{leave.toDate}</td>
                    <td className="p-3">{countDays(leave.fromDate, leave.toDate)}</td>
                    <td className="p-3">{leave.reason}</td>
                    <td className="p-3">
                      <StatusBadge status={leave.status} />
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-2">
                        {canChange && (
                          <>
                            <button
                              onClick={() => {
                                setShowForm(false);
                                setEditing(leave);
                              }}
                              className="text-blue-600 hover:underline"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => deleteLeave(leave.id)}
                              className="text-red-600 hover:underline"
                            >
                              Delete
                            </button>
                          </>
                        )}

                        {canReview && (
                          <>
                            <button
                              onClick={() => decide(leave, "approve")}
                              disabled={actingId === leave.id}
                              className="rounded bg-green-600 px-3 py-1 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => decide(leave, "reject")}
                              disabled={actingId === leave.id}
                              className="rounded bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}