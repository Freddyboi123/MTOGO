package app.entities;

import app.enums.DeliveryStatus;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "deliveries")
@Getter
@Setter
public class Delivery {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false, unique = true)
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "agent_id", nullable = false)
    private DeliveryAgent agent;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private DeliveryStatus status = DeliveryStatus.ASSIGNED;

    private LocalDateTime assignedAt;

    private LocalDateTime pickedUpAt;

    private LocalDateTime deliveredAt;

    private Integer minutesToPickup;

    private Integer minutesToDeliver;

    private LocalDateTime estimatedAt;

    @Column(precision = 10, scale = 2)
    private BigDecimal bonusAmount;

    // ________________________________________________________

    public LocalDateTime expectedDeliveryAt() {
        if (estimatedAt == null || minutesToPickup == null || minutesToDeliver == null) {
            return null;
        }
        return estimatedAt.plusMinutes(minutesToPickup + minutesToDeliver);
    }
}
