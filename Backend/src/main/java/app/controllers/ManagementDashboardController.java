package app.controllers;

import app.daos.OrderDAO;
import app.enums.FeatureFlag;
import app.enums.Notifications;
import app.enums.Role;
import app.exceptions.ApiException;
import app.server.Setup;
import app.services.FeatureFlagService;
import app.services.ManagementDashboardService;
import io.javalin.apibuilder.EndpointGroup;
import io.javalin.http.Context;

import java.util.Map;

import static io.javalin.apibuilder.ApiBuilder.get;

public class ManagementDashboardController {

    private final ManagementDashboardService service;
    private final FeatureFlagService featureFlags;

    // ________________________________________________________

    private ManagementDashboardController(ManagementDashboardService service, FeatureFlagService featureFlags) {
        this.service = service;
        this.featureFlags = featureFlags;
    }

    // ________________________________________________________

    public static EndpointGroup registerRoutes() {
        return registerRoutes(new ManagementDashboardService(new OrderDAO(Setup.em)), new FeatureFlagService());
    }

    // ________________________________________________________

    static EndpointGroup registerRoutes(ManagementDashboardService service, FeatureFlagService featureFlags) {
        ManagementDashboardController controller = new ManagementDashboardController(service, featureFlags);
        return () -> get("/management/dashboard", controller::dashboard, Role.OWNER);
    }

    // ________________________________________________________

    private void dashboard(Context ctx) {
        if (!featureFlags.isEnabled(FeatureFlag.MANAGEMENT_DASHBOARD)) {
            throw new ApiException(404, Notifications.MANAGEMENT_DASHBOARD_DISABLED.getDisplayName());
        }
        ctx.status(200).json(Map.of("data", service.dashboard()));
    }
}
