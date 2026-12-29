package ra.travel.controller;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ra.travel.dto.ItineraryDtos.ActivityDto;
import ra.travel.dto.ItineraryDtos.AiEditProposalResponse;
import ra.travel.dto.ItineraryDtos.AiEditRequest;
import ra.travel.dto.ItineraryDtos.GenerateItineraryRequest;
import ra.travel.dto.ItineraryDtos.GenerateItineraryResponse;
import ra.travel.dto.ItineraryDtos.ItinerarySummaryResponse;
import ra.travel.dto.ItineraryDtos.SaveItineraryRequest;
import ra.travel.service.AiItineraryService;
import ra.travel.service.AuthTokenService;
import ra.travel.service.TripAccessService;

@RestController
@RequestMapping("/api/trips/{tripId}/itinerary")
public class ItineraryController {

    private final AiItineraryService aiItineraryService;
    private final TripAccessService tripAccessService;
    private final AuthTokenService authTokenService;

    public ItineraryController(
            AiItineraryService aiItineraryService,
            TripAccessService tripAccessService,
            AuthTokenService authTokenService) {
        this.aiItineraryService = aiItineraryService;
        this.tripAccessService = tripAccessService;
        this.authTokenService = authTokenService;
    }

    @GetMapping
    public List<ActivityDto> getItinerary(@PathVariable Long tripId) {
        return aiItineraryService.getItinerary(tripId);
    }

    @GetMapping("/summary")
    public ItinerarySummaryResponse getItinerarySummary(@PathVariable Long tripId) {
        return aiItineraryService.getItinerarySummary(tripId);
    }

    @PostMapping("/generate")
    public GenerateItineraryResponse generateItinerary(
            @PathVariable Long tripId,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Actor-Email", required = false) String actorEmail,
            @RequestBody(required = false) GenerateItineraryRequest request) {
        String actor = authTokenService.resolveActorEmail(authHeader, actorEmail);
        tripAccessService.assertCanEditTrip(tripId, actor);
        return aiItineraryService.generateItinerary(tripId, request);
    }

    @PostMapping("/ai-edit")
    public AiEditProposalResponse proposeAiEdit(
            @PathVariable Long tripId,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Actor-Email", required = false) String actorEmail,
            @Valid @RequestBody AiEditRequest request) {
        String actor = authTokenService.resolveActorEmail(authHeader, actorEmail);
        tripAccessService.assertCanEditTrip(tripId, actor);
        return aiItineraryService.proposeNaturalLanguageEdit(tripId, request.instruction());
    }

    @PutMapping
    public List<ActivityDto> saveItinerary(
            @PathVariable Long tripId,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Actor-Email", required = false) String actorEmail,
            @RequestBody SaveItineraryRequest request) {
        String actor = authTokenService.resolveActorEmail(authHeader, actorEmail);
        tripAccessService.assertCanEditTrip(tripId, actor);
        return aiItineraryService.replaceItinerary(tripId, request);
    }
}
