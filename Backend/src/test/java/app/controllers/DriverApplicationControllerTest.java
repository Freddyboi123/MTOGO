package app.controllers;

import app.enums.FeatureFlag;
import app.enums.Notifications;
import app.exceptions.ApiException;
import app.server.Setup;
import app.services.DriverApplicationService;
import app.services.FeatureFlagService;
import io.javalin.Javalin;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;

import static io.javalin.apibuilder.ApiBuilder.path;
import static org.junit.jupiter.api.Assertions.assertEquals;

class DriverApplicationControllerTest {

    private static final HttpClient CLIENT = HttpClient.newHttpClient();

    private Javalin app;

    // ________________________________________________________

    @BeforeEach
    void setUp() {
        // The flag is off, so no request may reach the service. A null service makes that visible as a 500
        FeatureFlagService flags = new FeatureFlagService(key ->
                FeatureFlag.DRIVER_APPLICATION.getPropertyName().equals(key) ? "false" : null);
        DriverApplicationService service = new DriverApplicationService(null, null, null, null);

        app = Javalin.create(Setup::configuration).start(0);
        app.exception(ApiException.class, (error, ctx) -> ctx.result(error.getMessage()).status(error.getStatus()));
        app.unsafeConfig().router.apiBuilder(() -> path("/api", () ->
                DriverApplicationController.registerRoutes(service, flags).addEndpoints()));
    }

    // ________________________________________________________

    @AfterEach
    void tearDown() {
        app.stop();
    }

    // ________________________________________________________

    @Test
    void everyDriverApplicationRouteIsNotFoundWhenTheFlagIsOff() throws Exception {
        String id = UUID.randomUUID().toString();
        String body = "{}";

        expectNotFound(request("/driver-applications").POST(HttpRequest.BodyPublishers.ofString(body)));
        expectNotFound(request("/driver-applications").GET());
        expectNotFound(request("/driver-application/" + id).GET());
        expectNotFound(request("/my-driver-applications").GET());
        expectNotFound(request("/driver-application/" + id).PUT(HttpRequest.BodyPublishers.ofString(body)));
        expectNotFound(request("/driver-application/" + id + "/decision").PUT(HttpRequest.BodyPublishers.ofString(body)));
    }

    // ________________________________________________________

    private HttpRequest.Builder request(String route) {
        return HttpRequest.newBuilder(URI.create("http://localhost:" + app.port() + "/api" + route))
                .header("Content-Type", "application/json");
    }

    // ________________________________________________________

    private void expectNotFound(HttpRequest.Builder request) throws Exception {
        HttpResponse<String> response = CLIENT.send(request.build(), HttpResponse.BodyHandlers.ofString());
        assertEquals(404, response.statusCode(), request.build().uri().toString());
        assertEquals(Notifications.DRIVER_APPLICATION_FEATURE_DISABLED.getDisplayName(), response.body());
    }
}
