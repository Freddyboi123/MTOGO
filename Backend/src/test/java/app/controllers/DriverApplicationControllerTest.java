package app.controllers;

import app.configs.TestHibernateConfig;
import app.daos.BannedEmailDAO;
import app.daos.DeliveryAgentDAO;
import app.daos.DriverApplicationDAO;
import app.daos.UserDAO;
import app.dtos.UserDTO;
import app.entities.User;
import app.enums.FeatureFlag;
import app.enums.Notifications;
import app.exceptions.ApiException;
import app.server.Setup;
import app.services.AdminService;
import app.services.DriverApplicationService;
import app.services.FeatureFlagService;
import app.services.MailService;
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

class DriverApplicationControllerTest {

    private static final HttpClient CLIENT = HttpClient.newHttpClient();
    private static final String BODY = "{\"weeklyHours\":10}";

    private EntityManagerFactory emf;
    private EntityManager em;
    private Javalin app;
    private DriverApplicationDAO applicationDAO;
    private final AtomicBoolean enabled = new AtomicBoolean(true);
    private UUID userId;

    // ________________________________________________________

    @BeforeEach
    void setUp() {
        emf = TestHibernateConfig.getTestEmf();
        em = emf.createEntityManager();
        applicationDAO = new DriverApplicationDAO(em);

        em.getTransaction().begin();
        User user = User.builder().email(UUID.randomUUID() + "@test.dk").build();
        em.persist(user);
        em.getTransaction().commit();
        userId = user.getId();

        DriverApplicationService applicationService = new DriverApplicationService(
            applicationDAO, new DeliveryAgentDAO(em), new UserDAO(em), new BannedEmailDAO(em));
        AdminService adminService = new AdminService(em, new MailService());
        FeatureFlagService flags = new FeatureFlagService(key ->
            FeatureFlag.DRIVER_APPLICATION.getPropertyName().equals(key) && enabled.get() ? "true" : "false");

        app = Javalin.create(Setup::configuration).beforeMatched(ctx ->
            ctx.attribute("user", UserDTO.builder().id(userId).build())
        ).start(0);
        app.exception(ApiException.class, (error, ctx) -> ctx.result(error.getMessage()).status(error.getStatus()));
        app.unsafeConfig().router.apiBuilder(() -> path("/api", () -> {
            DriverApplicationController.registerRoutes(applicationService, flags).addEndpoints();
            AdminController.registerRoutes(adminService, flags).addEndpoints();
        }));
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

    private HttpResponse<String> send(String method, String route, String body) throws Exception {
        HttpRequest.BodyPublisher publisher = body == null
            ? HttpRequest.BodyPublishers.noBody()
            : HttpRequest.BodyPublishers.ofString(body);
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + app.port() + "/api" + route))
            .header("Content-Type", "application/json")
            .method(method, publisher)
            .build();
        return CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
    }

    // ________________________________________________________

    private void expectNotFound(HttpResponse<String> response) {
        assertEquals(404, response.statusCode());
        assertEquals(Notifications.DRIVER_APPLICATION_FEATURE_DISABLED.getDisplayName(), response.body());
    }

    // ________________________________________________________

    @Test
    void everyDriverApplicationRouteReturns404WhenTheFlagIsOff() throws Exception {
        enabled.set(false);
        String id = UUID.randomUUID().toString();

        expectNotFound(send("POST", "/driver-applications", BODY));
        expectNotFound(send("GET", "/driver-applications", null));
        expectNotFound(send("GET", "/driver-application/" + id, null));
        expectNotFound(send("GET", "/my-driver-applications", null));
        expectNotFound(send("PUT", "/driver-application/" + id, BODY));
        expectNotFound(send("PUT", "/driver-application/" + id + "/decision", "{\"status\":\"APPROVED\"}"));
        expectNotFound(send("GET", "/admin/courier-applications", null));
    }

    // ________________________________________________________

    @Test
    void submittingWhenTheFlagIsOffSavesNothing() throws Exception {
        enabled.set(false);

        expectNotFound(send("POST", "/driver-applications", BODY));

        assertTrue(applicationDAO.getByApplicantId(userId).isEmpty());
    }

    // ________________________________________________________

    @Test
    void routesAnswerNormallyWhenTheFlagIsOn() throws Exception {
        assertEquals(200, send("GET", "/my-driver-applications", null).statusCode());
        assertEquals(200, send("GET", "/admin/courier-applications", null).statusCode());

        HttpResponse<String> missing = send("GET", "/driver-application/" + UUID.randomUUID(), null);
        assertEquals(404, missing.statusCode());
        assertEquals(Notifications.APPLICATION_NOT_FOUND.getDisplayName(), missing.body());
    }
}
