package app.daos;

import app.daos.generic.EntityManagerDAO;
import app.entities.Feedback;
import jakarta.persistence.EntityManager;

import java.util.UUID;

public class FeedbackDAO extends EntityManagerDAO<Feedback> {

    public FeedbackDAO(EntityManager em) {
        super(em, Feedback.class);
    }

    // ________________________________________________________

    public boolean existsByOrderId(UUID orderId) {

        String jpql = "SELECT COUNT(f) FROM Feedback f WHERE f.order.id = :orderId";

        Long count = executeQuery(() ->
            em.createQuery(jpql, Long.class)
                .setParameter("orderId", orderId)
                .getSingleResult()
        );
        return count != null && count > 0;
    }

}
