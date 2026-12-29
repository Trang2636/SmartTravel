package ra.travel.controller;

import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import ra.travel.dto.BudgetAndPreferenceDtos.UpdateBudgetRequest;
import ra.travel.dto.BudgetAndPreferenceDtos.UpdatePreferencesRequest;
import ra.travel.dto.TripRequest;
import ra.travel.dto.TripResponse;
import ra.travel.service.AuthTokenService;
import ra.travel.service.TripAccessService;
import ra.travel.service.TripService;

@RestController
@RequestMapping("/api/trips")
public class TripController {

    private final TripService tripService;
    private final TripAccessService tripAccessService;
    private final AuthTokenService authTokenService;

    public TripController(
            TripService tripService,
            TripAccessService tripAccessService,
            AuthTokenService authTokenService) {
        this.tripService = tripService;
        this.tripAccessService = tripAccessService;
        this.authTokenService = authTokenService;
    }

    @GetMapping
    public List<TripResponse> getAllTrips(@RequestParam(required = false) String ownerEmail) {
        return tripService.getAllTrips(ownerEmail);
    }

    @GetMapping("/{id}")
    public TripResponse getTripById(@PathVariable Long id) {
        return tripService.getTripById(id);
    }

    @PostMapping
    public ResponseEntity<TripResponse> createTrip(@Valid @RequestBody TripRequest request) {
        TripResponse created = tripService.createTrip(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public TripResponse updateTrip(
            @PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Actor-Email", required = false) String actorEmail,
            @Valid @RequestBody TripRequest request) {
        String actor = authTokenService.resolveActorEmail(authHeader, actorEmail);
        tripAccessService.assertCanEditTrip(id, actor);
        return tripService.updateTrip(id, request);
    }

    @PatchMapping("/{id}/status")
    public TripResponse updateTripStatus(
            @PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Actor-Email", required = false) String actorEmail,
            @RequestBody Map<String, String> body) {
        String actor = authTokenService.resolveActorEmail(authHeader, actorEmail);
        tripAccessService.assertIsOwner(id, actor);
        return tripService.updateTripStatus(id, body.get("status"));
    }

    @PatchMapping("/{id}/budget")
    public TripResponse updateTripBudget(
            @PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Actor-Email", required = false) String actorEmail,
            @Valid @RequestBody UpdateBudgetRequest request) {
        String actor = authTokenService.resolveActorEmail(authHeader, actorEmail);
        tripAccessService.assertCanEditTrip(id, actor);
        return tripService.updateTripBudget(id, request);
    }

    @PutMapping("/{id}/preferences")
    public TripResponse updateTripPreferences(
            @PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Actor-Email", required = false) String actorEmail,
            @Valid @RequestBody UpdatePreferencesRequest request) {
        String actor = authTokenService.resolveActorEmail(authHeader, actorEmail);
        tripAccessService.assertCanEditTrip(id, actor);
        return tripService.updateTripPreferences(id, request.preferences());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTrip(
            @PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Actor-Email", required = false) String actorEmail) {
        String actor = authTokenService.resolveActorEmail(authHeader, actorEmail);
        tripAccessService.assertIsOwner(id, actor);
        tripService.deleteTrip(id);
        return ResponseEntity.noContent().build();
    }
}
