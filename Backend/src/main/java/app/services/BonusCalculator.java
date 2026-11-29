package app.services;

import app.enums.BonusReason;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.LocalTime;

public class BonusCalculator {

    private static final BigDecimal BONUS_RATE = new BigDecimal("0.01");
    private static final BigDecimal MAX_SHARE_OF_COMMISSION = new BigDecimal("0.50");

    static final BigDecimal TIME_OF_DAY_BONUS = new BigDecimal("10.00");
    static final LocalTime EARLY_BEFORE = LocalTime.of(8, 0);
    static final LocalTime LATE_AFTER = LocalTime.of(22, 0);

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

    public BigDecimal calculate(BigDecimal totalExclVat, BigDecimal commission, LocalDateTime deliveredAt, Integer agentRating) {
        return calculate(totalExclVat, commission)
                .add(timeOfDayBonus(deliveredAt))
                .add(ratingBonus(agentRating));
    }

    // ________________________________________________________

    public BigDecimal timeOfDayBonus(LocalDateTime deliveredAt) {
        if (deliveredAt == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        LocalTime time = deliveredAt.toLocalTime();
        boolean earlyOrLate = time.isBefore(EARLY_BEFORE) || time.isAfter(LATE_AFTER);
        return earlyOrLate ? TIME_OF_DAY_BONUS : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    }

    // ________________________________________________________

    public BigDecimal ratingBonus(Integer agentRating) {
        return agentRating != null && agentRating == TOP_RATING
                ? RATING_BONUS
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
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
