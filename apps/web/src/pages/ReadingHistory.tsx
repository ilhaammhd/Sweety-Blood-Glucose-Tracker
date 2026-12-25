import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Check, ChevronDown, Pencil, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api';

const PAGE_SIZE = 20;
const SLOTS = ['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner'];

type Reading = {
  id: string;
  readingDate: string;
  slot: string;
  value: number;
};

type ReadingPage = {
  items: Reading[];
  total: number;
  page: number;
  totalPages: number;
  hasNext: boolean;
};

function readableDate(value: string) {
  return new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function ReadingHistory() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [slot, setSlot] = useState('');
  const [sort, setSort] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Reading[]>([]);
  const [total, setTotal] = useState(0);
  const [hasNext, setHasNext] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [reloadVersion, setReloadVersion] = useState(0);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const requestInFlight = useRef(false);

  const filters = new URLSearchParams();
  if (from) filters.set('from', from);
  if (to) filters.set('to', to);
  if (slot) filters.set('slot', slot);
  filters.set('sort', sort);
  const filterKey = filters.toString();

  useEffect(() => {
    const controller = new AbortController();
    requestInFlight.current = true;
    setLoading(true);
    setError('');

    api<ReadingPage>(`/readings?page=${page}&limit=${PAGE_SIZE}&${filterKey}`, {
      signal: controller.signal,
    })
      .then((result) => {
        if (controller.signal.aborted) return;
        setItems((current) => {
          if (page === 1) return result.items;
          const seen = new Set(current.map((reading) => reading.id));
          return [...current, ...result.items.filter((reading) => !seen.has(reading.id))];
        });
        setTotal(result.total);
        setHasNext(result.hasNext);
      })
      .catch((requestError: Error) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          requestInFlight.current = false;
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [page, filterKey, reloadVersion]);

  const loadNextPage = useCallback(() => {
    if (requestInFlight.current || loading || !hasNext || error) return;
    requestInFlight.current = true;
    setPage((current) => current + 1);
  }, [error, hasNext, loading]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) loadNextPage();
      },
      { rootMargin: '360px 0px', threshold: 0 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadNextPage]);

  function updateFilter(update: () => void) {
    update();
    setItems([]);
    setTotal(0);
    setHasNext(true);
    setPage(1);
  }

  async function deleteReading(reading: Reading) {
    const confirmed = window.confirm(
      `Delete the ${reading.slot} reading of ${reading.value} mg/dL?`,
    );
    if (!confirmed) return;

    setDeletingId(reading.id);
    setError('');
    try {
      await api(`/readings/${reading.id}`, { method: 'DELETE' });
      setItems([]);
      setTotal((current) => Math.max(0, current - 1));
      setHasNext(true);
      setPage(1);
      setReloadVersion((current) => current + 1);
    } catch (deleteError) {
      setError((deleteError as Error).message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      <div className="page-heading row-heading">
        <div>
          <p className="eyebrow">YOUR RECORD</p>
          <h1>Reading history</h1>
          <p className="muted">Scroll to browse your entries. Newer readings appear first.</p>
        </div>
        <Link className="primary link-button" to="/readings/new">
          <Plus size={17} /> Add reading
        </Link>
      </div>

      <div className="filter-bar">
        <label>
          From
          <input
            type="date"
            value={from}
            onChange={(event) => updateFilter(() => setFrom(event.target.value))}
          />
        </label>
        <label>
          To
          <input
            type="date"
            value={to}
            onChange={(event) => updateFilter(() => setTo(event.target.value))}
          />
        </label>
        <label>
          Time slot
          <select
            value={slot}
            onChange={(event) => updateFilter(() => setSlot(event.target.value))}
          >
            <option value="">All slots</option>
            {SLOTS.map((readingSlot) => (
              <option key={readingSlot}>{readingSlot}</option>
            ))}
          </select>
        </label>
        <label>
          Order
          <select
            value={sort}
            onChange={(event) => updateFilter(() => setSort(event.target.value as 'asc' | 'desc'))}
          >
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
        </label>
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="history-summary" aria-live="polite">
        {total > 0 ? `${items.length} of ${total} readings loaded` : ''}
      </div>

      {!items.length && loading ? (
        <div className="loading-state" role="status">
          Loading your readings…
        </div>
      ) : !items.length && !error ? (
        <div className="empty-panel">
          <div className="empty-icon">
            <BookOpen />
          </div>
          <h3>No readings found</h3>
          <p>Try changing the filters or add your first entry.</p>
          <Link className="primary link-button" to="/readings/new">
            <Plus size={16} /> Add reading
          </Link>
        </div>
      ) : (
        <div className="reading-feed" aria-label="Reading history">
          {items.map((reading) => (
            <article className="reading-card" key={reading.id}>
              <div className="reading-card-mark">
                <span className="slot-dot" />
              </div>
              <div className="reading-card-main">
                <div className="reading-card-heading">
                  <div>
                    <time className="reading-date" dateTime={reading.readingDate.slice(0, 10)}>
                      {readableDate(reading.readingDate)}
                    </time>
                    <p className="reading-slot">{reading.slot}</p>
                  </div>
                  <div className="reading-value">
                    <strong>{reading.value}</strong>
                    <span>mg/dL</span>
                  </div>
                </div>
                <div className="reading-card-actions">
                  <Link className="secondary reading-action" to={`/readings/${reading.id}/edit`}>
                    <Pencil size={14} /> Edit
                  </Link>
                  <button
                    className="secondary reading-action delete-action"
                    disabled={deletingId === reading.id}
                    onClick={() => deleteReading(reading)}
                  >
                    <Trash2 size={14} /> {deletingId === reading.id ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="scroll-sentinel" ref={sentinelRef} aria-live="polite">
        {error && (
          <button
            className="load-more"
            onClick={() => {
              setError('');
              setReloadVersion((current) => current + 1);
            }}
          >
            Try loading again
          </button>
        )}
        {loading && items.length > 0 && <span role="status">Loading more readings…</span>}
        {!loading && hasNext && items.length > 0 && (
          <button className="load-more" onClick={loadNextPage}>
            <ChevronDown size={15} /> Load more
          </button>
        )}
        {!hasNext && items.length > 0 && (
          <span className="feed-end">
            <Check size={15} /> You’re all caught up
          </span>
        )}
      </div>
    </>
  );
}
