import { useEffect, useState } from 'react';
import { MessageSquare, Star } from 'lucide-react';
import { adminService } from '../../services/adminService';
import type { SessionFeedbackItem, SessionFeedbackType } from '../../types';

export function AdminFeedbackSection() {
  const [items, setItems] = useState<SessionFeedbackItem[]>([]);
  const [filter, setFilter] = useState<SessionFeedbackType | ''>('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    adminService
      .getFeedbacks(filter || undefined, page, 20)
      .then((res) => {
        setItems(res.content);
        setTotalPages(res.totalPages);
      })
      .catch(() => setError('Unable to load session feedbacks.'))
      .finally(() => setLoading(false));
  }, [filter, page]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-slate-600" />
          <h2 className="font-display font-bold text-base text-[#111315]">Session Feedbacks</h2>
        </div>
        <div className="flex rounded-full bg-[#EAECE6] p-1">
          {[
            { value: '', label: 'All' },
            { value: 'YOGA', label: 'Yoga' },
            { value: 'MASTERY', label: 'Mastery' }
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => {
                setFilter(opt.value as SessionFeedbackType | '');
                setPage(0);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === opt.value ? 'bg-[#111315] text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-[24px] bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="wellness-card p-8 text-center text-sm text-slate-500">
          No session feedbacks submitted yet.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((fb) => (
            <div key={fb.id} className="wellness-card p-4 sm:p-5 space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#111315]">{fb.userFullName}</span>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        fb.sessionType === 'YOGA'
                          ? 'bg-lime-200 text-lime-950'
                          : 'bg-sky-100 text-sky-900'
                      }`}
                    >
                      {fb.sessionType}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">{fb.userEmail}</p>
                </div>

                <div className="flex flex-col items-end gap-1">
                  <div className="flex items-center gap-0.5" aria-label={`Rated ${fb.rating} out of 5`}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= fb.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {new Date(fb.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>

              <p className="text-xs font-semibold text-slate-700">{fb.sessionTitle}</p>

              {fb.feedbackText ? (
                <p className="text-xs text-slate-700 bg-[#F2F4EE] rounded-2xl p-3 leading-relaxed">
                  {fb.feedbackText}
                </p>
              ) : (
                <p className="text-xs italic text-slate-400">No written comment provided.</p>
              )}
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="rounded-full bg-white border border-slate-200 px-4 py-2 text-xs font-semibold disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-xs font-semibold text-slate-600">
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
