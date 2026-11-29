package app.services;

import app.daos.FeedbackDAO;
import app.daos.OrderDAO;
import app.dtos.FeedbackDTO;
import app.entities.Feedback;
import app.entities.Order;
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

    private final FeedbackDAO feedbackDAO;
    private final OrderDAO orderDAO;
    private final FeedbackMapper feedbackMapper = new FeedbackMapper();

    // ________________________________________________________

    public FeedbackService() {
        this(new FeedbackDAO(Setup.em), new OrderDAO(Setup.em));
    }

    // ________________________________________________________

    public FeedbackService(FeedbackDAO feedbackDAO, OrderDAO orderDAO) {
        this.feedbackDAO = feedbackDAO;
        this.orderDAO = orderDAO;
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

        return feedbackDAO.create(feedback);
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
