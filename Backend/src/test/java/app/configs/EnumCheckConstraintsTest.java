package app.configs;

import app.entities.*;
import app.enums.DeliveryStatus;
import app.enums.OrderStatus;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.PersistenceException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class EnumCheckConstraintsTest {

    private EntityManagerFactory emf;
    private UUID deliveryId;

    // ________________________________________________________

    @BeforeEach
    void setUp() {
        emf = TestHibernateConfig.getTestEmf();
        try (EntityManager em = emf.createEntityManager()) {
            em.getTransaction().begin();
            User customer = user(em);
            User owner = user(em);
            DeliveryAgent agent = DeliveryAgent.builder().user(user(em)).build();
            em.persist(agent);
            Restaurant restaurant = Restaurant.builder().name("Test Pizza").owner(owner).build();
            em.persist(restaurant);
            Order order = Order.builder().customer(customer).restaurant(restaurant).status(OrderStatus.READY_FOR_PICKUP).build();
            em.persist(order);
            Delivery delivery = Delivery.builder().order(order).agent(agent).build();
            em.persist(delivery);
            em.getTransaction().commit();
            deliveryId = delivery.getId();
        }
    }

    // ________________________________________________________

    @AfterEach
    void tearDown() {
        if (emf != null && emf.isOpen()) emf.close();
    }

    // ________________________________________________________

    private User user(EntityManager em) {
        User user = User.builder().email(UUID.randomUUID() + "@test.dk").build();
        em.persist(user);
        return user;
    }

    // ________________________________________________________

    private void addTheCheckFromBeforeTheNewStatus() {
        try (EntityManager em = emf.createEntityManager()) {
            em.getTransaction().begin();
            em.createNativeQuery("ALTER TABLE deliveries ADD CONSTRAINT deliveries_status_check CHECK (status IN ('ASSIGNED', 'PICKED_UP', 'DELIVERED'))")
                .executeUpdate();
            em.getTransaction().commit();
        }
    }

    // ________________________________________________________

    private void setStatus(DeliveryStatus status) {
        try (EntityManager em = emf.createEntityManager()) {
            em.getTransaction().begin();
            try {
                em.find(Delivery.class, deliveryId).setStatus(status);
                em.getTransaction().commit();
            } finally {
                if (em.getTransaction().isActive()) em.getTransaction().rollback();
            }
        }
    }

    // ________________________________________________________

    private DeliveryStatus status() {
        try (EntityManager em = emf.createEntityManager()) {
            return em.find(Delivery.class, deliveryId).getStatus();
        }
    }

    // ________________________________________________________

    @Test
    void anOldDatabaseRefusesTheNewStatusUntilTheCheckIsSynced() {
        addTheCheckFromBeforeTheNewStatus();

        assertThrows(PersistenceException.class, () -> setStatus(DeliveryStatus.EN_ROUTE_TO_PICKUP));
        assertEquals(DeliveryStatus.ASSIGNED, status());

        EnumCheckConstraints.sync(emf);
        setStatus(DeliveryStatus.EN_ROUTE_TO_PICKUP);

        assertEquals(DeliveryStatus.EN_ROUTE_TO_PICKUP, status());
    }

    // ________________________________________________________

    @Test
    void everyStatusIsAllowedAfterTheSync() {
        addTheCheckFromBeforeTheNewStatus();
        EnumCheckConstraints.sync(emf);

        for (DeliveryStatus status : DeliveryStatus.values()) {
            setStatus(status);
            assertEquals(status, status());
        }
    }

    // ________________________________________________________

    @Test
    void anOldOrdersTableAcceptsReceivedAfterTheSync() {
        try (EntityManager em = emf.createEntityManager()) {
            em.getTransaction().begin();
            em.createNativeQuery("ALTER TABLE orders ADD CONSTRAINT orders_status_check CHECK (status IN ('PENDING', 'ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'))")
                .executeUpdate();
            em.getTransaction().commit();
        }

        EnumCheckConstraints.sync(emf);

        try (EntityManager em = emf.createEntityManager()) {
            em.getTransaction().begin();
            Order order = em.find(Delivery.class, deliveryId).getOrder();
            order.setStatus(OrderStatus.RECEIVED);
            em.getTransaction().commit();
        }

        try (EntityManager em = emf.createEntityManager()) {
            assertEquals(OrderStatus.RECEIVED, em.find(Delivery.class, deliveryId).getOrder().getStatus());
        }
    }

    // ________________________________________________________

    @Test
    void theSyncCanRunAtEveryStartup() {
        EnumCheckConstraints.sync(emf);
        EnumCheckConstraints.sync(emf);

        setStatus(DeliveryStatus.EN_ROUTE_TO_PICKUP);

        assertEquals(DeliveryStatus.EN_ROUTE_TO_PICKUP, status());
    }
}
