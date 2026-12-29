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
import ra.travel.service.ExpenseService;
import ra.travel.service.TripAccessService;

@RestController
@RequestMapping("/api/trips/{tripId}/expenses")
public class ExpenseController {

    private final ExpenseService expenseService;
    private final TripAccessService tripAccessService;

    public ExpenseController(ExpenseService expenseService, TripAccessService tripAccessService) {
        this.expenseService = expenseService;
        this.tripAccessService = tripAccessService;
    }

    @GetMapping
    public List<ExpenseResponse> listExpenses(@PathVariable Long tripId) {
        return expenseService.listExpenses(tripId);
    }

    @PostMapping
    public ResponseEntity<ExpenseResponse> createExpense(
            @PathVariable Long tripId,
            @RequestHeader(value = "X-Actor-Email", required = false) String actorEmail,
            @Valid @RequestBody CreateExpenseRequest request) {
        tripAccessService.assertCanEditTrip(tripId, actorEmail);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(expenseService.createExpense(tripId, request));
    }

    @DeleteMapping("/{expenseId}")
    public ResponseEntity<Void> deleteExpense(
            @PathVariable Long tripId,
            @PathVariable Long expenseId,
            @RequestHeader(value = "X-Actor-Email", required = false) String actorEmail) {
        tripAccessService.assertCanEditTrip(tripId, actorEmail);
        expenseService.deleteExpense(tripId, expenseId);
        return ResponseEntity.noContent().build();
    }
}
