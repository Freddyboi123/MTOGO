package app.services;

import app.daos.FeedbackDAO;
import app.daos.OrderDAO;
import app.dtos.FeedbackDTO;
import app.dtos.RestaurantRatingDTO;
import app.entities.Delivery;
import app.entities.Feedback;
import app.entities.Order;
import app.enums.DeliveryStatus;
import app.enums.Notifications;
import app.enums.OrderStatus;
import app.exceptions.ApiException;
import app.mappers.FeedbackMapper;
import app.server.Setup;
import app.utils.ErrorHandler;

import java.util.List;
import java.util.UUID;

public class FeedbackService {

    private static final int MIN_RATING = 1;
    private static final int MAX_RATING = 5;
    private static final int MAX_COMMENT_LENGTH = 255;
    private static final int LATEST_COMMENTS_LIMIT = 10;

    private final FeedbackDAO feedbackDAO;
    private final OrderDAO orderDAO;
    private final DeliveryAssignmentService deliveries;
    private final FeedbackMapper feedbackMapper = new FeedbackMapper();

    // ________________________________________________________

    public FeedbackService() {
        this(new FeedbackDAO(Setup.em), new OrderDAO(Setup.em), new DeliveryAssignmentService(Setup.em));
    }

    // ________________________________________________________

    public FeedbackService(FeedbackDAO feedbackDAO, OrderDAO orderDAO, DeliveryAssignmentService deliveries) {
        this.feedbackDAO = feedbackDAO;
        this.orderDAO = orderDAO;
        this.deliveries = deliveries;
    }

    // ________________________________________________________

    public List<Feedback> getAllFeedback() {
        return feedbackDAO.getAll();
    }

    // ________________________________________________________

    public Feedback getFeedback(UUID id) {
        return ErrorHandler.tryEntity(
            feedbackDAO.getById(id),
            Notifications.FEEDBACK_NOT_FOUND.getDisplayName()
        );
    }

    // ________________________________________________________

    public Feedback rateOrder(UUID customerId, UUID orderId, FeedbackDTO dto) {
        Order order = ErrorHandler.tryEntity(
            orderDAO.getById(orderId),
            Notifications.ORDER_NOT_FOUND.getDisplayName()
        );

        if (!order.getCustomer().getId().equals(customerId)) {
            throw new ApiException(403, Notifications.FEEDBACK_NOT_CUSTOMER.getDisplayName());
        }

        if (order.getStatus() != OrderStatus.DELIVERED) {
            throw new ApiException(400, Notifications.FEEDBACK_NOT_DELIVERED.getDisplayName());
        }

        if (order.getFeedback() != null || feedbackDAO.existsByOrderId(orderId)) {
            throw new ApiException(409, Notifications.FEEDBACK_ALREADY_GIVEN.getDisplayName());
        }

        validate(dto);

        Feedback feedback = feedbackMapper.toEntity(dto);
        order.setFeedback(feedback);
        Feedback saved = feedbackDAO.create(feedback);

        // The rating comes after the delivery, so the courier's bonus is worked out again to include the 5-star bonus.
        Delivery delivery = order.getDelivery();
        if (delivery != null && delivery.getStatus() == DeliveryStatus.DELIVERED) {
            deliveries.recalculateBonus(orderId);
        }

        return saved;
    }

    // ________________________________________________________

    public List<RestaurantRatingDTO> getRestaurantRatings() {
        return feedbackDAO.getRatingSummaries().stream()
            .map(feedbackMapper::toRatingDTO)
            .toList();
    }

    // ________________________________________________________

    // A restaurant without ratings gets a count of 0 and no averages, so the page can say it has no ratings yet
    public RestaurantRatingDTO getRestaurantRating(UUID restaurantId) {
        Object[] summary = feedbackDAO.getRatingSummary(restaurantId);

        RestaurantRatingDTO rating = summary == null
            ? RestaurantRatingDTO.builder().restaurantId(restaurantId).ratingCount(0).build()
            : feedbackMapper.toRatingDTO(summary);

        rating.setLatestComments(feedbackDAO.getLatestComments(restaurantId, LATEST_COMMENTS_LIMIT).stream()
            .map(feedbackMapper::toPublicDTO)
            .toList());

        return rating;
    }

    // ________________________________________________________

    private void validate(FeedbackDTO dto) {
        if (!isValidRating(dto.getFoodRating())
            || !isValidRating(dto.getOverallRating())
            || !isValidRating(dto.getAgentRating())) {
            throw new ApiException(400, Notifications.FEEDBACK_RATING_INVALID.getDisplayName());
        }

        if (dto.getComment() != null && dto.getComment().trim().length() > MAX_COMMENT_LENGTH) {
            throw new ApiException(400, Notifications.FEEDBACK_COMMENT_TOO_LONG.getDisplayName());
        }
    }

    // ________________________________________________________

    private boolean isValidRating(Integer rating) {
        return rating != null && rating >= MIN_RATING && rating <= MAX_RATING;
    }
}
