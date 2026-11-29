package app.configs;

import app.entities.User;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.Session;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;

class RequestScopedEntityManagerTest {

    private EntityManagerFactory emf;
    private RequestScopedEntityManager scoped;
    private EntityManager proxy;

    // ________________________________________________________

    @BeforeEach
    void setUp() {
        emf = TestHibernateConfig.getTestEmf();
        scoped = new RequestScopedEntityManager(emf);
        proxy = scoped.proxy();
    }

    // ________________________________________________________

    @AfterEach
    void tearDown() {
        scoped.release();
        if (emf.isOpen()) emf.close();
    }

    // ________________________________________________________

    private Session current() {
        return proxy.unwrap(Session.class);
    }

    // ________________________________________________________

    private boolean userExists(String email) {
        try (EntityManager reader = emf.createEntityManager()) {
            return reader.createQuery("SELECT COUNT(u) FROM User u WHERE u.email = :email", Long.class)
                .setParameter("email", email).getSingleResult() > 0;
        }
    }

    // ________________________________________________________

    @Test
    void oneRequestUsesTheSameEntityManager() {
        assertSame(current(), current());
    }

    // ________________________________________________________

    @Test
    void theNextRequestGetsANewEntityManager() {
        Session first = current();

        scoped.release();

        assertFalse(first.isOpen());
        assertNotSame(first, current());
    }

    // ________________________________________________________

    @Test
    void twoThreadsGetTheirOwnEntityManager() throws Exception {
        Session mine = current();

        Session other = CompletableFuture.supplyAsync(() -> {
            try {
                return current();
            } finally {
                scoped.release();
            }
        }).get(10, TimeUnit.SECONDS);

        assertNotSame(mine, other);
        assertTrue(mine.isOpen());
    }

    // ________________________________________________________

    @Test
    void aTransactionInAnotherThreadIsNotSeen() throws Exception {
        proxy.getTransaction().begin();

        boolean activeInOtherThread = CompletableFuture.supplyAsync(() -> {
            try {
                return proxy.getTransaction().isActive();
            } finally {
                scoped.release();
            }
        }).get(10, TimeUnit.SECONDS);

        assertFalse(activeInOtherThread);
        assertTrue(proxy.getTransaction().isActive());
    }

    // ________________________________________________________

    @Test
    void releaseRollsBackATransactionThatWasNotCommitted() {
        String email = UUID.randomUUID() + "@test.dk";
        proxy.getTransaction().begin();
        proxy.persist(User.builder().email(email).build());
        proxy.flush();

        scoped.release();

        assertFalse(userExists(email));
    }

    // ________________________________________________________

    @Test
    void aCommittedTransactionSurvivesTheRelease() {
        String email = UUID.randomUUID() + "@test.dk";
        proxy.getTransaction().begin();
        proxy.persist(User.builder().email(email).build());
        proxy.getTransaction().commit();

        scoped.release();

        assertTrue(userExists(email));
    }

    // ________________________________________________________

    @Test
    void closeOnTheProxyOnlyEndsTheCurrentRequest() {
        Session first = current();

        proxy.close();

        assertFalse(first.isOpen());
        assertTrue(proxy.isOpen());
        assertTrue(current().isOpen());
    }

    // ________________________________________________________

    @Test
    void releaseWithoutARequestDoesNothing() {
        assertDoesNotThrow(scoped::release);
        assertDoesNotThrow(scoped::release);
    }

    // ________________________________________________________

    @Test
    void theProxyGivesTheSameFactory() {
        assertSame(emf, proxy.getEntityManagerFactory());
    }
}
