package ra.travel.controller;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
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

@RestController
@RequestMapping("/api/trips/{tripId}/itinerary")
public class ItineraryController {

    private final AiItineraryService aiItineraryService;

    public ItineraryController(AiItineraryService aiItineraryService) {
        this.aiItineraryService = aiItineraryService;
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
            @RequestBody(required = false) GenerateItineraryRequest request) {
        return aiItineraryService.generateItinerary(tripId, request);
    }

    @PostMapping("/ai-edit")
    public AiEditProposalResponse proposeAiEdit(
            @PathVariable Long tripId,
            @Valid @RequestBody AiEditRequest request) {
        return aiItineraryService.proposeNaturalLanguageEdit(tripId, request.instruction());
    }

    @PutMapping
    public List<ActivityDto> saveItinerary(
            @PathVariable Long tripId,
            @RequestBody SaveItineraryRequest request) {
        return aiItineraryService.replaceItinerary(tripId, request);
    }
}
