package app;

import app.configs.TestHibernateConfig;
import app.dtos.UserDTO;
import app.entities.Address;
import app.entities.Delivery;
import app.entities.DeliveryAgent;
import app.entities.MenuItem;
import app.entities.Order;
import app.entities.OrderLine;
import app.entities.OrderStatusHistory;
import app.entities.Restaurant;
import app.entities.User;
import app.enums.FeatureFlag;
import app.enums.OrderStatus;
import app.enums.Role;
import app.server.Setup;
import app.services.CommissionCalculator;
import app.services.MailService;
import app.services.PasswordService;
import app.utils.Populator;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

public class PlaywrightServer {

    private static final String DEFAULT_PORT = "6970";

    public static void main(String[] args) throws InterruptedException {
        System.setProperty(MailService.MAIL_DISABLED_PROPERTY, "true");
        System.setProperty(FeatureFlag.DELIVERY_OVERVIEW.getPropertyName(), "true");
        System.setProperty(FeatureFlag.MANAGEMENT_DASHBOARD.getPropertyName(), "true");

        int port = Integer.parseInt(System.getenv().getOrDefault("PORT", DEFAULT_PORT));

        EntityManagerFactory emf = TestHibernateConfig.getTestEmf();
        Populator.populate(emf);
        seedDeliveryUsers(emf);

        Setup setup = new Setup(emf.createEntityManager(), port);
        setup.getApp().post("/api/test-fixtures/delivery", ctx -> {
            UserDTO user = ctx.attribute("user");
            ctx.status(201).json(Map.of("orderId", createDeliveryFixture(emf, user.getId())));
        }, Role.DELIVERY_AGENT);
        setup.getApp().post("/api/test-fixtures/user", ctx -> ctx.status(201).json(createFreshUser(emf)), Role.ANYONE);
        setup.initialize();

        Thread.currentThread().join();
    }

    private static void seedDeliveryUsers(EntityManagerFactory emf) {
        try (EntityManager em = emf.createEntityManager()) {
            em.getTransaction().begin();
            String password = PasswordService.hashHelper(Populator.OWNER_PASSWORD);
            createUser(em, "delivery-customer@mtogo.dk", Role.CUSTOMER, password);
            createUser(em, "admin@mtogo.dk", Role.ADMIN, password, "Admin", "Test");
            createUser(em, "management@mtogo.dk", Role.OWNER, password, "Management", "Test");
            User courier = createUser(em, "delivery-courier@mtogo.dk", Role.DELIVERY_AGENT, password);
            User otherCourier = createUser(em, "delivery-other@mtogo.dk", Role.DELIVERY_AGENT, password);
            em.persist(DeliveryAgent.builder().user(courier).build());
            em.persist(DeliveryAgent.builder().user(otherCourier).build());
            em.getTransaction().commit();
        }
    }

    private static UUID createDeliveryFixture(EntityManagerFactory emf, UUID courierId) {
        try (EntityManager em = emf.createEntityManager()) {
            em.getTransaction().begin();
            try {
                User customer = em.createQuery("SELECT u FROM User u WHERE u.email = :email", User.class)
                        .setParameter("email", "delivery-customer@mtogo.dk").getSingleResult();
                DeliveryAgent agent = em.createQuery("SELECT a FROM DeliveryAgent a WHERE a.user.id = :id", DeliveryAgent.class)
                        .setParameter("id", courierId).getSingleResult();
                Restaurant restaurant = em.createQuery("SELECT r FROM Restaurant r WHERE r.name = :name", Restaurant.class)
                        .setParameter("name", "Mamma Mia Pizza").getSingleResult();
                MenuItem item = em.createQuery("SELECT i FROM MenuItem i WHERE i.category.restaurant.id = :id AND i.name = :name", MenuItem.class)
                        .setParameter("id", restaurant.getId()).setParameter("name", "Margherita").getSingleResult();
                BigDecimal totalExclVat = item.getPrice().divide(new BigDecimal("1.25"), 2, RoundingMode.HALF_UP);
                Order order = Order.builder().customer(customer).restaurant(restaurant)
                        .deliveryAddress(Address.builder().street("Testvej 10").postalCode("2200").city("København N").build())
                        .status(OrderStatus.READY_FOR_PICKUP).expectedPickupAt(LocalDateTime.now().plusMinutes(15))
                        .totalInclVat(item.getPrice()).totalExclVat(totalExclVat)
                        .commissionAmount(new CommissionCalculator().calculate(totalExclVat)).build();
                order.addLine(OrderLine.builder().menuItem(item).itemName(item.getName())
                        .unitPrice(item.getPrice()).quantity(1).build());
                order.addStatusHistory(OrderStatusHistory.builder().status(OrderStatus.READY_FOR_PICKUP).build());
                em.persist(order);
                em.persist(Delivery.builder().order(order).agent(agent).assignedAt(LocalDateTime.now()).build());
                em.getTransaction().commit();
                return order.getId();
            } catch (RuntimeException exception) {
                if (em.getTransaction().isActive()) em.getTransaction().rollback();
                throw exception;
            }
        }
    }

    private static Map<String, String> createFreshUser(EntityManagerFactory emf) {
        String id = UUID.randomUUID().toString().substring(0, 8);
        String email = "fresh-" + id + "@mtogo.dk";
        String lastname = "Applicant " + id;
        try (EntityManager em = emf.createEntityManager()) {
            em.getTransaction().begin();
            createUser(em, email, Role.CUSTOMER, PasswordService.hashHelper(Populator.OWNER_PASSWORD), "Fresh", lastname);
            em.getTransaction().commit();
        }
        return Map.of("email", email, "name", "Fresh " + lastname);
    }

    private static User createUser(EntityManager em, String email, Role role, String password) {
        return createUser(em, email, role, password, "Delivery", "Test");
    }

    private static User createUser(EntityManager em, String email, Role role, String password, String firstname, String lastname) {
        User user = User.builder().firstname(firstname).lastname(lastname)
                .email(email).password(password).roles(Set.of(role)).verified(true).build();
        em.persist(user);
        return user;
    }
}
