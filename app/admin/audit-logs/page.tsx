"use client";

import React, { useEffect, useState } from "react";

interface AuditItem {
  _id: string;
  actorEmail?: string;
  action: string;
  entity?: string;
  ip?: string;
  createdAt: string;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditItem[]>([]);

  useEffect(() => {
    fetch("/api/admin/audit-logs", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setLogs(d.logs || []));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold">Security Audit Log</h1>
      <div className="rounded-2xl bg-white border border-[#245C3A]/10 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F8F8F0] text-xs uppercase text-[#17281E]/60">
            <tr>
              <th className="px-4 py-3">Time</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#245C3A]/10">
            {logs.map((l) => (
              <tr key={l._id}>
                <td className="px-4 py-3 text-xs text-[#17281E]/60">
                  {new Date(l.createdAt).toLocaleString("en-IN")}
                </td>
                <td className="px-4 py-3 font-mono text-xs font-bold text-[#245C3A]">{l.action}</td>
                <td className="px-4 py-3 text-xs">{l.actorEmail || "—"}</td>
                <td className="px-4 py-3 text-xs">{l.entity || "—"}</td>
                <td className="px-4 py-3 text-xs font-mono">{l.ip || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
