package app.dtos;

import app.enums.BonusReason;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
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
}
