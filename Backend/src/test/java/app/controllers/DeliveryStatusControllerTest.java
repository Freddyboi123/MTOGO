package app.controllers;

import app.configs.TestHibernateConfig;
import app.dtos.UserDTO;
import app.entities.*;
import app.enums.FeatureFlag;
import app.enums.Notifications;
import app.enums.OrderStatus;
import app.enums.Role;
import app.exceptions.ApiException;
import app.server.Setup;
import app.services.DeliveryAssignmentService;
import app.services.FeatureFlagService;
import app.services.MailService;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.javalin.Javalin;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;

import static io.javalin.apibuilder.ApiBuilder.path;
import static org.junit.jupiter.api.Assertions.*;

class DeliveryStatusControllerTest {
    private static final HttpClient CLIENT = HttpClient.newHttpClient();
    private static final ObjectMapper JSON = new ObjectMapper();
    private EntityManagerFactory emf;
    private EntityManager em;
    private Javalin app;
    private final AtomicBoolean enabled = new AtomicBoolean(true);
    private final AtomicBoolean bonusEnabled = new AtomicBoolean(true);
    private UUID orderId;
    private UUID ownerId;
    private UUID otherId;

    @BeforeEach
    void setUp() {
        System.setProperty(MailService.MAIL_DISABLED_PROPERTY, "true");
        emf = TestHibernateConfig.getTestEmf();
        em = emf.createEntityManager();
        DeliveryAssignmentService service = new DeliveryAssignmentService(em);
        em.getTransaction().begin();
        User customer = user();
        User restaurantOwner = user();
        User driver = user();
        User other = user();
        em.persist(DeliveryAgent.builder().user(driver).build());
        em.persist(DeliveryAgent.builder().user(other).build());
        Restaurant restaurant = Restaurant.builder().name("Test Pizza").owner(restaurantOwner).build();
        em.persist(restaurant);
        Order order = Order.builder().customer(customer).restaurant(restaurant)
                .status(OrderStatus.READY_FOR_PICKUP).build();
        em.persist(order);
        em.getTransaction().commit();
        orderId = order.getId();
        ownerId = driver.getId();
        otherId = other.getId();
        service.accept(orderId, ownerId);

        FeatureFlagService flags = new FeatureFlagService(key -> {
            if (FeatureFlag.DELIVERY_OVERVIEW.getPropertyName().equals(key)) return Boolean.toString(enabled.get());
            if (FeatureFlag.DELIVERY_BONUS.getPropertyName().equals(key)) return Boolean.toString(bonusEnabled.get());
            return "false";
        });
        app = Javalin.create(Setup::configuration).beforeMatched(ctx -> {
            ctx.header("X-Test-Delivery-Role", Boolean.toString(ctx.routeRoles().contains(Role.DELIVERY_AGENT)));
            String identity = ctx.header("X-Test-User");
            if (identity != null) ctx.attribute("user", UserDTO.builder().id(UUID.fromString(identity)).build());
        }).start(0);
        app.exception(ApiException.class, (error, ctx) -> ctx.result(error.getMessage()).status(error.getStatus()));
        app.unsafeConfig().router.apiBuilder(() -> path("/api", () ->
                DeliveryAssignmentController.registerRoutes(service, flags).addEndpoints()));
    }

    private User user() {
        User user = User.builder().email(UUID.randomUUID() + "@test.dk").build();
        em.persist(user);
        return user;
    }

    @AfterEach
    void tearDown() {
        System.clearProperty(MailService.MAIL_DISABLED_PROPERTY);
        if (app != null) app.stop();
        if (em != null && em.isOpen()) {
            if (em.getTransaction().isActive()) em.getTransaction().rollback();
            em.close();
        }
        if (emf != null && emf.isOpen()) emf.close();
    }

    private HttpResponse<String> post(String id, String action, UUID userId) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create("http://localhost:" + app.port()
                + "/api/deliveries/" + id + "/" + action)).POST(HttpRequest.BodyPublishers.noBody());
        if (userId != null) request.header("X-Test-User", userId.toString());
        HttpResponse<String> response = CLIENT.send(request.build(), HttpResponse.BodyHandlers.ofString());
        assertEquals("true", response.headers().firstValue("X-Test-Delivery-Role").orElse("false"));
        return response;
    }

    private HttpResponse<String> putEstimate(String id, String body, UUID userId) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create("http://localhost:" + app.port()
                + "/api/deliveries/" + id + "/estimate"))
                .header("Content-Type", "application/json")
                .PUT(HttpRequest.BodyPublishers.ofString(body));
        if (userId != null) request.header("X-Test-User", userId.toString());
        HttpResponse<String> response = CLIENT.send(request.build(), HttpResponse.BodyHandlers.ofString());
        assertEquals("true", response.headers().firstValue("X-Test-Delivery-Role").orElse("false"));
        return response;
    }

    private HttpResponse<String> getBonuses(String query, UUID userId) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create("http://localhost:" + app.port()
                + "/api/deliveries/bonuses" + query)).GET();
        if (userId != null) request.header("X-Test-User", userId.toString());
        HttpResponse<String> response = CLIENT.send(request.build(), HttpResponse.BodyHandlers.ofString());
        assertEquals("true", response.headers().firstValue("X-Test-Delivery-Role").orElse("false"));
        return response;
    }

    private static final String ESTIMATE = "{\"minutesToPickup\":10,\"minutesToDeliver\":25}";

    private void expectError(HttpResponse<String> response, int code, Notifications message) {
        assertEquals(code, response.statusCode());
        assertEquals(message.getDisplayName(), response.body());
    }

    private OrderStatus persistedOrderStatus() {
        try (EntityManager reader = emf.createEntityManager()) {
            return reader.find(Order.class, orderId).getStatus();
        }
    }

    @Test
    void bothRoutesRejectMissingIdentityAndMalformedId() throws Exception {
        for (String action : new String[]{"start", "pickup", "deliver"}) {
            expectError(post(orderId.toString(), action, null), 401, Notifications.LOGIN_REQUIRED);
            expectError(post("not-a-uuid", action, ownerId), 400, Notifications.ORDER_ID_INVALID);
        }
        assertEquals(OrderStatus.READY_FOR_PICKUP, persistedOrderStatus());
    }

    @Test
    void featureFlagBlocksBothRoutesEvenForAssignedAgent() throws Exception {
        enabled.set(false);
        for (String action : new String[]{"start", "pickup", "deliver"}) {
            expectError(post(orderId.toString(), action, ownerId), 404, Notifications.DELIVERY_FEATURE_DISABLED);
        }
        assertEquals(OrderStatus.READY_FOR_PICKUP, persistedOrderStatus());
    }

    @Test
    void routesEnforceOwnershipAndTransitionOrderAndReturnUpdatedStatus() throws Exception {
        String id = orderId.toString();
        expectError(post(id, "pickup", otherId), 403, Notifications.DELIVERY_NOT_OWNED);
        expectError(post(id, "deliver", ownerId), 409, Notifications.DELIVERY_STATUS_INVALID);
        assertEquals(OrderStatus.READY_FOR_PICKUP, persistedOrderStatus());

        expectError(post(id, "pickup", ownerId), 409, Notifications.DELIVERY_STATUS_INVALID);
        expectError(post(id, "start", otherId), 403, Notifications.DELIVERY_NOT_OWNED);
        assertEquals(OrderStatus.READY_FOR_PICKUP, persistedOrderStatus());

        HttpResponse<String> start = post(id, "start", ownerId);
        assertEquals(200, start.statusCode());
        var started = JSON.readTree(start.body()).get("data");
        assertEquals(id, started.get("orderId").asText());
        assertEquals("READY_FOR_PICKUP", started.get("orderStatus").asText());
        assertEquals("EN_ROUTE_TO_PICKUP", started.get("deliveryStatus").asText());
        expectError(post(id, "start", ownerId), 409, Notifications.DELIVERY_STATUS_INVALID);
        expectError(post(id, "deliver", ownerId), 409, Notifications.DELIVERY_STATUS_INVALID);
        assertEquals(OrderStatus.READY_FOR_PICKUP, persistedOrderStatus());

        HttpResponse<String> pickup = post(id, "pickup", ownerId);
        assertEquals(200, pickup.statusCode());
        var pickedUp = JSON.readTree(pickup.body()).get("data");
        assertEquals(id, pickedUp.get("orderId").asText());
        assertEquals("OUT_FOR_DELIVERY", pickedUp.get("orderStatus").asText());
        assertEquals("PICKED_UP", pickedUp.get("deliveryStatus").asText());
        expectError(post(id, "deliver", otherId), 403, Notifications.DELIVERY_NOT_OWNED);
        assertEquals(OrderStatus.OUT_FOR_DELIVERY, persistedOrderStatus());

        HttpResponse<String> completion = post(id, "deliver", ownerId);
        assertEquals(200, completion.statusCode());
        var delivered = JSON.readTree(completion.body()).get("data");
        assertEquals(id, delivered.get("orderId").asText());
        assertEquals("DELIVERED", delivered.get("orderStatus").asText());
        assertEquals("DELIVERED", delivered.get("deliveryStatus").asText());
        expectError(post(id, "deliver", ownerId), 409, Notifications.DELIVERY_STATUS_INVALID);
        assertEquals(OrderStatus.DELIVERED, persistedOrderStatus());
    }

    @Test
    void estimateRouteRejectsMissingIdentityMalformedIdAndMissingFeature() throws Exception {
        expectError(putEstimate(orderId.toString(), ESTIMATE, null), 401, Notifications.LOGIN_REQUIRED);
        expectError(putEstimate("not-a-uuid", ESTIMATE, ownerId), 400, Notifications.ORDER_ID_INVALID);
        enabled.set(false);
        expectError(putEstimate(orderId.toString(), ESTIMATE, ownerId), 404, Notifications.DELIVERY_FEATURE_DISABLED);
    }

    @Test
    void estimateRouteEnforcesOwnershipAndValidatesTheMinutes() throws Exception {
        String id = orderId.toString();
        expectError(putEstimate(id, ESTIMATE, otherId), 403, Notifications.DELIVERY_NOT_OWNED);
        expectError(putEstimate(id, "{\"minutesToPickup\":0,\"minutesToDeliver\":25}", ownerId), 400, Notifications.DELIVERY_ESTIMATE_INVALID);
        expectError(putEstimate(id, "{\"minutesToPickup\":10}", ownerId), 400, Notifications.DELIVERY_ESTIMATE_INVALID);
        expectError(putEstimate(id, "{\"minutesToPickup\":10,\"minutesToDeliver\":241}", ownerId), 400, Notifications.DELIVERY_ESTIMATE_INVALID);
    }

    @Test
    void estimateRouteSavesTheMinutesAndReturnsThem() throws Exception {
        HttpResponse<String> response = putEstimate(orderId.toString(), ESTIMATE, ownerId);

        assertEquals(200, response.statusCode());
        var data = JSON.readTree(response.body()).get("data");
        assertEquals(orderId.toString(), data.get("orderId").asText());
        assertEquals(10, data.get("minutesToPickup").asInt());
        assertEquals(25, data.get("minutesToDeliver").asInt());
        assertEquals("ASSIGNED", data.get("deliveryStatus").asText());
        assertEquals(OrderStatus.READY_FOR_PICKUP, persistedOrderStatus());
    }

    @Test
    void bonusRouteRejectsMissingIdentityABadMonthAndTheFlagBeingOff() throws Exception {
        expectError(getBonuses("", null), 401, Notifications.LOGIN_REQUIRED);
        expectError(getBonuses("?month=november", ownerId), 400, Notifications.BONUS_MONTH_INVALID);
        bonusEnabled.set(false);
        expectError(getBonuses("", ownerId), 404, Notifications.DELIVERY_FEATURE_DISABLED);
    }

    @Test
    void bonusRouteReturnsTheBonusesAndTotalOfTheChosenMonth() throws Exception {
        String id = orderId.toString();
        post(id, "start", ownerId);
        post(id, "pickup", ownerId);
        post(id, "deliver", ownerId);

        HttpResponse<String> response = getBonuses("", ownerId);
        assertEquals(200, response.statusCode());
        var data = JSON.readTree(response.body()).get("data");
        assertEquals(java.time.YearMonth.now().toString(), data.get("month").asText());
        assertEquals(1, data.get("bonuses").size());
        var bonus = data.get("bonuses").get(0);
        assertEquals(id, bonus.get("orderId").asText());
        assertEquals(id.substring(0, 8).toUpperCase(), bonus.get("orderNumber").asText());
        assertTrue(bonus.hasNonNull("deliveredAt"));
        assertTrue(bonus.has("amount"));
        assertEquals("ORDER_SHARE", bonus.get("reason").asText());
        assertTrue(data.has("total"));

        HttpResponse<String> lastMonth = getBonuses("?month=" + java.time.YearMonth.now().minusMonths(1), ownerId);
        assertEquals(200, lastMonth.statusCode());
        assertEquals(0, JSON.readTree(lastMonth.body()).get("data").get("bonuses").size());
    }
}
