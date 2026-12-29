import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CreateTripPage } from '../CreateTripPage';

describe('CreateTripPage — Inline Validation', () => {
  it('shows inline error when title or destination is whitespace-only and blocks submit', () => {
    const onCreateTrip = vi.fn();
    render(<CreateTripPage onCreateTrip={onCreateTrip} />);

    fireEvent.change(screen.getByLabelText('Tên chuyến đi'), { target: { value: '   ' } });
    fireEvent.change(screen.getByLabelText('Điểm đến'), { target: { value: '' } });
    fireEvent.click(screen.getAllByRole('button', { name: /Tạo lịch trình bằng AI/i })[0]);

    expect(screen.getByText('Tên chuyến đi không được để trống.')).toBeInTheDocument();
    expect(screen.getByText('Điểm đến không được để trống.')).toBeInTheDocument();
    expect(onCreateTrip).not.toHaveBeenCalled();
  });

  it('shows inline error when endDate is before startDate', () => {
    const onCreateTrip = vi.fn();
    render(<CreateTripPage onCreateTrip={onCreateTrip} />);

    fireEvent.change(screen.getByLabelText('Ngày khởi hành'), { target: { value: '2026-06-15' } });
    fireEvent.change(screen.getByLabelText('Ngày kết thúc'), { target: { value: '2026-06-10' } });
    fireEvent.click(screen.getAllByRole('button', { name: /Tạo lịch trình bằng AI/i })[0]);

    expect(
      screen.getByText('Ngày kết thúc không được trước ngày khởi hành.')
    ).toBeInTheDocument();
    expect(onCreateTrip).not.toHaveBeenCalled();
  });
});
