package ra.travel.service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ra.travel.dto.ExpenseDtos.CreateExpenseRequest;
import ra.travel.dto.ExpenseDtos.ExpenseResponse;
import ra.travel.entity.ExpenseEntity;
import ra.travel.exception.ResourceNotFoundException;
import ra.travel.repository.ExpenseRepository;
import ra.travel.repository.TripRepository;

@Service
public class ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final TripRepository tripRepository;

    public ExpenseService(ExpenseRepository expenseRepository, TripRepository tripRepository) {
        this.expenseRepository = expenseRepository;
        this.tripRepository = tripRepository;
    }

    @Transactional(readOnly = true)
    public List<ExpenseResponse> listExpenses(Long tripId) {
        if (!tripRepository.existsById(tripId)) {
            throw new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + tripId);
        }
        return expenseRepository.findByTripIdOrderByExpenseDateDescCreatedAtDesc(tripId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ExpenseResponse createExpense(Long tripId, CreateExpenseRequest request) {
        if (!tripRepository.existsById(tripId)) {
            throw new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + tripId);
        }

        if (request.customShares() != null && !request.customShares().isEmpty()) {
            long sum = request.customShares().values().stream()
                    .mapToLong(v -> v != null ? v : 0L)
                    .sum();
            if (Math.abs(sum - request.amount()) > 100) {
                throw new IllegalArgumentException(
                        "Tổng số tiền chia tùy chỉnh phải khớp với tổng khoản chi (" + request.amount() + " ₫)."
                );
            }
        }

        ExpenseEntity entity = new ExpenseEntity();
        entity.setTripId(tripId);
        entity.setTitle(request.title().trim());
        entity.setAmount(request.amount());
        entity.setPaidById(request.paidById().trim());
        entity.setParticipantIds(new ArrayList<>(request.participantIds()));
        entity.setCustomShares(
                request.customShares() != null
                        ? new LinkedHashMap<>(request.customShares())
                        : new LinkedHashMap<>()
        );
        entity.setExpenseDate(request.date());
        entity.setCategory(request.category().trim());
        entity.setNote(request.note() != null ? request.note().trim() : null);

        return toResponse(expenseRepository.save(entity));
    }

    @Transactional
    public void deleteExpense(Long tripId, Long expenseId) {
        ExpenseEntity entity = expenseRepository.findById(expenseId)
                .filter(e -> e.getTripId().equals(tripId))
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy khoản chi."));
        expenseRepository.delete(entity);
    }

    private ExpenseResponse toResponse(ExpenseEntity e) {
        Map<String, Long> shares = e.getCustomShares().isEmpty()
                ? null
                : new LinkedHashMap<>(e.getCustomShares());
        return new ExpenseResponse(
                e.getId(),
                e.getTripId(),
                e.getTitle(),
                e.getAmount(),
                e.getPaidById(),
                new ArrayList<>(e.getParticipantIds()),
                shares,
                e.getExpenseDate(),
                e.getCategory(),
                e.getNote(),
                e.getCreatedAt()
        );
    }
}
