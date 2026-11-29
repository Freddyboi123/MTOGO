package app.daos;

import app.daos.generic.EntityManagerDAO;
import app.entities.DriverApplication;
import app.enums.ApplicationStatus;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

import java.util.List;
import java.util.UUID;
import java.util.function.Supplier;

public class DriverApplicationDAO extends EntityManagerDAO<DriverApplication> {

    public DriverApplicationDAO(EntityManager em) {
        super(em, DriverApplication.class);
    }

    // ________________________________________________________

    public List<DriverApplication> getAllNewestFirst() {

        String jpql = "SELECT a FROM DriverApplication a ORDER BY a.createdAt DESC";

        return executeQuery(() -> em.createQuery(jpql, DriverApplication.class)
                .getResultList());
    }

    // ________________________________________________________

    public List<DriverApplication> getByApplicantId(UUID applicantId) {

        String jpql = "SELECT a FROM DriverApplication a WHERE a.applicant.id = :applicantId ORDER BY a.createdAt DESC";

        return executeQuery(() -> em.createQuery(jpql, DriverApplication.class)
            .setParameter("applicantId", applicantId)
            .getResultList());
    }

    // ________________________________________________________

    public long countByStatus(ApplicationStatus status) {

        String jpql = "SELECT COUNT(a) FROM DriverApplication a WHERE a.status = :status";

        return executeQuery(() -> em.createQuery(jpql, Long.class)
            .setParameter("status", status)
            .getSingleResult());
    }

    // ________________________________________________________

    // Must be called inside inTransaction. The row lock is held until the transaction ends,
    // so a second admin deciding the same application waits and then sees the new status.
    public DriverApplication getLockedById(UUID id) {
        DriverApplication application = em.find(DriverApplication.class, id, LockModeType.PESSIMISTIC_WRITE);
        if (application != null) {
            em.refresh(application, LockModeType.PESSIMISTIC_WRITE);
        }
        return application;
    }

    // ________________________________________________________

    // Runs the work in one transaction. DAO calls inside it join the transaction instead of committing on their own.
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
            throw e;
        }
    }

}
