package app.dtos;

import lombok.*;

import java.math.BigDecimal;
import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeliveryBonusOverviewDTO {
    private String month;
    private BigDecimal total;
    private List<DeliveryBonusDTO> bonuses;
}
