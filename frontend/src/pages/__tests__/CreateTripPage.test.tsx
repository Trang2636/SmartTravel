import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { resolveEffectiveTripStatus } from '../../utils/format';
import { CreateTripPage } from '../CreateTripPage';

describe('CreateTripPage — Inline Validation & Placeholder Defaults', () => {
  it('starts with empty inputs and placeholder examples, and blocks empty Step 1 submit', () => {
    const onCreateTrip = vi.fn();
    render(<CreateTripPage onCreateTrip={onCreateTrip} />);

    const titleInput = screen.getByLabelText('Tên chuyến đi') as HTMLInputElement;
    const destInput = screen.getByLabelText('Điểm đến') as HTMLInputElement;
    const memberInput = screen.getByLabelText('Số lượng thành viên') as HTMLInputElement;

    expect(titleInput.value).toBe('');
    expect(titleInput.placeholder).toContain('VD:');
    expect(destInput.value).toBe('');
    expect(destInput.placeholder).toContain('VD:');
    expect(memberInput.value).toBe('');
    expect(memberInput.placeholder).toContain('VD:');

    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    expect(screen.getByText('Tên chuyến đi không được để trống.')).toBeInTheDocument();
    expect(screen.getByText('Điểm đến không được để trống.')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng chọn ngày khởi hành.')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng chọn ngày kết thúc.')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng nhập số lượng thành viên.')).toBeInTheDocument();
    expect(onCreateTrip).not.toHaveBeenCalled();
  });

  it('shows inline error when endDate is before startDate', () => {
    const onCreateTrip = vi.fn();
    render(<CreateTripPage onCreateTrip={onCreateTrip} />);

    fireEvent.change(screen.getByLabelText('Tên chuyến đi'), { target: { value: 'Đà Lạt 3N2Đ' } });
    fireEvent.change(screen.getByLabelText('Điểm đến'), { target: { value: 'Đà Lạt' } });
    fireEvent.change(screen.getByLabelText('Ngày khởi hành'), { target: { value: '2028-06-15' } });
    fireEvent.change(screen.getByLabelText('Ngày kết thúc'), { target: { value: '2028-06-10' } });
    fireEvent.change(screen.getByLabelText('Số lượng thành viên'), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    expect(
      screen.getByText('Ngày kết thúc không được trước ngày khởi hành.')
    ).toBeInTheDocument();
    expect(onCreateTrip).not.toHaveBeenCalled();
  });

  it('rejects past startDate, >60-day duration, out-of-range memberCount, and empty/low budget', () => {
    const onCreateTrip = vi.fn();
    render(<CreateTripPage onCreateTrip={onCreateTrip} />);

    fireEvent.change(screen.getByLabelText('Tên chuyến đi'), { target: { value: 'Phú Quốc' } });
    fireEvent.change(screen.getByLabelText('Điểm đến'), { target: { value: 'Phú Quốc' } });
    fireEvent.change(screen.getByLabelText('Ngày khởi hành'), { target: { value: '2020-01-01' } });
    fireEvent.change(screen.getByLabelText('Ngày kết thúc'), { target: { value: '2028-01-05' } });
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

    // Fix dates, move to Step 2 and validate empty & < 100k budget
    fireEvent.change(screen.getByLabelText('Ngày kết thúc'), { target: { value: '2028-01-05' } });
    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));
    expect(screen.getByText('Vui lòng nhập tổng ngân sách.')).toBeInTheDocument();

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

    // Step 1 valid
    fireEvent.change(screen.getByLabelText('Tên chuyến đi'), { target: { value: 'Huế 3N2Đ' } });
    fireEvent.change(screen.getByLabelText('Điểm đến'), { target: { value: 'Huế' } });
    fireEvent.change(screen.getByLabelText('Ngày khởi hành'), { target: { value: '2028-05-01' } });
    fireEvent.change(screen.getByLabelText('Ngày kết thúc'), { target: { value: '2028-05-03' } });
    fireEvent.change(screen.getByLabelText('Số lượng thành viên'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    // Step 2 valid
    fireEvent.change(screen.getByLabelText('Tổng ngân sách'), { target: { value: '8000000' } });
    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    // Step 3 with 0 preferences selected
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
