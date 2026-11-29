package app.daos;

import app.daos.generic.EntityManagerDAO;
import app.entities.RestaurantApplication;
import app.enums.ApplicationStatus;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

import java.util.List;
import java.util.UUID;
import java.util.function.Supplier;

public class RestaurantApplicationDAO extends EntityManagerDAO<RestaurantApplication> {

    public RestaurantApplicationDAO(EntityManager em) {
        super(em, RestaurantApplication.class);
    }

    // ________________________________________________________

    public List<RestaurantApplication> getByApplicantId(UUID applicantId) {
        String jpql = "SELECT a FROM RestaurantApplication a WHERE a.applicant.id = :applicantId ORDER BY a.createdAt DESC";

        return executeQuery(() ->
            em.createQuery(jpql, RestaurantApplication.class)
                .setParameter("applicantId", applicantId)
                .getResultList()
        );
    }

    // ________________________________________________________

    public long countByStatus(ApplicationStatus status) {

        String jpql = "SELECT COUNT(a) FROM RestaurantApplication a WHERE a.status = :status";

        return executeQuery(() -> em.createQuery(jpql, Long.class)
            .setParameter("status", status)
            .getSingleResult());
    }

    // ________________________________________________________

    public RestaurantApplication getLockedById(UUID id) {
        RestaurantApplication application = em.find(RestaurantApplication.class, id, LockModeType.PESSIMISTIC_WRITE);
        if (application != null) {
            em.refresh(application, LockModeType.PESSIMISTIC_WRITE);
        }
        return application;
    }

    // ________________________________________________________

    public <R> R inTransaction(Supplier<R> work) {
        if (em.getTransaction().isActive()) {
            return work.get();
        }
        em.getTransaction().begin();
        try {
            R result = work.get();
            em.getTransaction().commit();
            return result;
        } catch (RuntimeException e) {
            if (em.getTransaction().isActive()) {
                em.getTransaction().rollback();
            }
            em.clear();
            throw e;
        }
    }

}
