package app.services;

import app.daos.OrderDAO;
import app.dtos.ManagementDashboardDTO;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

public class ManagementDashboardService {

    private static final int PERIOD_DAYS = 7;

    private final OrderDAO orderDAO;
    private final Clock clock;

    // ________________________________________________________

    public ManagementDashboardService(OrderDAO orderDAO) {
        this(orderDAO, Clock.systemDefaultZone());
    }

    // ________________________________________________________

    public ManagementDashboardService(OrderDAO orderDAO, Clock clock) {
        this.orderDAO = orderDAO;
        this.clock = clock;
    }

    // ________________________________________________________

    public ManagementDashboardDTO dashboard() {
        LocalDateTime from = LocalDateTime.now(clock).minusDays(PERIOD_DAYS);

        BigDecimal ordersPer24Hours = BigDecimal.valueOf(orderDAO.countCreatedSince(from))
            .divide(BigDecimal.valueOf(PERIOD_DAYS), 1, RoundingMode.HALF_UP);

        return ManagementDashboardDTO.builder()
            .openOrders(orderDAO.countUnfinished())
            .ordersPer24Hours(ordersPer24Hours)
            .averageProcessingMinutes(averageMinutes(orderDAO.findDeliveredSince(from)))
            .periodDays(PERIOD_DAYS)
            .build();
    }

    // ________________________________________________________

    private Long averageMinutes(List<LocalDateTime[]> createdAndDelivered) {
        if (createdAndDelivered.isEmpty()) {
            return null;
        }
        double average = createdAndDelivered.stream()
            .mapToLong(times -> Duration.between(times[0], times[1]).toSeconds())
            .average()
            .orElse(0);
        return Math.round(average / 60);
    }
}
