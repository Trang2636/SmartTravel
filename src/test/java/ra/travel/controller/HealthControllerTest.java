package ra.travel.controller;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import org.junit.jupiter.api.Test;

class HealthControllerTest {

    @Test
    void healthReturnsUpStatus() {
        HealthController controller = new HealthController();
        Map<String, Object> result = controller.health();
        assertThat(result.get("status")).isEqualTo("UP");
        assertThat(result.get("service")).isEqualTo("Smart Travel Planner API");
        assertThat(result.get("timestamp")).isNotNull();
    }
}
