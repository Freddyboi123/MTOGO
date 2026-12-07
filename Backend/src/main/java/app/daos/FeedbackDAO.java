package app.daos;

import app.daos.generic.EntityManagerDAO;
import app.entities.Feedback;
import jakarta.persistence.EntityManager;

import java.util.List;
import java.util.UUID;

public class FeedbackDAO extends EntityManagerDAO<Feedback> {

    private static final String RATING_SUMMARY = """
        SELECT o.restaurant.id, COUNT(f), AVG(f.foodRating), AVG(f.overallRating), AVG(f.agentRating)
        FROM Feedback f JOIN f.order o
        WHERE o.restaurant.active = true
        """;

    // ________________________________________________________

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

    // ________________________________________________________

    // Each row is the restaurant id, the number of ratings and the average food, overall and agent rating
    public List<Object[]> getRatingSummaries() {

        String jpql = RATING_SUMMARY + " GROUP BY o.restaurant.id";

        return executeQuery(() -> em.createQuery(jpql, Object[].class).getResultList());
    }

    // ________________________________________________________

    public Object[] getRatingSummary(UUID restaurantId) {

        String jpql = RATING_SUMMARY + " AND o.restaurant.id = :restaurantId GROUP BY o.restaurant.id";

        return executeQuery(() -> em.createQuery(jpql, Object[].class)
            .setParameter("restaurantId", restaurantId)
            .getResultList()
            .stream()
            .findFirst()
            .orElse(null));
    }

    // ________________________________________________________

    public List<Feedback> getLatestComments(UUID restaurantId, int limit) {

        String jpql = """
            SELECT f FROM Feedback f JOIN f.order o
            WHERE o.restaurant.id = :restaurantId AND o.restaurant.active = true AND f.comment IS NOT NULL
            ORDER BY f.createdAt DESC
            """;

        return executeQuery(() -> em.createQuery(jpql, Feedback.class)
            .setParameter("restaurantId", restaurantId)
            .setMaxResults(limit)
            .getResultList());
    }

}
