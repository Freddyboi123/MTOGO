package app.server;

import app.configs.RequestScopedEntityManager;
import app.enums.Notifications;
import app.enums.Role;
import app.exceptions.ApiException;
import app.services.MessageService;
import app.security.AccessService;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import io.javalin.Javalin;
import io.javalin.config.JavalinConfig;
import io.javalin.json.JavalinJackson;
import io.micrometer.core.instrument.Timer;
import io.micrometer.core.instrument.binder.jvm.JvmGcMetrics;
import io.micrometer.core.instrument.binder.jvm.JvmMemoryMetrics;
import io.micrometer.core.instrument.binder.jvm.JvmThreadMetrics;
import io.micrometer.core.instrument.binder.system.ProcessorMetrics;
import io.micrometer.core.instrument.binder.system.UptimeMetrics;
import io.micrometer.prometheusmetrics.PrometheusConfig;
import io.micrometer.prometheusmetrics.PrometheusMeterRegistry;
import jakarta.persistence.EntityManager;
import lombok.AccessLevel;
import lombok.Getter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.concurrent.TimeUnit;


@Getter
public class Setup {

    public static EntityManager em;
    public static final PrometheusMeterRegistry registry = new PrometheusMeterRegistry(PrometheusConfig.DEFAULT);
    private static final Logger logger = LoggerFactory.getLogger(Setup.class);

    private final Javalin app;
    private final AccessService accessService;
    private final MessageService messageService;

    @Getter(AccessLevel.PUBLIC)
    private final EntityManager baseEm;
    @Getter(AccessLevel.PUBLIC)
    private final RequestScopedEntityManager scopedEm;

    // ________________________________________________________

    public Setup(EntityManager em, int port) {
        this.baseEm = em;
        this.scopedEm = new RequestScopedEntityManager(em.getEntityManagerFactory());
        Setup.em = scopedEm.proxy();
        this.accessService = new AccessService();
        this.messageService = new MessageService();

        this.app = Javalin.create(Setup::configuration)
                .beforeMatched(accessService::accessHandler)
                .after(ctx -> scopedEm.release())
                .start(port);
    }

    // ________________________________________________________

    public static ObjectMapper objectMapper() {
        return new ObjectMapper()
                .registerModule(new JavaTimeModule())
                .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS)
                .disable(DeserializationFeature.ACCEPT_FLOAT_AS_INT);
    }

    // ________________________________________________________

    public static void configuration(JavalinConfig config) {
        config.showJavalinBanner = false;

        config.jsonMapper(new JavalinJackson(objectMapper(), false));

        config.bundledPlugins.enableRouteOverview("/routes", Role.ANYONE);

        config.bundledPlugins.enableCors(cors ->
                cors.addRule(rule -> {
                    rule.anyHost();
                })
        );
        config.bundledPlugins.enableHttpAllowedMethodsOnRoutes();
    }

    // ________________________________________________________

    public void initialize(){

        app.exception(ApiException.class, (e, ctx) -> ctx.result(e.getMessage()).status(e.getStatus()));

        app.exception(Exception.class, (e, ctx) -> {
            logger.error("Unhandled exception on {} {}", ctx.method(), ctx.path(), e);
            ctx.status(500).result(Notifications.SERVER_ERROR.getDisplayName());
        });

        initializeMetrics();

        app.unsafeConfig().router.apiBuilder(Routing.registerRoutes());
    }

    // ________________________________________________________

    private void initializeMetrics() {

        // JVM / system metrics
        new JvmMemoryMetrics().bindTo(registry);
        new JvmGcMetrics().bindTo(registry);
        new JvmThreadMetrics().bindTo(registry);
        new ProcessorMetrics().bindTo(registry);
        new UptimeMetrics().bindTo(registry);

        // Time every HTTP request
        app.before(ctx -> ctx.attribute("startTime", System.nanoTime()));

        app.after(ctx -> {
            Long start = ctx.attribute("startTime");
            if (start == null || ctx.path().equals("/metrics")) return;

            String route;
            try {
                route = ctx.endpointHandlerPath();   // e.g. /api/orders/{id}
            } catch (Exception e) {
                route = "unmatched";                 // 404s etc.
            }

            Timer.builder("http_server_requests")
                    .tag("method", ctx.method().name())
                    .tag("route", route)
                    .tag("status", String.valueOf(ctx.statusCode()))
                    .publishPercentileHistogram()
                    .register(registry)
                    .record(System.nanoTime() - start, TimeUnit.NANOSECONDS);
        });

        // Endpoint Prometheus scrapes (public, no token needed)
        app.get("/metrics", ctx -> ctx
                .contentType("text/plain; version=0.0.4")
                .result(registry.scrape()), Role.ANYONE);
    }

    // ________________________________________________________

    // Should it ever end? It has been added to end the session!
    public void endSession() {
        scopedEm.release();
        if (baseEm.isOpen()) baseEm.close();
        if (app != null) app.stop();
    }
}