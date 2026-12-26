import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ReadingForm } from './App';
vi.mock('./api', () => ({ api: vi.fn() }));
import { api } from './api';
function mount() {
  return render(
    <MemoryRouter initialEntries={['/readings/new']}>
      <Routes>
        <Route path="/readings/new" element={<ReadingForm />} />
        <Route path="/readings" element={<div>history page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}
describe('reading form', () => {
  beforeEach(() => vi.clearAllMocks());
  it('loads and updates the reading ID from the edit route', async () => {
    vi.mocked(api).mockResolvedValue({
      id: 'reading-123',
      readingDate: '2026-01-01',
      slot: 'After lunch',
      value: 110,
    });
    render(
      <MemoryRouter initialEntries={['/readings/reading-123/edit']}>
        <Routes>
          <Route path="/readings/:id/edit" element={<ReadingForm />} />
          <Route path="/readings" element={<div>history page</div>} />
        </Routes>
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByPlaceholderText('e.g. 98')).toHaveValue(110));
    expect(api).toHaveBeenCalledWith(
      '/readings/reading-123',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    fireEvent.change(screen.getByPlaceholderText('e.g. 98'), { target: { value: '115' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('history page')).toBeInTheDocument();
    expect(api).toHaveBeenCalledWith(
      '/readings/reading-123',
      expect.objectContaining({ method: 'PATCH', body: expect.stringContaining('115') }),
    );
  });
  it('shows required and range validation without sending invalid input', async () => {
    mount();
    const form = screen.getByRole('button', { name: 'Save reading' }).closest('form')!;
    fireEvent.submit(form);
    expect(await screen.findByRole('alert')).toHaveTextContent('Please enter a glucose value.');
    fireEvent.change(screen.getByPlaceholderText('e.g. 98'), { target: { value: '39' } });
    fireEvent.submit(form);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Value must be between 40 and 600 mg/dL.',
    );
    expect(api).not.toHaveBeenCalled();
  });
  it('posts valid data and navigates to history', async () => {
    (api as any).mockResolvedValue({ id: 'abc' });
    mount();
    fireEvent.change(screen.getByPlaceholderText('e.g. 98'), { target: { value: '100' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save reading' }));
    expect(await screen.findByText('history page')).toBeInTheDocument();
    expect(api).toHaveBeenCalledWith('/readings', expect.objectContaining({ method: 'POST' }));
  });
  it('shows a duplicate error from the API', async () => {
    (api as any).mockRejectedValue(
      new Error('You already have an After lunch reading for this date.'),
    );
    mount();
    fireEvent.change(screen.getByLabelText(/Time of day/), { target: { value: 'After lunch' } });
    fireEvent.change(screen.getByPlaceholderText('e.g. 98'), { target: { value: '101' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save reading' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You already have an After lunch reading',
    );
  });
  it('rejects decimal values', async () => {
    mount();
    fireEvent.change(screen.getByPlaceholderText('e.g. 98'), { target: { value: '80.5' } });
    fireEvent.submit(screen.getByRole('button', { name: 'Save reading' }).closest('form')!);
    expect(await screen.findByRole('alert')).toHaveTextContent('Value must be a whole number.');
    expect(api).not.toHaveBeenCalled();
  });
});
