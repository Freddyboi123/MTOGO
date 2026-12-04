package app.utils;

import app.exceptions.ApiException;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class ErrorHandlerTest {

    @ParameterizedTest
    @ValueSource(strings = {"Bytoften 1", "Bytoften 12A", "Lyngby Hovedgade 47B", "H.C. Andersens Boulevard 2"})
    void aStreetWithANumberIsAccepted(String street) {
        assertEquals(street, ErrorHandler.tryStreetNumber(street, "missing"));
    }

    // ________________________________________________________

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "Bytoften", "Bytoften ", "Testvej1"})
    void aStreetWithoutANumberIsRejected(String street) {
        ApiException exception = assertThrows(ApiException.class, () -> ErrorHandler.tryStreetNumber(street, "missing"));

        assertEquals(400, exception.getStatus());
        assertEquals("missing", exception.getMessage());
    }
}
