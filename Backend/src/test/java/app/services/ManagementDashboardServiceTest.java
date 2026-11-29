package app.services;

import app.configs.TestHibernateConfig;
import app.daos.OrderDAO;
import app.dtos.ManagementDashboardDTO;
import app.entities.Order;
import app.entities.OrderStatusHistory;
import app.entities.Restaurant;
import app.entities.User;
import app.enums.OrderStatus;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class ManagementDashboardServiceTest {

    private static final LocalDateTime NOW = LocalDateTime.of(2026, 11, 29, 12, 0);

    private EntityManagerFactory emf;
    private EntityManager em;
    private ManagementDashboardService service;
    private User customer;
    private Restaurant restaurant;

    // ________________________________________________________

    @BeforeEach
    void setUp() {
        emf = TestHibernateConfig.getTestEmf();
        em = emf.createEntityManager();
        Clock clock = Clock.fixed(NOW.atZone(ZoneId.systemDefault()).toInstant(), ZoneId.systemDefault());
        service = new ManagementDashboardService(new OrderDAO(em), clock);

        em.getTransaction().begin();
        customer = User.builder().email(UUID.randomUUID() + "@test.dk").build();
        User owner = User.builder().email(UUID.randomUUID() + "@test.dk").build();
        em.persist(customer);
        em.persist(owner);
        restaurant = Restaurant.builder().name("Test Pizza").owner(owner).build();
        em.persist(restaurant);
        em.getTransaction().commit();
    }

    // ________________________________________________________

    @AfterEach
    void tearDown() {
        if (em.getTransaction().isActive()) em.getTransaction().rollback();
        em.close();
        emf.close();
    }

    // ________________________________________________________

    private void order(OrderStatus status, LocalDateTime createdAt, LocalDateTime deliveredAt) {
        em.getTransaction().begin();
        Order order = Order.builder().customer(customer).restaurant(restaurant).status(status).createdAt(createdAt).build();
        order.addStatusHistory(OrderStatusHistory.builder().status(OrderStatus.RECEIVED).changedAt(createdAt).build());
        if (deliveredAt != null) {
            order.addStatusHistory(OrderStatusHistory.builder().status(OrderStatus.DELIVERED).changedAt(deliveredAt).build());
        }
        em.persist(order);
        em.getTransaction().commit();
    }

    // ________________________________________________________

    @Test
    void anEmptyShopShowsZeroAndNoProcessingTime() {
        ManagementDashboardDTO dashboard = service.dashboard();

        assertEquals(0, dashboard.getOpenOrders());
        assertEquals(new BigDecimal("0.0"), dashboard.getOrdersPer24Hours());
        assertNull(dashboard.getAverageProcessingMinutes());
        assertEquals(7, dashboard.getPeriodDays());
    }

    // ________________________________________________________

    @Test
    void openOrdersAreTheOrdersThatAreNotDeliveredOrCancelled() {
        order(OrderStatus.RECEIVED, NOW.minusHours(1), null);
        order(OrderStatus.PREPARING, NOW.minusHours(2), null);
        order(OrderStatus.OUT_FOR_DELIVERY, NOW.minusDays(10), null);
        order(OrderStatus.DELIVERED, NOW.minusHours(3), NOW.minusHours(2));
        order(OrderStatus.CANCELLED, NOW.minusHours(4), null);

        assertEquals(3, service.dashboard().getOpenOrders());
    }

    // ________________________________________________________

    @Test
    void ordersPer24HoursIsTheAverageOfTheLastSevenDays() {
        for (int i = 0; i < 10; i++) {
            order(OrderStatus.DELIVERED, NOW.minusDays(1), NOW.minusDays(1).plusMinutes(30));
        }
        order(OrderStatus.DELIVERED, NOW.minusDays(8), NOW.minusDays(8).plusMinutes(30));

        assertEquals(new BigDecimal("1.4"), service.dashboard().getOrdersPer24Hours());
    }

    // ________________________________________________________

    @Test
    void processingTimeIsTheAverageFromOrderToDeliveryInTheLastSevenDays() {
        order(OrderStatus.DELIVERED, NOW.minusDays(1), NOW.minusDays(1).plusMinutes(30));
        order(OrderStatus.DELIVERED, NOW.minusDays(2), NOW.minusDays(2).plusMinutes(50));
        order(OrderStatus.DELIVERED, NOW.minusDays(9), NOW.minusDays(9).plusMinutes(300));
        order(OrderStatus.PREPARING, NOW.minusHours(5), null);

        assertEquals(40L, service.dashboard().getAverageProcessingMinutes());
    }

    // ________________________________________________________

    @Test
    void processingTimeIsRoundedToWholeMinutes() {
        order(OrderStatus.DELIVERED, NOW.minusHours(5), NOW.minusHours(5).plusMinutes(30));
        order(OrderStatus.DELIVERED, NOW.minusHours(4), NOW.minusHours(4).plusMinutes(31));

        assertEquals(31L, service.dashboard().getAverageProcessingMinutes());
    }
}
