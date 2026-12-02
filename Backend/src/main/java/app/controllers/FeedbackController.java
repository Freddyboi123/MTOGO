package app.controllers;

import app.controllers.generic.BaseController;
import app.dtos.FeedbackDTO;
import app.dtos.RestaurantRatingDTO;
import app.dtos.UserDTO;
import app.entities.Feedback;
import app.enums.FeatureFlag;
import app.enums.Notifications;
import app.enums.Role;
import app.exceptions.ApiException;
import app.mappers.FeedbackMapper;
import app.services.FeatureFlagService;
import app.services.FeedbackService;
import app.utils.ErrorHandler;
import io.javalin.apibuilder.EndpointGroup;
import io.javalin.http.Context;
import io.javalin.http.Handler;

import java.util.List;
import java.util.UUID;

import static io.javalin.apibuilder.ApiBuilder.get;
import static io.javalin.apibuilder.ApiBuilder.post;

public class FeedbackController extends BaseController<Feedback, FeedbackDTO> {

    private final FeedbackService feedbackService;
    private final FeatureFlagService featureFlags;

    // ________________________________________________________

    FeedbackController(FeedbackService feedbackService, FeatureFlagService featureFlags) {
        super(Feedback.class, new FeedbackMapper());
        this.feedbackService = feedbackService;
        this.featureFlags = featureFlags;
    }

    // ________________________________________________________

    public static EndpointGroup registerRoutes() {
        return registerRoutes(new FeedbackService(), new FeatureFlagService());
    }

    // ________________________________________________________

    static EndpointGroup registerRoutes(FeedbackService feedbackService, FeatureFlagService featureFlags) {
        FeedbackController controller = new FeedbackController(feedbackService, featureFlags);
        return () -> {
            post("/orders/{id}/feedback", controller.whenEnabled(controller::rateOrder), Role.CUSTOMER);
            get("/restaurants/ratings", controller.whenEnabled(controller::getRestaurantRatings), Role.ANYONE);
            get("/restaurant/{id}/ratings", controller.whenEnabled(controller::getRestaurantRating), Role.ANYONE);
        };
    }

    // ________________________________________________________

    // When the flag is off the routes answer 404, as if they did not exist
    private Handler whenEnabled(Handler handler) {
        return ctx -> {
            if (!featureFlags.isEnabled(FeatureFlag.RATINGS)) {
                throw new ApiException(404, Notifications.RATINGS_FEATURE_DISABLED.getDisplayName());
            }
            handler.handle(ctx);
        };
    }

    // ________________________________________________________

    @Override
    protected List<Feedback> getAllEntities() {
        return feedbackService.getAllFeedback();
    }

    // ________________________________________________________

    @Override
    protected Feedback getEntityById(UUID id) {
        return feedbackService.getFeedback(id);
    }

    // ________________________________________________________

    private void rateOrder(Context ctx) {
        UserDTO user = getUser(ctx);
        UUID orderId = ErrorHandler.tryParseUUID(ctx.pathParam("id"), Notifications.ORDER_ID_INVALID.getDisplayName());
        FeedbackDTO body = ErrorHandler.tryBody(ctx, FeedbackDTO.class, Notifications.BODY_EMPTY.getDisplayName());

        Feedback feedback = feedbackService.rateOrder(user.getId(), orderId, body);

        String message = messageService.buildMessage(Notifications.FEEDBACK_SAVED, feedback.getOrder().getRestaurant().getName());
        respond(ctx, 201, message, mapper.toDTO(feedback));
    }

    // ________________________________________________________

    private void getRestaurantRatings(Context ctx) {
        List<RestaurantRatingDTO> ratings = feedbackService.getRestaurantRatings();

        respond(ctx, 200, messageService.buildMessage(Notifications.RATINGS_FETCHED), ratings);
    }

    // ________________________________________________________

    private void getRestaurantRating(Context ctx) {
        UUID restaurantId = ErrorHandler.tryParseUUID(ctx.pathParam("id"), Notifications.RESTAURANT_NOT_FOUND.getDisplayName());

        RestaurantRatingDTO rating = feedbackService.getRestaurantRating(restaurantId);

        respond(ctx, 200, messageService.buildMessage(Notifications.RATINGS_FETCHED), rating);
    }
}
