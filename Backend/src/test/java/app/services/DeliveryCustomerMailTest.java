package app.services;

import app.configs.TestHibernateConfig;
import app.entities.*;
import app.enums.DeliveryStatus;
import app.enums.OrderStatus;
import app.exceptions.ApiException;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class DeliveryCustomerMailTest {
    private EntityManagerFactory emf;
    private EntityManager em;
    private RecordingMailService mail;
    private DeliveryAssignmentService service;
    private UUID orderId;
    private UUID courierId;
    private String customerEmail;

    private static class RecordingMailService extends MailService {
        private final List<DeliveryUpdate> sent = new ArrayList<>();
        private boolean failing;

        RecordingMailService() {
            super(key -> null);
        }

        @Override
        public MailResult sendDeliveryUpdateEmail(DeliveryUpdate update) {
            if (failing) throw new IllegalStateException("SMTP is down");
            sent.add(update);
            return new MailResult(true, "Mail sent");
        }
    }

    @BeforeEach
    void setUp() {
        emf = TestHibernateConfig.getTestEmf();
        em = emf.createEntityManager();
        mail = new RecordingMailService();
        service = new DeliveryAssignmentService(em, new FeatureFlagService(name -> "false"), Clock.systemDefaultZone(), mail);

        em.getTransaction().begin();
        customerEmail = UUID.randomUUID() + "@test.dk";
        User customer = User.builder().email(customerEmail).firstname("Anna").lastname("Jensen").build();
        em.persist(customer);
        User restaurantOwner = User.builder().email(UUID.randomUUID() + "@test.dk").build();
        em.persist(restaurantOwner);
        User courier = User.builder().email(UUID.randomUUID() + "@test.dk").build();
        em.persist(courier);
        em.persist(DeliveryAgent.builder().user(courier).build());
        Restaurant restaurant = Restaurant.builder().name("Test Pizza").owner(restaurantOwner).build();
        em.persist(restaurant);
        Order order = Order.builder().customer(customer).restaurant(restaurant)
                .deliveryAddress(Address.builder().street("Testvej 1").postalCode("2100").city("København").build())
                .status(OrderStatus.READY_FOR_PICKUP).build();
        em.persist(order);
        em.getTransaction().commit();
        orderId = order.getId();
        courierId = courier.getId();
        em.clear();

        service.accept(orderId, courierId);
    }

    @AfterEach
    void tearDown() {
        if (em != null && em.isOpen()) {
            if (em.getTransaction().isActive()) em.getTransaction().rollback();
            em.close();
        }
        if (emf != null && emf.isOpen()) emf.close();
    }

    @Test
    void acceptingStartingAndEstimatingSendNoMail() {
        service.startPickup(orderId, courierId);
        service.setEstimate(orderId, courierId, 10, 25);

        assertTrue(mail.sent.isEmpty());
    }

    @Test
    void pickupTellsTheCustomerTheOrderIsOnItsWay() {
        service.startPickup(orderId, courierId);
        service.setEstimate(orderId, courierId, 10, 25);
        LocalDateTime estimatedAt = em.createQuery("SELECT d.estimatedAt FROM Delivery d WHERE d.order.id = :id", LocalDateTime.class)
                .setParameter("id", orderId).getSingleResult();

        service.pickUp(orderId, courierId);

        assertEquals(1, mail.sent.size());
        MailService.DeliveryUpdate update = mail.sent.getFirst();
        assertEquals(OrderStatus.OUT_FOR_DELIVERY, update.status());
        assertEquals(customerEmail, update.email());
        assertEquals("Anna", update.firstname());
        assertEquals("Jensen", update.lastname());
        assertEquals("Test Pizza", update.restaurantName());
        assertEquals(orderId.toString().substring(0, 8).toUpperCase(), update.orderNumber());
        assertEquals("Testvej 1, 2100, København", update.deliveryAddress());
        assertEquals(estimatedAt.plusMinutes(35), update.expectedDeliveryAt());
    }

    @Test
    void pickupWithoutAnEstimateSendsNoExpectedTime() {
        service.startPickup(orderId, courierId);
        service.pickUp(orderId, courierId);

        assertEquals(1, mail.sent.size());
        assertNull(mail.sent.getFirst().expectedDeliveryAt());
    }

    @Test
    void deliveryTellsTheCustomerTheOrderHasArrived() {
        service.startPickup(orderId, courierId);
        service.pickUp(orderId, courierId);

        service.deliver(orderId, courierId);

        assertEquals(2, mail.sent.size());
        MailService.DeliveryUpdate update = mail.sent.get(1);
        assertEquals(OrderStatus.DELIVERED, update.status());
        assertEquals(customerEmail, update.email());
        assertEquals("Test Pizza", update.restaurantName());
    }

    @Test
    void aRejectedStepSendsNoMail() {
        assertThrows(ApiException.class, () -> service.pickUp(orderId, courierId));
        assertThrows(ApiException.class, () -> service.deliver(orderId, courierId));

        assertTrue(mail.sent.isEmpty());
    }

    @Test
    void anotherCourierCannotTriggerTheMail() {
        service.startPickup(orderId, courierId);

        assertThrows(ApiException.class, () -> service.pickUp(orderId, UUID.randomUUID()));

        assertTrue(mail.sent.isEmpty());
    }

    @Test
    void aFailingMailDoesNotUndoTheCouriersStep() {
        service.startPickup(orderId, courierId);
        mail.failing = true;

        service.pickUp(orderId, courierId);
        service.deliver(orderId, courierId);

        em.clear();
        assertEquals(OrderStatus.DELIVERED, em.find(Order.class, orderId).getStatus());
        assertEquals(DeliveryStatus.DELIVERED, em.createQuery("SELECT d.status FROM Delivery d WHERE d.order.id = :id", DeliveryStatus.class)
                .setParameter("id", orderId).getSingleResult());
    }
}
