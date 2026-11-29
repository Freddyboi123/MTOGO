package app.services;

import app.enums.BonusReason;

import java.math.BigDecimal;
import java.math.RoundingMode;

public class BonusCalculator {

    private static final BigDecimal BONUS_RATE = new BigDecimal("0.01");
    private static final BigDecimal MAX_SHARE_OF_COMMISSION = new BigDecimal("0.50");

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

    public BonusReason reason(BigDecimal totalExclVat, BigDecimal commission) {
        if (totalExclVat == null || commission == null) {
            return BonusReason.ORDER_SHARE;
        }

        BigDecimal bonus = totalExclVat.multiply(BONUS_RATE);
        BigDecimal maximum = commission.multiply(MAX_SHARE_OF_COMMISSION);

        return bonus.compareTo(maximum) > 0 ? BonusReason.COMMISSION_CAP : BonusReason.ORDER_SHARE;
    }
}
