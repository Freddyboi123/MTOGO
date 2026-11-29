package app.daos;

import app.daos.generic.EntityManagerDAO;
import app.entities.Delivery;
import app.entities.DeliveryAgent;
import app.entities.Order;
import app.enums.DeliveryStatus;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public class DeliveryStatusDAO extends EntityManagerDAO<Delivery> {

    public DeliveryStatusDAO(EntityManager em) {
        super(em, Delivery.class);
    }

    public List<Delivery> findActiveByUser(UUID userId) {
        return em.createQuery("""
                SELECT d FROM Delivery d
                JOIN FETCH d.order o
                JOIN FETCH o.restaurant
                WHERE d.agent.user.id = :userId AND d.status <> :delivered
                ORDER BY d.assignedAt DESC
                """, Delivery.class)
                .setParameter("userId", userId)
                .setParameter("delivered", DeliveryStatus.DELIVERED)
                .getResultList();
    }

    public List<Delivery> findBonusesByUser(UUID userId, LocalDateTime from, LocalDateTime to) {
        return em.createQuery("""
                SELECT d FROM Delivery d
                JOIN FETCH d.order
                WHERE d.agent.user.id = :userId
                  AND d.status = :delivered
                  AND d.bonusAmount IS NOT NULL
                  AND d.deliveredAt >= :from AND d.deliveredAt < :to
                ORDER BY d.deliveredAt DESC
                """, Delivery.class)
                .setParameter("userId", userId)
                .setParameter("delivered", DeliveryStatus.DELIVERED)
                .setParameter("from", from)
                .setParameter("to", to)
                .getResultList();
    }

    public Order findLockedOrder(UUID orderId) {
        Order order = em.find(Order.class, orderId, LockModeType.PESSIMISTIC_WRITE);
        if (order != null) {
            em.refresh(order, LockModeType.PESSIMISTIC_WRITE);
        }
        return order;
    }

    public Optional<Delivery> findLockedDelivery(UUID orderId) {
        Optional<Delivery> delivery = em.createQuery(
                        "SELECT d FROM Delivery d WHERE d.order.id = :id", Delivery.class)
                .setParameter("id", orderId)
                .setMaxResults(1)
                .getResultList().stream().findFirst();
        delivery.ifPresent(value -> em.refresh(value, LockModeType.PESSIMISTIC_WRITE));
        return delivery;
    }

    public void refreshAgent(DeliveryAgent agent) {
        em.refresh(agent);
    }
}
