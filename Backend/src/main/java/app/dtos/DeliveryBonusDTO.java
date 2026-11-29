package app.dtos;

import app.enums.BonusReason;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeliveryBonusDTO {
    private UUID orderId;
    private String orderNumber;
    private LocalDateTime deliveredAt;
    private BigDecimal amount;
    private BonusReason reason;
    // TIME_OF_DAY and/or TOP_RATING when the amount includes those extra bonuses
    private List<BonusReason> extras;
}
