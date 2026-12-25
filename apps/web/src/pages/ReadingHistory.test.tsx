import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import ReadingHistory from './ReadingHistory';

vi.mock('../api', () => ({ api: vi.fn() }));
import { api } from '../api';

let onIntersect: IntersectionObserverCallback;

class TestIntersectionObserver {
  constructor(callback: IntersectionObserverCallback) {
    onIntersect = callback;
  }
  observe() {}
  disconnect() {}
  unobserve() {}
}

describe('reading history infinite scroll', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('IntersectionObserver', TestIntersectionObserver);
    (api as any).mockImplementation((path: string) => {
      const isFirstPage = path.includes('page=1');
      const item = isFirstPage
        ? { id: 'reading-1', readingDate: '2026-12-25', slot: 'Morning (fasting)', value: 96 }
        : { id: 'reading-2', readingDate: '2026-12-24', slot: 'After dinner', value: 112 };
      return Promise.resolve({
        items: [item],
        total: 2,
        page: isFirstPage ? 1 : 2,
        totalPages: 2,
        hasNext: isFirstPage,
      });
    });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('loads another server page when the feed sentinel enters view', async () => {
    render(
      <MemoryRouter>
        <ReadingHistory />
      </MemoryRouter>,
    );

    const firstPage = await screen.findAllByRole('article');
    expect(firstPage).toHaveLength(1);
    expect(within(firstPage[0]).getByText('Morning (fasting)')).toBeInTheDocument();
    expect(api).toHaveBeenCalledWith('/readings?page=1&limit=20&sort=desc', expect.any(Object));
    await screen.findByRole('button', { name: /load more/i });

    onIntersect(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );

    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(2));
    expect(within(screen.getAllByRole('article')[1]).getByText('After dinner')).toBeInTheDocument();
    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/readings?page=2&limit=20&sort=desc', expect.any(Object)),
    );
  });

  it('still offers a manual load more button when more entries remain', async () => {
    render(
      <MemoryRouter>
        <ReadingHistory />
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(1));
    fireEvent.click(screen.getByRole('button', { name: /load more/i }));
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(2));
  });
});
