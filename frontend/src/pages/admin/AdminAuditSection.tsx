import { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { adminService } from '../../services/adminService';
import type { AuditLogItem } from '../../types';

export function AdminAuditSection() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    adminService
      .getAuditLogs(page, 20)
      .then((res) => {
        setLogs(res.content);
        setTotalPages(res.totalPages);
      })
      .catch(() => setError('Unable to load audit logs.'))
      .finally(() => setLoading(false));
  }, [page]);

  if (loading) {
    return (
      <div className="space-y-2.5">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 rounded-[24px] bg-slate-200/70 animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="wellness-card p-6 text-center text-sm text-rose-600">{error}</div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="wellness-card p-8 text-center text-sm text-slate-500">
        No audit events recorded yet.
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {logs.map((log) => (
        <div key={log.id} className="wellness-card p-4 flex items-start gap-3">
          <div className="h-9 w-9 rounded-full bg-[#F2F4EE] flex items-center justify-center shrink-0 text-slate-600">
            <History className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-xs text-[#111315]">{log.action}</span>
              <span className="text-[11px] text-slate-400">
                {new Date(log.createdAt).toLocaleString('en-IN')}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">{log.details || log.targetType}</p>
          </div>
        </div>
      ))}

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            disabled={page <= 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="rounded-full bg-white border border-slate-200 px-4 py-2 text-xs font-semibold disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-xs text-slate-500">
            Page {page + 1} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page + 1 >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-full bg-white border border-slate-200 px-4 py-2 text-xs font-semibold disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
