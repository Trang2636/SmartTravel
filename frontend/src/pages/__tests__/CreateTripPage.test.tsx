import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { resolveEffectiveTripStatus } from '../../utils/format';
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

    fireEvent.change(screen.getByLabelText('Ngày khởi hành'), { target: { value: '2028-06-15' } });
    fireEvent.change(screen.getByLabelText('Ngày kết thúc'), { target: { value: '2028-06-10' } });
    fireEvent.click(screen.getAllByRole('button', { name: /Tạo lịch trình bằng AI/i })[0]);

    expect(
      screen.getByText('Ngày kết thúc không được trước ngày khởi hành.')
    ).toBeInTheDocument();
    expect(onCreateTrip).not.toHaveBeenCalled();
  });

  it('rejects past startDate, >60-day duration, out-of-range memberCount, and budget < 100k', () => {
    const onCreateTrip = vi.fn();
    render(<CreateTripPage onCreateTrip={onCreateTrip} />);

    // Past start date & > 50 members
    fireEvent.change(screen.getByLabelText('Ngày khởi hành'), { target: { value: '2020-01-01' } });
    fireEvent.change(screen.getByLabelText('Số lượng thành viên'), { target: { value: '51' } });
    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    expect(screen.getByText('Ngày khởi hành phải từ hôm nay trở đi.')).toBeInTheDocument();
    expect(screen.getByText('Số lượng thành viên phải từ 1 đến 50.')).toBeInTheDocument();

    // > 60-day duration
    fireEvent.change(screen.getByLabelText('Ngày khởi hành'), { target: { value: '2028-01-01' } });
    fireEvent.change(screen.getByLabelText('Ngày kết thúc'), { target: { value: '2028-04-01' } });
    fireEvent.change(screen.getByLabelText('Số lượng thành viên'), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));
    expect(screen.getByText('Thời lượng chuyến đi tối đa là 60 ngày.')).toBeInTheDocument();

    // Fix dates, move to Step 2 and validate budget < 100k
    fireEvent.change(screen.getByLabelText('Ngày kết thúc'), { target: { value: '2028-01-05' } });
    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    fireEvent.change(screen.getByLabelText('Tổng ngân sách'), { target: { value: '50000' } });
    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));
    expect(
      screen.getByText('Tổng ngân sách phải từ 100.000 ₫ đến 100 tỷ VND.')
    ).toBeInTheDocument();
    expect(onCreateTrip).not.toHaveBeenCalled();
  });

  it('requires at least one travel preference in Step 3', () => {
    const onCreateTrip = vi.fn();
    render(<CreateTripPage onCreateTrip={onCreateTrip} />);

    // Step 1 -> Step 2 -> Step 3
    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));
    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    // Uncheck the 3 default preferences
    fireEvent.click(screen.getByRole('button', { name: /Du lịch khám phá/i }));
    fireEvent.click(screen.getByRole('button', { name: /Ẩm thực/i }));
    fireEvent.click(screen.getByRole('button', { name: /Thiên nhiên/i }));

    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));
    expect(
      screen.getByText('Vui lòng chọn ít nhất một sở thích du lịch.')
    ).toBeInTheDocument();
    expect(onCreateTrip).not.toHaveBeenCalled();
  });

  it('auto-completes trip status once past endDate while keeping archived trips', () => {
    expect(resolveEffectiveTripStatus('Sắp diễn ra', '2026-12-20', '2026-12-30')).toBe('Đã hoàn thành');
    expect(resolveEffectiveTripStatus('Đang lập kế hoạch', '2026-12-30', '2026-12-30')).toBe('Đang lập kế hoạch');
    expect(resolveEffectiveTripStatus('Đã lưu trữ', '2026-12-20', '2026-12-30')).toBe('Đã lưu trữ');
  });
});
