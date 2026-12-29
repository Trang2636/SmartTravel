package ra.travel.service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ra.travel.dto.ExpenseDtos.ExpenseSummaryResponse;
import ra.travel.dto.ExpenseDtos.MarkSettlementPaidRequest;
import ra.travel.dto.ExpenseDtos.MemberBalanceDto;
import ra.travel.dto.ExpenseDtos.SettlementSuggestionDto;
import ra.travel.entity.ExpenseEntity;
import ra.travel.entity.SettlementStatusEntity;
import ra.travel.entity.TripMemberEntity;
import ra.travel.exception.ResourceNotFoundException;
import ra.travel.repository.ExpenseRepository;
import ra.travel.repository.SettlementStatusRepository;
import ra.travel.repository.TripMemberRepository;
import ra.travel.repository.TripRepository;

/**
 * Computes per-member paid totals, shares, net balances, and minimal greedy debt settlements.
 */
@Service
public class ExpenseSettlementService {

    private final ExpenseRepository expenseRepository;
    private final TripRepository tripRepository;
    private final TripMemberRepository memberRepository;
    private final SettlementStatusRepository settlementStatusRepository;

    public ExpenseSettlementService(
            ExpenseRepository expenseRepository,
            TripRepository tripRepository,
            TripMemberRepository memberRepository,
            SettlementStatusRepository settlementStatusRepository) {
        this.expenseRepository = expenseRepository;
        this.tripRepository = tripRepository;
        this.memberRepository = memberRepository;
        this.settlementStatusRepository = settlementStatusRepository;
    }

    @Transactional(readOnly = true)
    public ExpenseSummaryResponse summarizeTripExpenses(Long tripId) {
        if (!tripRepository.existsById(tripId)) {
            throw new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + tripId);
        }

        List<ExpenseEntity> expenses = expenseRepository.findByTripIdOrderByExpenseDateDescCreatedAtDesc(tripId);
        List<TripMemberEntity> joinedMembers = memberRepository.findByTripIdOrderByJoinedAtAsc(tripId)
                .stream()
                .filter(m -> "Đã tham gia".equals(m.getStatus()))
                .toList();

        Set<String> memberIds = new LinkedHashSet<>();
        for (TripMemberEntity member : joinedMembers) {
            memberIds.add(String.valueOf(member.getId()));
        }
        for (ExpenseEntity expense : expenses) {
            if (expense.getPaidById() != null && !expense.getPaidById().isBlank()) {
                memberIds.add(expense.getPaidById().trim());
            }
            if (expense.getParticipantIds() != null) {
                for (String pid : expense.getParticipantIds()) {
                    if (pid != null && !pid.isBlank()) {
                        memberIds.add(pid.trim());
                    }
                }
            }
        }

        Map<String, Long> paidMap = new LinkedHashMap<>();
        Map<String, Long> shareMap = new LinkedHashMap<>();
        for (String memberId : memberIds) {
            paidMap.put(memberId, 0L);
            shareMap.put(memberId, 0L);
        }

        long totalExpense = 0L;
        for (ExpenseEntity expense : expenses) {
            long amount = expense.getAmount() != null ? expense.getAmount() : 0L;
            totalExpense += amount;

            String payer = expense.getPaidById() != null ? expense.getPaidById().trim() : "";
            if (!payer.isEmpty()) {
                paidMap.merge(payer, amount, Long::sum);
            }

            Map<String, Long> customShares = expense.getCustomShares();
            if (customShares != null && !customShares.isEmpty()) {
                for (Map.Entry<String, Long> entry : customShares.entrySet()) {
                    long shareVal = entry.getValue() != null ? entry.getValue() : 0L;
                    shareMap.merge(entry.getKey().trim(), shareVal, Long::sum);
                }
            } else if (expense.getParticipantIds() != null && !expense.getParticipantIds().isEmpty()) {
                List<String> participants = expense.getParticipantIds().stream()
                        .filter(p -> p != null && !p.isBlank())
                        .map(String::trim)
                        .toList();
                if (!participants.isEmpty()) {
                    int count = participants.size();
                    long baseShare = amount / count;
                    long remainder = amount % count;
                    for (int idx = 0; idx < count; idx++) {
                        long share = baseShare + (idx < remainder ? 1L : 0L);
                        shareMap.merge(participants.get(idx), share, Long::sum);
                    }
                }
            }
        }

        List<MemberBalanceDto> balances = new ArrayList<>();
        for (String memberId : memberIds) {
            long paid = paidMap.getOrDefault(memberId, 0L);
            long share = shareMap.getOrDefault(memberId, 0L);
            balances.add(new MemberBalanceDto(memberId, paid, share, paid - share));
        }

        List<SettlementSuggestionDto> settlements = computeGreedySettlements(tripId, balances);
        int memberCount = memberIds.size();
        long perPersonAverage = memberCount > 0 ? Math.round((double) totalExpense / memberCount) : 0L;

        return new ExpenseSummaryResponse(
                tripId,
                totalExpense,
                perPersonAverage,
                memberCount,
                balances,
                settlements
        );
    }

    @Transactional
    public ExpenseSummaryResponse markSettlementPaid(
            Long tripId,
            MarkSettlementPaidRequest request,
            String actorEmail) {
        if (!tripRepository.existsById(tripId)) {
            throw new ResourceNotFoundException("Không tìm thấy chuyến đi với id: " + tripId);
        }
        String fromId = request.fromMemberId().trim();
        String toId = request.toMemberId().trim();
        if (fromId.equals(toId)) {
            throw new IllegalArgumentException("Người trả và người nhận không thể trùng nhau.");
        }

        String key = fromId + "->" + toId;
        boolean paid = request.paid() == null || request.paid();

        SettlementStatusEntity entity = settlementStatusRepository
                .findByTripIdAndSettlementKey(tripId, key)
                .orElseGet(SettlementStatusEntity::new);
        entity.setTripId(tripId);
        entity.setSettlementKey(key);
        entity.setFromMemberId(fromId);
        entity.setToMemberId(toId);
        entity.setAmount(request.amount());
        entity.setPaid(paid);
        entity.setPaidAt(paid ? Instant.now() : null);
        entity.setUpdatedByEmail(actorEmail != null && !actorEmail.isBlank() ? actorEmail.trim() : null);
        settlementStatusRepository.save(entity);

        return summarizeTripExpenses(tripId);
    }

    private List<SettlementSuggestionDto> computeGreedySettlements(
            Long tripId,
            List<MemberBalanceDto> balances) {
        Map<String, SettlementStatusEntity> savedStatuses = new LinkedHashMap<>();
        for (SettlementStatusEntity status : settlementStatusRepository.findByTripId(tripId)) {
            savedStatuses.put(status.getSettlementKey(), status);
        }

        List<MemberAmount> debtors = new ArrayList<>();
        List<MemberAmount> creditors = new ArrayList<>();

        for (MemberBalanceDto balance : balances) {
            if (balance.net() < 0) {
                debtors.add(new MemberAmount(balance.memberId(), -balance.net()));
            } else if (balance.net() > 0) {
                creditors.add(new MemberAmount(balance.memberId(), balance.net()));
            }
        }

        Comparator<MemberAmount> byAmountDescThenId = Comparator
                .comparingLong((MemberAmount m) -> m.amount)
                .reversed()
                .thenComparing(m -> m.memberId);

        debtors.sort(byAmountDescThenId);
        creditors.sort(byAmountDescThenId);

        List<SettlementSuggestionDto> settlements = new ArrayList<>();
        int i = 0;
        int j = 0;
        while (i < debtors.size() && j < creditors.size()) {
            MemberAmount debtor = debtors.get(i);
            MemberAmount creditor = creditors.get(j);
            long settleAmount = Math.min(debtor.amount, creditor.amount);

            if (settleAmount > 0) {
                String key = debtor.memberId + "->" + creditor.memberId;
                SettlementStatusEntity saved = savedStatuses.get(key);
                boolean isPaid = saved != null
                        && saved.isPaid()
                        && Objects.equals(saved.getAmount(), settleAmount);
                settlements.add(new SettlementSuggestionDto(
                        key,
                        debtor.memberId,
                        creditor.memberId,
                        settleAmount,
                        isPaid
                ));
                debtor.amount -= settleAmount;
                creditor.amount -= settleAmount;
            }

            if (debtor.amount == 0) i++;
            if (creditor.amount == 0) j++;
        }

        return settlements;
    }

    private static final class MemberAmount {
        private final String memberId;
        private long amount;

        private MemberAmount(String memberId, long amount) {
            this.memberId = memberId;
            this.amount = amount;
        }
    }
}
