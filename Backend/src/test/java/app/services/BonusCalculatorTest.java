package app.services;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import app.enums.BonusReason;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;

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
            "2026-11-29T00:00, 10.00",
            "2026-11-29T05:30, 10.00",
            "2026-11-29T07:59, 10.00",
            "2026-11-29T22:01, 10.00",
            "2026-11-29T23:59, 10.00"
    })
    void aDeliveryBefore8OrAfter22GivesATimeOfDayBonus(String deliveredAt, String expected) {
        assertEquals(new BigDecimal(expected), calculator.timeOfDayBonus(danish(deliveredAt)));
    }

    // ________________________________________________________

    @ParameterizedTest
    @CsvSource({
            "2026-11-29T08:00",
            "2026-11-29T12:00",
            "2026-11-29T21:59",
            "2026-11-29T22:00"
    })
    void aDeliveryBetween8And22GivesNoTimeOfDayBonus(String deliveredAt) {
        assertEquals(new BigDecimal("0.00"), calculator.timeOfDayBonus(danish(deliveredAt)));
    }

    // ________________________________________________________

    private static ZonedDateTime danish(String localTime) {
        return LocalDateTime.parse(localTime).atZone(ZoneId.of("Europe/Copenhagen"));
    }

    // ________________________________________________________

    @ParameterizedTest
    @CsvSource({
            "2026-11-29T21:30, 10.00",
            "2026-11-29T06:30, 10.00",
            "2026-11-29T07:30, 0.00",
            "2026-11-29T20:30, 0.00",
            "2026-07-15T20:30, 10.00",
            "2026-07-15T06:30, 0.00"
    })
    void theLimitsFollowDanishTimeWhenTheDeliveryTimeIsInUtc(String utcTime, String expected) {
        ZonedDateTime deliveredAt = LocalDateTime.parse(utcTime).atZone(ZoneId.of("UTC"));
        assertEquals(new BigDecimal(expected), calculator.timeOfDayBonus(deliveredAt));
    }

    // ________________________________________________________

    @Test
    void noDeliveryTimeGivesNoTimeOfDayBonus() {
        assertEquals(new BigDecimal("0.00"), calculator.timeOfDayBonus(null));
    }

    // ________________________________________________________

    @ParameterizedTest
    @CsvSource({
            "2026-11-29T12:00, ,  ''",
            "2026-11-29T23:15, ,  TIME_OF_DAY",
            "2026-11-29T12:00, 5, TOP_RATING",
            "2026-11-29T06:45, 5, TIME_OF_DAY TOP_RATING",
            "2026-11-29T06:45, 4, TIME_OF_DAY"
    })
    void theExtrasNameEachExtraBonusThatWasGiven(String deliveredAt, Integer rating, String expected) {
        List<BonusReason> expectedExtras = expected.isBlank() ? List.of()
                : java.util.Arrays.stream(expected.split(" ")).map(BonusReason::valueOf).toList();
        assertEquals(expectedExtras, calculator.extras(danish(deliveredAt), rating));
    }

    // ________________________________________________________

    @Test
    void aFiveStarRatingGivesARatingBonus() {
        assertEquals(new BigDecimal("5.00"), calculator.ratingBonus(5));
    }

    // ________________________________________________________

    @ParameterizedTest
    @CsvSource({"1", "2", "3", "4"})
    void aRatingBelowFiveGivesNoRatingBonus(int rating) {
        assertEquals(new BigDecimal("0.00"), calculator.ratingBonus(rating));
    }

    // ________________________________________________________

    @Test
    void noRatingGivesNoRatingBonus() {
        assertEquals(new BigDecimal("0.00"), calculator.ratingBonus(null));
    }

    // ________________________________________________________

    @ParameterizedTest
    @CsvSource({
            "1000, 46.00, 2026-11-29T12:00, ,  10.00",
            "1000, 46.00, 2026-11-29T23:15, ,  20.00",
            "1000, 46.00, 2026-11-29T12:00, 5, 15.00",
            "1000, 46.00, 2026-11-29T06:45, 5, 25.00",
            "1000, 46.00, 2026-11-29T06:45, 4, 20.00",
            "0,    0,     2026-11-29T23:15, 5, 15.00"
    })
    void theExtraBonusesAreAddedToTheDeliveryValueBonus(String total, String commission, String deliveredAt,
                                                        Integer rating, String expected) {
        assertEquals(new BigDecimal(expected), calculator.calculate(new BigDecimal(total), new BigDecimal(commission),
                danish(deliveredAt), rating));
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
