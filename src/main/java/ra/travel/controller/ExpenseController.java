package ra.travel.controller;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ra.travel.dto.ExpenseDtos.CreateExpenseRequest;
import ra.travel.dto.ExpenseDtos.ExpenseResponse;
import ra.travel.dto.ExpenseDtos.ExpenseSummaryResponse;
import ra.travel.dto.ExpenseDtos.MarkSettlementPaidRequest;
import ra.travel.service.AuthTokenService;
import ra.travel.service.ExpenseService;
import ra.travel.service.ExpenseSettlementService;
import ra.travel.service.TripAccessService;

@RestController
@RequestMapping("/api/trips/{tripId}/expenses")
public class ExpenseController {

    private final ExpenseService expenseService;
    private final ExpenseSettlementService settlementService;
    private final TripAccessService tripAccessService;
    private final AuthTokenService authTokenService;

    public ExpenseController(
            ExpenseService expenseService,
            ExpenseSettlementService settlementService,
            TripAccessService tripAccessService,
            AuthTokenService authTokenService) {
        this.expenseService = expenseService;
        this.settlementService = settlementService;
        this.tripAccessService = tripAccessService;
        this.authTokenService = authTokenService;
    }

    @GetMapping
    public List<ExpenseResponse> listExpenses(@PathVariable Long tripId) {
        return expenseService.listExpenses(tripId);
    }

    @GetMapping("/summary")
    public ExpenseSummaryResponse summarizeExpenses(@PathVariable Long tripId) {
        return settlementService.summarizeTripExpenses(tripId);
    }

    @PostMapping("/settlements/mark-paid")
    public ExpenseSummaryResponse markSettlementPaid(
            @PathVariable Long tripId,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Actor-Email", required = false) String actorEmail,
            @Valid @RequestBody MarkSettlementPaidRequest request) {
        String actor = authTokenService.resolveActorEmail(authHeader, actorEmail);
        tripAccessService.assertCanEditTrip(tripId, actor);
        return settlementService.markSettlementPaid(tripId, request, actor);
    }

    @PostMapping
    public ResponseEntity<ExpenseResponse> createExpense(
            @PathVariable Long tripId,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Actor-Email", required = false) String actorEmail,
            @Valid @RequestBody CreateExpenseRequest request) {
        String actor = authTokenService.resolveActorEmail(authHeader, actorEmail);
        tripAccessService.assertCanEditTrip(tripId, actor);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(expenseService.createExpense(tripId, request));
    }

    @DeleteMapping("/{expenseId}")
    public ResponseEntity<Void> deleteExpense(
            @PathVariable Long tripId,
            @PathVariable Long expenseId,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Actor-Email", required = false) String actorEmail) {
        String actor = authTokenService.resolveActorEmail(authHeader, actorEmail);
        tripAccessService.assertCanEditTrip(tripId, actor);
        expenseService.deleteExpense(tripId, expenseId);
        return ResponseEntity.noContent().build();
    }
}
