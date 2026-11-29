package app.services;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import app.enums.BonusReason;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;

class BonusCalculatorTest {

    private final BonusCalculator calculator = new BonusCalculator();

    // ________________________________________________________

    @ParameterizedTest
    @CsvSource({
            "1000, 46.00, 10.00",
            "293.60, 15.68, 2.94",
            "80, 4.80, 0.80"
    })
    void theBonusIsOnePercentOfTheOrderValueWithoutVat(String total, String commission, String expected) {
        assertEquals(new BigDecimal(expected), calculator.calculate(new BigDecimal(total), new BigDecimal(commission)));
    }

    // ________________________________________________________

    @ParameterizedTest
    @CsvSource({
            "1000, 10.00, 5.00",
            "500, 6.00, 3.00"
    })
    void theBonusIsNeverMoreThanHalfOfTheCommission(String total, String commission, String expected) {
        assertEquals(new BigDecimal(expected), calculator.calculate(new BigDecimal(total), new BigDecimal(commission)));
    }

    // ________________________________________________________

    @ParameterizedTest
    @CsvSource({
            "0, 0",
            "100, 0",
            "-10, 5"
    })
    void anOrderWithoutValueOrCommissionGivesNoBonus(String total, String commission) {
        assertEquals(new BigDecimal("0.00"), calculator.calculate(new BigDecimal(total), new BigDecimal(commission)));
    }

    // ________________________________________________________

    @Test
    void missingAmountsGiveNoBonus() {
        assertEquals(new BigDecimal("0.00"), calculator.calculate(null, null));
    }

    // ________________________________________________________

    @ParameterizedTest
    @CsvSource({
            "1000, 46.00, ORDER_SHARE",
            "1000, 20.00, ORDER_SHARE",
            "1000, 10.00, COMMISSION_CAP",
            "500, 6.00, COMMISSION_CAP"
    })
    void theReasonSaysWhetherTheBonusWasCappedByTheCommission(String total, String commission, BonusReason expected) {
        assertEquals(expected, calculator.reason(new BigDecimal(total), new BigDecimal(commission)));
    }
}
