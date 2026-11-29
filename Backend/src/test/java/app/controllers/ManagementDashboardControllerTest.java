package app.controllers;

import app.configs.TestHibernateConfig;
import app.daos.OrderDAO;
import app.enums.FeatureFlag;
import app.enums.Notifications;
import app.exceptions.ApiException;
import app.server.Setup;
import app.services.FeatureFlagService;
import app.services.ManagementDashboardService;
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
import java.util.concurrent.atomic.AtomicBoolean;

import static io.javalin.apibuilder.ApiBuilder.path;
import static org.junit.jupiter.api.Assertions.*;

class ManagementDashboardControllerTest {

    private static final HttpClient CLIENT = HttpClient.newHttpClient();

    private EntityManagerFactory emf;
    private EntityManager em;
    private Javalin app;
    private final AtomicBoolean enabled = new AtomicBoolean(true);

    // ________________________________________________________

    @BeforeEach
    void setUp() {
        emf = TestHibernateConfig.getTestEmf();
        em = emf.createEntityManager();
        FeatureFlagService flags = new FeatureFlagService(key ->
            FeatureFlag.MANAGEMENT_DASHBOARD.getPropertyName().equals(key) && enabled.get() ? "true" : "false");

        app = Javalin.create(Setup::configuration).start(0);
        app.exception(ApiException.class, (error, ctx) -> ctx.result(error.getMessage()).status(error.getStatus()));
        app.unsafeConfig().router.apiBuilder(() -> path("/api", () ->
            ManagementDashboardController.registerRoutes(new ManagementDashboardService(new OrderDAO(em)), flags).addEndpoints()));
    }

    // ________________________________________________________

    @AfterEach
    void tearDown() {
        if (app != null) app.stop();
        if (em != null && em.isOpen()) em.close();
        if (emf != null && emf.isOpen()) emf.close();
    }

    // ________________________________________________________

    private HttpResponse<String> getDashboard() throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + app.port() + "/api/management/dashboard")).GET().build();
        return CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
    }

    // ________________________________________________________

    @Test
    void theDashboardReturnsTheThreeNumbers() throws Exception {
        HttpResponse<String> response = getDashboard();

        assertEquals(200, response.statusCode());
        JsonNode data = new ObjectMapper().readTree(response.body()).get("data");
        assertTrue(data.has("openOrders"));
        assertTrue(data.has("ordersPer24Hours"));
        assertTrue(data.has("averageProcessingMinutes"));
        assertEquals(7, data.get("periodDays").asInt());
    }

    // ________________________________________________________

    @Test
    void theDashboardIsNotFoundWhileTheFlagIsOff() throws Exception {
        enabled.set(false);

        HttpResponse<String> response = getDashboard();

        assertEquals(404, response.statusCode());
        assertEquals(Notifications.MANAGEMENT_DASHBOARD_DISABLED.getDisplayName(), response.body());
    }
}
