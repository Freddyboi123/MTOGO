package app.controllers;

import app.configs.TestHibernateConfig;
import app.daos.FeedbackDAO;
import app.daos.OrderDAO;
import app.dtos.UserDTO;
import app.entities.Order;
import app.entities.Restaurant;
import app.entities.User;
import app.enums.FeatureFlag;
import app.enums.Notifications;
import app.enums.OrderStatus;
import app.enums.Role;
import app.exceptions.ApiException;
import app.server.Setup;
import app.services.DeliveryAssignmentService;
import app.services.FeatureFlagService;
import app.services.FeedbackService;
import com.fasterxml.jackson.databind.JsonNode;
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
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;

import static io.javalin.apibuilder.ApiBuilder.path;
import static org.junit.jupiter.api.Assertions.*;

class FeedbackControllerTest {

    private static final HttpClient CLIENT = HttpClient.newHttpClient();
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final String BODY = "{\"foodRating\":5,\"overallRating\":4,\"agentRating\":3,\"comment\":\"Great\"}";

    private EntityManagerFactory emf;
    private EntityManager em;
    private Javalin app;
    private FeedbackDAO feedbackDAO;
    private final AtomicBoolean enabled = new AtomicBoolean(true);
    private UUID customerId;
    private UUID orderId;
    private UUID restaurantId;

    // ________________________________________________________

    @BeforeEach
    void setUp() {
        emf = TestHibernateConfig.getTestEmf();
        em = emf.createEntityManager();
        feedbackDAO = new FeedbackDAO(em);
        FeedbackService service = new FeedbackService(feedbackDAO, new OrderDAO(em), new DeliveryAssignmentService(em));

        em.getTransaction().begin();
        User customer = User.builder().email(UUID.randomUUID() + "@test.dk").build();
        User owner = User.builder().email(UUID.randomUUID() + "@test.dk").build();
        em.persist(customer);
        em.persist(owner);
        Restaurant restaurant = Restaurant.builder().name("Test Pizza").owner(owner).build();
        em.persist(restaurant);
        Order order = Order.builder().customer(customer).restaurant(restaurant).status(OrderStatus.DELIVERED).build();
        em.persist(order);
        em.getTransaction().commit();
        customerId = customer.getId();
        orderId = order.getId();
        restaurantId = restaurant.getId();

        FeatureFlagService flags = new FeatureFlagService(key ->
            FeatureFlag.RATINGS.getPropertyName().equals(key) && enabled.get() ? "true" : "false");

        app = Javalin.create(Setup::configuration).beforeMatched(ctx -> {
            ctx.header("X-Test-Customer-Role", Boolean.toString(ctx.routeRoles().contains(Role.CUSTOMER)));
            ctx.attribute("user", UserDTO.builder().id(customerId).build());
        }).start(0);
        app.exception(ApiException.class, (error, ctx) -> ctx.result(error.getMessage()).status(error.getStatus()));
        app.unsafeConfig().router.apiBuilder(() -> path("/api", () ->
            FeedbackController.registerRoutes(service, flags).addEndpoints()));
    }

    // ________________________________________________________

    @AfterEach
    void tearDown() {
        if (app != null) app.stop();
        if (em != null && em.isOpen()) {
            if (em.getTransaction().isActive()) em.getTransaction().rollback();
            em.close();
        }
        if (emf != null && emf.isOpen()) emf.close();
    }

    // ________________________________________________________

    private HttpResponse<String> rate(String orderPath, String body) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + app.port() + "/api/orders/" + orderPath + "/feedback"))
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(body))
            .build();
        return CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
    }

    // ________________________________________________________

    @Test
    void theRouteIsOnlyForCustomers() throws Exception {
        HttpResponse<String> response = rate(orderId.toString(), BODY);

        assertEquals("true", response.headers().firstValue("X-Test-Customer-Role").orElse(null));
    }

    // ________________________________________________________

    @Test
    void ratingADeliveredOrderReturns201WithTheRatings() throws Exception {
        HttpResponse<String> response = rate(orderId.toString(), BODY);

        assertEquals(201, response.statusCode());
        JsonNode data = JSON.readTree(response.body()).get("data");
        assertEquals(orderId.toString(), data.get("orderId").asText());
        assertEquals(5, data.get("foodRating").asInt());
        assertEquals(4, data.get("overallRating").asInt());
        assertEquals(3, data.get("agentRating").asInt());
        assertEquals("Great", data.get("comment").asText());
        assertEquals(1, feedbackDAO.count());
    }

    // ________________________________________________________

    @Test
    void aCommentWithHtmlAndSqlIsReturnedAsPlainJsonText() throws Exception {
        String comment = "<script>alert('xss')</script>'); DROP TABLE feedback; --";
        String body = JSON.writeValueAsString(Map.of(
            "foodRating", 5, "overallRating", 4, "agentRating", 3, "comment", comment));

        HttpResponse<String> response = rate(orderId.toString(), body);

        assertEquals(201, response.statusCode());
        assertTrue(response.headers().firstValue("Content-Type").orElse("").startsWith("application/json"));
        assertEquals(comment, JSON.readTree(response.body()).get("data").get("comment").asText());
        assertEquals(1, feedbackDAO.count());
        em.clear();
        assertEquals(comment, feedbackDAO.getAll().getFirst().getComment());
    }

    // ________________________________________________________

    @Test
    void ratingTheSameOrderTwiceReturns409() throws Exception {
        assertEquals(201, rate(orderId.toString(), BODY).statusCode());

        HttpResponse<String> second = rate(orderId.toString(), BODY);

        assertEquals(409, second.statusCode());
        assertEquals(Notifications.FEEDBACK_ALREADY_GIVEN.getDisplayName(), second.body());
        assertEquals(1, feedbackDAO.count());
    }

    // ________________________________________________________

    @Test
    void aDecimalRatingIsRejected() throws Exception {
        HttpResponse<String> response = rate(orderId.toString(), "{\"foodRating\":4.5,\"overallRating\":4,\"agentRating\":3}");

        assertEquals(400, response.statusCode());
        assertEquals(0, feedbackDAO.count());
    }

    // ________________________________________________________

    @Test
    void anInvalidOrderIdReturns400() throws Exception {
        HttpResponse<String> response = rate("not-a-uuid", BODY);

        assertEquals(400, response.statusCode());
        assertEquals(Notifications.ORDER_ID_INVALID.getDisplayName(), response.body());
    }

    // ________________________________________________________

    @Test
    void theRouteReturns404AndSavesNothingWhenTheFlagIsOff() throws Exception {
        enabled.set(false);

        HttpResponse<String> response = rate(orderId.toString(), BODY);

        assertEquals(404, response.statusCode());
        assertEquals(Notifications.RATINGS_FEATURE_DISABLED.getDisplayName(), response.body());
        assertEquals(0, feedbackDAO.count());
    }

    // ________________________________________________________

    private HttpResponse<String> get(String path) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + app.port() + "/api" + path)).GET().build();
        return CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
    }

    // ________________________________________________________

    @Test
    void theRatingRoutesAreOpenToAnyone() throws Exception {
        assertEquals("false", get("/restaurants/ratings").headers().firstValue("X-Test-Customer-Role").orElse(null));
        assertEquals("false", get("/restaurant/" + restaurantId + "/ratings").headers().firstValue("X-Test-Customer-Role").orElse(null));
    }

    // ________________________________________________________

    @Test
    void theRatingListReturnsTheAveragesOfEachRatedRestaurant() throws Exception {
        rate(orderId.toString(), BODY);

        HttpResponse<String> response = get("/restaurants/ratings");

        assertEquals(200, response.statusCode());
        JsonNode data = JSON.readTree(response.body()).get("data");
        assertEquals(1, data.size());
        assertEquals(restaurantId.toString(), data.get(0).get("restaurantId").asText());
        assertEquals(1, data.get(0).get("ratingCount").asInt());
        assertEquals(4.0, data.get(0).get("averageOverallRating").asDouble());
    }

    // ________________________________________________________

    @Test
    void theRestaurantRatingReturnsTheAveragesAndTheComments() throws Exception {
        rate(orderId.toString(), BODY);

        HttpResponse<String> response = get("/restaurant/" + restaurantId + "/ratings");

        assertEquals(200, response.statusCode());
        JsonNode data = JSON.readTree(response.body()).get("data");
        assertEquals(1, data.get("ratingCount").asInt());
        assertEquals(5.0, data.get("averageFoodRating").asDouble());
        assertEquals(4.0, data.get("averageOverallRating").asDouble());
        assertEquals(3.0, data.get("averageAgentRating").asDouble());
        assertEquals("Great", data.get("latestComments").get(0).get("comment").asText());
        assertTrue(data.get("latestComments").get(0).get("orderId").isNull());
    }

    // ________________________________________________________

    @Test
    void anInvalidRestaurantIdForTheRatingsReturns400() throws Exception {
        HttpResponse<String> response = get("/restaurant/not-a-uuid/ratings");

        assertEquals(400, response.statusCode());
        assertEquals(Notifications.RESTAURANT_NOT_FOUND.getDisplayName(), response.body());
    }

    // ________________________________________________________

    @Test
    void theRatingRoutesReturn404WhenTheFlagIsOff() throws Exception {
        enabled.set(false);

        assertEquals(404, get("/restaurants/ratings").statusCode());
        assertEquals(404, get("/restaurant/" + restaurantId + "/ratings").statusCode());
    }
}
