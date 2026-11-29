package app.dtos;

import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ManagementDashboardDTO {
    private long openOrders;
    private BigDecimal ordersPer24Hours;
    private Long averageProcessingMinutes;
    private int periodDays;
}
