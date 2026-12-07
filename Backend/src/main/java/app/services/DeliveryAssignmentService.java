package app.services;

import app.daos.DeliveryStatusDAO;
import app.dtos.DeliveryAssignmentDTO;
import app.dtos.DeliveryBonusDTO;
import app.dtos.DeliveryBonusOverviewDTO;
import app.entities.*;
import app.enums.DeliveryStatus;
import app.enums.FeatureFlag;
import app.enums.Notifications;
import app.enums.OrderStatus;
import app.exceptions.ApiException;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.LockModeType;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.BiConsumer;

public class DeliveryAssignmentService {
    private static final int MIN_ESTIMATE_MINUTES = 1;
    private static final int MAX_ESTIMATE_MINUTES = 240;
    private final EntityManagerFactory emf;
    private final BonusCalculator bonusCalculator = new BonusCalculator();
    private static final Logger logger = LoggerFactory.getLogger(DeliveryAssignmentService.class);
    private final FeatureFlagService featureFlags;
    private final Clock clock;
    private final MailService mailService;

    // ________________________________________________________

    public DeliveryAssignmentService(EntityManager em) {
        this(em, new FeatureFlagService());
    }

    // ________________________________________________________

    public DeliveryAssignmentService(EntityManager em, FeatureFlagService featureFlags) {
        this(em, featureFlags, Clock.systemDefaultZone());
    }

    // ________________________________________________________

    public DeliveryAssignmentService(EntityManager em, FeatureFlagService featureFlags, Clock clock) {
        this(em, featureFlags, clock, new MailService());
    }

    // ________________________________________________________

    public DeliveryAssignmentService(EntityManager em, FeatureFlagService featureFlags, Clock clock, MailService mailService) {
        this.emf = em.getEntityManagerFactory();
        this.featureFlags = featureFlags;
        this.clock = clock;
        this.mailService = mailService;
    }

    // ________________________________________________________

    public List<DeliveryAssignmentDTO> available() {
        try (EntityManager reader = emf.createEntityManager()) {
            return reader.createQuery("""
                    SELECT o FROM Order o
                    JOIN FETCH o.restaurant
                    WHERE o.status = :status AND NOT EXISTS
                        (SELECT d.id FROM Delivery d WHERE d.order = o)
                    ORDER BY o.createdAt ASC
                    """, Order.class)
                    .setParameter("status", OrderStatus.READY_FOR_PICKUP)
                    .getResultList().stream().map(o -> toDTO(o, null)).toList();
        }
    }

    // ________________________________________________________

    public List<DeliveryAssignmentDTO> mine(UUID userId) {
        try (EntityManager reader = emf.createEntityManager()) {
            return new DeliveryStatusDAO(reader).findActiveByUser(userId).stream()
                    .map(delivery -> toDTO(delivery.getOrder(), delivery)).toList();
        }
    }

    // ________________________________________________________

    public DeliveryBonusOverviewDTO bonuses(UUID userId, YearMonth month) {
        try (EntityManager reader = emf.createEntityManager()) {
            List<DeliveryBonusDTO> bonuses = new DeliveryStatusDAO(reader)
                    .findBonusesByUser(userId, month.atDay(1).atStartOfDay(), month.plusMonths(1).atDay(1).atStartOfDay())
                    .stream().map(this::toBonusDTO).toList();
            BigDecimal total = bonuses.stream().map(DeliveryBonusDTO::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
            return DeliveryBonusOverviewDTO.builder().month(month.toString()).total(total).bonuses(bonuses).build();
        }
    }

    // ________________________________________________________

    private DeliveryBonusDTO toBonusDTO(Delivery delivery) {
        Order order = delivery.getOrder();
        return DeliveryBonusDTO.builder()
                .orderId(order.getId())
                .orderNumber(orderNumber(order))
                .deliveredAt(delivery.getDeliveredAt())
                .amount(delivery.getBonusAmount())
                .reason(bonusCalculator.reason(order.getTotalExclVat(), order.getCommissionAmount()))
                .extras(bonusCalculator.extras(deliveredAt(delivery), agentRating(order)))
                .build();
    }

    // ________________________________________________________

    public DeliveryAssignmentDTO accept(UUID orderId, UUID userId) {
        try (EntityManager transactionEm = emf.createEntityManager()) {
            try {
                transactionEm.getTransaction().begin();
                DeliveryAgent agent = transactionEm.createQuery(
                                "SELECT a FROM DeliveryAgent a WHERE a.user.id = :userId AND a.active = true",
                                DeliveryAgent.class)
                        .setParameter("userId", userId)
                        .getResultStream().findFirst()
                        .orElseThrow(() -> new ApiException(403, Notifications.DELIVERY_AGENT_NOT_ACTIVE.getDisplayName()));

                // The database row lock serializes competing claims across requests and server instances.
                Order order = transactionEm.find(Order.class, orderId, LockModeType.PESSIMISTIC_WRITE);
                if (order == null) {
                    throw new ApiException(404, Notifications.ORDER_NOT_FOUND.getDisplayName());
                }
                transactionEm.refresh(order, LockModeType.PESSIMISTIC_WRITE);
                if (order.getStatus() != OrderStatus.READY_FOR_PICKUP ||
                        !transactionEm.createQuery("SELECT d.id FROM Delivery d WHERE d.order.id = :id", UUID.class)
                                .setParameter("id", orderId).setMaxResults(1).getResultList().isEmpty()) {
                    throw new ApiException(409, Notifications.DELIVERY_ALREADY_TAKEN.getDisplayName());
                }

                Delivery delivery = Delivery.builder()
                        .order(order)
                        .agent(agent)
                        .assignedAt(LocalDateTime.now())
                        .build();
                transactionEm.persist(delivery);
                transactionEm.flush();
                DeliveryAssignmentDTO result = toDTO(order, delivery);
                transactionEm.getTransaction().commit();
                return result;
            } catch (RuntimeException exception) {
                if (transactionEm.getTransaction().isActive()) transactionEm.getTransaction().rollback();
                throw exception;
            }
        }
    }

    // ________________________________________________________

    public DeliveryAssignmentDTO startPickup(UUID orderId, UUID userId) {
        return transition(orderId, userId, DeliveryStatus.ASSIGNED, OrderStatus.READY_FOR_PICKUP, DeliveryStatus.EN_ROUTE_TO_PICKUP, OrderStatus.READY_FOR_PICKUP);
    }

    // ________________________________________________________

    public DeliveryAssignmentDTO pickUp(UUID orderId, UUID userId) {
        return transition(orderId, userId, DeliveryStatus.EN_ROUTE_TO_PICKUP, OrderStatus.READY_FOR_PICKUP,
                DeliveryStatus.PICKED_UP, OrderStatus.OUT_FOR_DELIVERY);
    }

    // ________________________________________________________

    public DeliveryAssignmentDTO deliver(UUID orderId, UUID userId) {
        return transition(orderId, userId, DeliveryStatus.PICKED_UP, OrderStatus.OUT_FOR_DELIVERY,
                DeliveryStatus.DELIVERED, OrderStatus.DELIVERED);
    }

    // ________________________________________________________

    private DeliveryAssignmentDTO transition(UUID orderId, UUID userId,
            DeliveryStatus expectedDelivery, OrderStatus expectedOrder,
            DeliveryStatus nextDelivery, OrderStatus nextOrder) {
        AtomicReference<MailService.DeliveryUpdate> customerUpdate = new AtomicReference<>();
        DeliveryAssignmentDTO result = inLockedDelivery(orderId, userId, (order, delivery) -> {
            if (delivery.getStatus() != expectedDelivery || order.getStatus() != expectedOrder) {
                throw new ApiException(409, Notifications.DELIVERY_STATUS_INVALID.getDisplayName());
            }

            LocalDateTime now = LocalDateTime.now(clock);
            delivery.setStatus(nextDelivery);
            if (nextDelivery == DeliveryStatus.PICKED_UP) {
                delivery.setPickedUpAt(now);
            } else if (nextDelivery == DeliveryStatus.DELIVERED) {
                delivery.setDeliveredAt(now);
                if (featureFlags.isEnabled(FeatureFlag.DELIVERY_BONUS)) {
                    delivery.setBonusAmount(bonusFor(order, delivery));
                }
            }
            if (order.getStatus() != nextOrder) {
                order.setStatus(nextOrder);
                order.addStatusHistory(OrderStatusHistory.builder().status(nextOrder).changedAt(now).build());
                if (nextOrder == OrderStatus.OUT_FOR_DELIVERY || nextOrder == OrderStatus.DELIVERED) {
                    customerUpdate.set(deliveryUpdate(order, delivery));
                }
            }
        });
        notifyCustomer(customerUpdate.get());
        return result;
    }

    // ________________________________________________________

    private static MailService.DeliveryUpdate deliveryUpdate(Order order, Delivery delivery) {
        User customer = order.getCustomer();
        return new MailService.DeliveryUpdate(
                customer.getEmail(),
                customer.getFirstname(),
                customer.getLastname(),
                order.getRestaurant().getName(),
                orderNumber(order),
                format(order.getDeliveryAddress()),
                order.getStatus(),
                delivery.expectedDeliveryAt());
    }

    // ________________________________________________________

    private static String orderNumber(Order order) {
        return order.getId().toString().substring(0, 8).toUpperCase(Locale.ROOT);
    }

    // ________________________________________________________

    // Runs after the commit, so a slow or failing mail server never holds the row locks or undoes the courier's step.
    private void notifyCustomer(MailService.DeliveryUpdate update) {
        if (update == null) return;
        try {
            mailService.sendDeliveryUpdateEmail(update);
        } catch (RuntimeException exception) {
            logger.error("Could not send the delivery update mail to the customer", exception);
        }
    }

    // ________________________________________________________

    public DeliveryAssignmentDTO setEstimate(UUID orderId, UUID userId, Integer minutesToPickup, Integer minutesToDeliver) {

        validateEstimate(minutesToPickup, minutesToDeliver);

        return inLockedDelivery(orderId, userId, (order, delivery) -> {
            if (delivery.getStatus() == DeliveryStatus.DELIVERED || order.getStatus() == OrderStatus.CANCELLED) {
                throw new ApiException(409, Notifications.DELIVERY_STATUS_INVALID.getDisplayName());
            }

            delivery.setMinutesToPickup(minutesToPickup);
            delivery.setMinutesToDeliver(minutesToDeliver);
            delivery.setEstimatedAt(LocalDateTime.now());
        });

    }

    // ________________________________________________________

    // Shared by the status steps and the estimate: one transaction holding the order and delivery row locks.
    private DeliveryAssignmentDTO inLockedDelivery(UUID orderId, UUID userId, BiConsumer<Order, Delivery> change) {
        try (EntityManager transactionEm = emf.createEntityManager()) {
            try {
                transactionEm.getTransaction().begin();
                Delivery delivery = lockOwnedDelivery(new DeliveryStatusDAO(transactionEm), orderId, userId);
                Order order = delivery.getOrder();
                change.accept(order, delivery);
                transactionEm.flush();
                DeliveryAssignmentDTO result = toDTO(order, delivery);
                transactionEm.getTransaction().commit();
                return result;
            } catch (RuntimeException exception) {
                if (transactionEm.getTransaction().isActive()) transactionEm.getTransaction().rollback();
                throw exception;
            }
        }
    }

    // ________________________________________________________

    /**
     * Recalculates the bonus of a delivered order, e.g. after the customer has rated the delivery agent.
     * The bonus is computed from scratch, so calling this more than once never adds the rating bonus twice.
     */
    public void recalculateBonus(UUID orderId) {
        if (!featureFlags.isEnabled(FeatureFlag.DELIVERY_BONUS)) return;
        try (EntityManager transactionEm = emf.createEntityManager()) {
            try {
                transactionEm.getTransaction().begin();
                Delivery delivery = new DeliveryStatusDAO(transactionEm).findLockedDelivery(orderId)
                        .orElseThrow(() -> new ApiException(409, Notifications.DELIVERY_NOT_ASSIGNED.getDisplayName()));
                if (delivery.getStatus() != DeliveryStatus.DELIVERED) {
                    throw new ApiException(409, Notifications.DELIVERY_STATUS_INVALID.getDisplayName());
                }
                delivery.setBonusAmount(bonusFor(delivery.getOrder(), delivery));
                transactionEm.getTransaction().commit();
            } catch (RuntimeException exception) {
                if (transactionEm.getTransaction().isActive()) transactionEm.getTransaction().rollback();
                throw exception;
            }
        }
    }

    // ________________________________________________________

    private BigDecimal bonusFor(Order order, Delivery delivery) {
        return bonusCalculator.calculate(order.getTotalExclVat(), order.getCommissionAmount(),
                deliveredAt(delivery), agentRating(order));
    }

    // ________________________________________________________

    // deliveredAt is stored in the server's local time, so it is tied to the clock's zone before the bonus looks at it.
    private ZonedDateTime deliveredAt(Delivery delivery) {
        return delivery.getDeliveredAt() == null ? null : delivery.getDeliveredAt().atZone(clock.getZone());
    }

    // ________________________________________________________

    private static Integer agentRating(Order order) {
        Feedback feedback = order.getFeedback();
        return feedback == null ? null : feedback.getAgentRating();
    }

    // ________________________________________________________

    private Delivery lockOwnedDelivery(DeliveryStatusDAO dao, UUID orderId, UUID userId) {

        Order order = dao.findLockedOrder(orderId);

        if (order == null) {
            throw new ApiException(404, Notifications.ORDER_NOT_FOUND.getDisplayName());
        }

        Delivery delivery = dao.findLockedDelivery(orderId).orElseThrow(() -> new ApiException(409, Notifications.DELIVERY_NOT_ASSIGNED.getDisplayName()));
        DeliveryAgent agent = delivery.getAgent();

        if (!agent.getUser().getId().equals(userId)) {
            throw new ApiException(403, Notifications.DELIVERY_NOT_OWNED.getDisplayName());
        }

        dao.refreshAgent(agent);

        if (!agent.isActive()) {
            throw new ApiException(403, Notifications.DELIVERY_AGENT_NOT_ACTIVE.getDisplayName());
        }

        return delivery;

    }

    // ________________________________________________________

    private void validateEstimate(Integer minutesToPickup, Integer minutesToDeliver) {

        if (!validMinutes(minutesToPickup) || !validMinutes(minutesToDeliver)) {
            throw new ApiException(400, Notifications.DELIVERY_ESTIMATE_INVALID.getDisplayName());
        }

    }

    // ________________________________________________________

    private boolean validMinutes(Integer minutes) {
        return minutes != null && minutes >= MIN_ESTIMATE_MINUTES && minutes <= MAX_ESTIMATE_MINUTES;
    }

    // ________________________________________________________

    private static DeliveryAssignmentDTO toDTO(Order order, Delivery delivery) {
        return DeliveryAssignmentDTO.builder()
                .orderId(order.getId())
                .deliveryId(delivery == null ? null : delivery.getId())
                .restaurantName(order.getRestaurant().getName())
                .pickupAddress(format(order.getRestaurant().getAddress()))
                .deliveryAddress(format(order.getDeliveryAddress()))
                .expectedPickupTime(expectedPickupTime(order, delivery))
                .assignedAt(delivery == null ? null : delivery.getAssignedAt())
                .orderStatus(order.getStatus())
                .deliveryStatus(delivery == null ? null : delivery.getStatus())
                .minutesToPickup(delivery == null ? null : delivery.getMinutesToPickup())
                .minutesToDeliver(delivery == null ? null : delivery.getMinutesToDeliver())
                .build();
    }

    // ________________________________________________________

    // The order has no pickup time of its own unless one was set, so the courier's estimate fills it in.
    private static LocalDateTime expectedPickupTime(Order order, Delivery delivery) {
        if (order.getExpectedPickupAt() != null) return order.getExpectedPickupAt();
        if (delivery == null || delivery.getEstimatedAt() == null || delivery.getMinutesToPickup() == null) return null;
        return delivery.getEstimatedAt().plusMinutes(delivery.getMinutesToPickup());
    }

    // ________________________________________________________

    private static String format(Address address) {
        return address == null ? "" : String.join(", ",
                java.util.stream.Stream.of(address.getStreet(), address.getPostalCode(), address.getCity())
                        .filter(s -> s != null && !s.isBlank()).toList());
    }
}
