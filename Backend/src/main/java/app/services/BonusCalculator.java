package app.services;

import app.enums.BonusReason;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;

public class BonusCalculator {

    private static final BigDecimal BONUS_RATE = new BigDecimal("0.01");
    private static final BigDecimal MAX_SHARE_OF_COMMISSION = new BigDecimal("0.50");

    static final BigDecimal TIME_OF_DAY_BONUS = new BigDecimal("10.00");
    static final LocalTime EARLY_BEFORE = LocalTime.of(8, 0);
    static final LocalTime LATE_AFTER = LocalTime.of(22, 0);
    // The 08:00 and 22:00 limits are Danish time, whatever time zone the server runs in.
    static final ZoneId BONUS_ZONE = ZoneId.of("Europe/Copenhagen");

    static final BigDecimal RATING_BONUS = new BigDecimal("5.00");
    static final int TOP_RATING = 5;

    // ________________________________________________________

    public BigDecimal calculate(BigDecimal totalExclVat, BigDecimal commission) {
        if (totalExclVat == null || commission == null || totalExclVat.signum() <= 0 || commission.signum() <= 0) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }

        BigDecimal bonus = totalExclVat.multiply(BONUS_RATE);
        BigDecimal maximum = commission.multiply(MAX_SHARE_OF_COMMISSION);

        return bonus.min(maximum).setScale(2, RoundingMode.HALF_UP);
    }

    // ________________________________________________________

    public BigDecimal calculate(BigDecimal totalExclVat, BigDecimal commission, ZonedDateTime deliveredAt, Integer agentRating) {
        return calculate(totalExclVat, commission)
                .add(timeOfDayBonus(deliveredAt))
                .add(ratingBonus(agentRating));
    }

    // ________________________________________________________

    public BigDecimal timeOfDayBonus(ZonedDateTime deliveredAt) {
        return isEarlyOrLate(deliveredAt) ? TIME_OF_DAY_BONUS : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    }

    // ________________________________________________________

    private boolean isEarlyOrLate(ZonedDateTime deliveredAt) {
        if (deliveredAt == null) {
            return false;
        }
        LocalTime time = deliveredAt.withZoneSameInstant(BONUS_ZONE).toLocalTime();
        return time.isBefore(EARLY_BEFORE) || time.isAfter(LATE_AFTER);
    }

    // ________________________________________________________

    public BigDecimal ratingBonus(Integer agentRating) {
        return isTopRating(agentRating) ? RATING_BONUS : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    }

    // ________________________________________________________

    private boolean isTopRating(Integer agentRating) {
        return agentRating != null && agentRating == TOP_RATING;
    }

    // ________________________________________________________

    // The extra bonuses on top of the order share, so the bonus page can explain the whole amount.
    public List<BonusReason> extras(ZonedDateTime deliveredAt, Integer agentRating) {
        List<BonusReason> extras = new ArrayList<>();
        if (isEarlyOrLate(deliveredAt)) extras.add(BonusReason.TIME_OF_DAY);
        if (isTopRating(agentRating)) extras.add(BonusReason.TOP_RATING);
        return extras;
    }

    // ________________________________________________________

    public BonusReason reason(BigDecimal totalExclVat, BigDecimal commission) {
        if (totalExclVat == null || commission == null) {
            return BonusReason.ORDER_SHARE;
        }

        BigDecimal bonus = totalExclVat.multiply(BONUS_RATE);
        BigDecimal maximum = commission.multiply(MAX_SHARE_OF_COMMISSION);

        return bonus.compareTo(maximum) > 0 ? BonusReason.COMMISSION_CAP : BonusReason.ORDER_SHARE;
    }
}
