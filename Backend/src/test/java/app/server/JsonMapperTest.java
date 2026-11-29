package app.server;

import app.dtos.DeliveryAssignmentDTO;
import app.dtos.DriverApplicationDTO;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.*;

class JsonMapperTest {

    private final ObjectMapper mapper = Setup.objectMapper();

    // ________________________________________________________

    @ParameterizedTest
    @ValueSource(strings = {"2.5", "20.0", "0.1"})
    void decimalsAreRefusedForWholeNumberFields(String value) {
        assertThrows(JsonProcessingException.class,
            () -> mapper.readValue("{\"weeklyHours\": " + value + "}", DriverApplicationDTO.class));
        assertThrows(JsonProcessingException.class,
            () -> mapper.readValue("{\"minutesToPickup\": " + value + ", \"minutesToDeliver\": 10}", DeliveryAssignmentDTO.class));
    }

    // ________________________________________________________

    @Test
    void wholeNumbersAreStillRead() throws Exception {
        assertEquals(20, mapper.readValue("{\"weeklyHours\": 20}", DriverApplicationDTO.class).getWeeklyHours());

        DeliveryAssignmentDTO estimate = mapper.readValue("{\"minutesToPickup\": 10, \"minutesToDeliver\": 25}", DeliveryAssignmentDTO.class);
        assertEquals(10, estimate.getMinutesToPickup());
        assertEquals(25, estimate.getMinutesToDeliver());
    }
}
