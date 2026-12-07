package app.services;

import app.configs.TestHibernateConfig;
import app.daos.FeedbackDAO;
import app.daos.OrderDAO;
import app.dtos.FeedbackDTO;
import app.dtos.RestaurantRatingDTO;
import app.entities.Delivery;
import app.entities.DeliveryAgent;
import app.entities.Feedback;
import app.entities.Order;
import app.entities.Restaurant;
import app.entities.User;
import app.enums.DeliveryStatus;
import app.enums.Notifications;
import app.enums.OrderStatus;
import app.exceptions.ApiException;
import app.mappers.OrderMapper;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.*;

class FeedbackServiceTest {

    private EntityManagerFactory emf;
    private EntityManager em;
    private FeedbackDAO feedbackDAO;
    private OrderDAO orderDAO;
    private FeedbackService feedbackService;
    private User customer;
    private Restaurant restaurant;
    private DeliveryAgent agent;

    // ________________________________________________________

    @BeforeEach
    void setUp() {
        emf = TestHibernateConfig.getTestEmf();
        em = emf.createEntityManager();
        feedbackDAO = new FeedbackDAO(em);
        orderDAO = new OrderDAO(em);
        feedbackService = new FeedbackService(feedbackDAO, orderDAO, new DeliveryAssignmentService(em));

        em.getTransaction().begin();
        customer = createUser();
        User owner = createUser();
        restaurant = Restaurant.builder().name("Test Pizza").owner(owner).build();
        em.persist(restaurant);
        agent = DeliveryAgent.builder().user(createUser()).build();
        em.persist(agent);
        em.getTransaction().commit();
    }

    // ________________________________________________________

    @AfterEach
    void tearDown() {
        if (em != null && em.isOpen()) {
            if (em.getTransaction().isActive()) em.getTransaction().rollback();
            em.close();
        }
        if (emf != null && emf.isOpen()) emf.close();
    }

    // ________________________________________________________

    private User createUser() {
        User user = User.builder().email(UUID.randomUUID() + "@test.dk").build();
        em.persist(user);
        return user;
    }

    // ________________________________________________________

    private Order createOrder(OrderStatus status) {
        Order order = Order.builder()
            .customer(customer)
            .restaurant(restaurant)
            .status(status)
            .build();
        order.setDelivery(Delivery.builder().agent(agent).status(DeliveryStatus.DELIVERED).build());
        return orderDAO.create(order);
    }

    // ________________________________________________________

    private FeedbackDTO ratings(Integer food, Integer overall, Integer agentRating) {
        return FeedbackDTO.builder()
            .foodRating(food)
            .overallRating(overall)
            .agentRating(agentRating)
            .build();
    }

    // ________________________________________________________

    private void expectError(int status, Notifications notification, Runnable action) {
        ApiException error = assertThrows(ApiException.class, action::run);
        assertEquals(status, error.getStatus());
        assertEquals(notification.getDisplayName(), error.getMessage());
    }

    // ________________________________________________________

    @Test
    void customerCanRateFoodOverallExperienceAndAgentOfADeliveredOrder() {
        Order order = createOrder(OrderStatus.DELIVERED);
        FeedbackDTO dto = ratings(5, 4, 3);
        dto.setComment("  Hot and fast  ");

        Feedback feedback = feedbackService.rateOrder(customer.getId(), order.getId(), dto);

        em.clear();
        Feedback saved = feedbackDAO.getById(feedback.getId());
        assertEquals(order.getId(), saved.getOrder().getId());
        assertEquals(5, saved.getFoodRating());
        assertEquals(4, saved.getOverallRating());
        assertEquals(3, saved.getAgentRating());
        assertEquals("Hot and fast", saved.getComment());
        assertNotNull(saved.getCreatedAt());
    }

    // ________________________________________________________

    @Test
    void theRatingIsShownOnTheOrderAfterwards() {
        Order order = createOrder(OrderStatus.DELIVERED);
        feedbackService.rateOrder(customer.getId(), order.getId(), ratings(2, 3, 4));

        em.clear();
        var dto = new OrderMapper().toDTO(orderDAO.getById(order.getId()));

        assertNotNull(dto.getFeedback());
        assertEquals(2, dto.getFeedback().getFoodRating());
        assertEquals(3, dto.getFeedback().getOverallRating());
        assertEquals(4, dto.getFeedback().getAgentRating());
    }

    // ________________________________________________________

    @Test
    void anUnratedOrderHasNoFeedback() {
        Order order = createOrder(OrderStatus.DELIVERED);

        em.clear();
        assertNull(new OrderMapper().toDTO(orderDAO.getById(order.getId())).getFeedback());
    }

    // ________________________________________________________

    @Test
    void theSameOrderCanOnlyBeRatedOnce() {
        Order order = createOrder(OrderStatus.DELIVERED);
        feedbackService.rateOrder(customer.getId(), order.getId(), ratings(5, 5, 5));

        expectError(409, Notifications.FEEDBACK_ALREADY_GIVEN,
            () -> feedbackService.rateOrder(customer.getId(), order.getId(), ratings(1, 1, 1)));

        em.clear();
        assertEquals(1, feedbackDAO.count());
        assertEquals(5, feedbackDAO.getAll().getFirst().getFoodRating());
    }

    // ________________________________________________________

    @Test
    void theSameOrderCanOnlyBeRatedOnceAlsoFromAFreshSession() {
        Order order = createOrder(OrderStatus.DELIVERED);
        feedbackService.rateOrder(customer.getId(), order.getId(), ratings(5, 5, 5));
        em.clear();

        expectError(409, Notifications.FEEDBACK_ALREADY_GIVEN,
            () -> feedbackService.rateOrder(customer.getId(), order.getId(), ratings(1, 1, 1)));
    }

    // ________________________________________________________

    @ParameterizedTest
    @EnumSource(value = OrderStatus.class, names = "DELIVERED", mode = EnumSource.Mode.EXCLUDE)
    void anOrderThatIsNotDeliveredCannotBeRated(OrderStatus status) {
        Order order = createOrder(status);

        expectError(400, Notifications.FEEDBACK_NOT_DELIVERED,
            () -> feedbackService.rateOrder(customer.getId(), order.getId(), ratings(5, 5, 5)));
        assertEquals(0, feedbackDAO.count());
    }

    // ________________________________________________________

    @Test
    void onlyTheCustomerWhoPlacedTheOrderCanRateIt() {
        Order order = createOrder(OrderStatus.DELIVERED);
        em.getTransaction().begin();
        User stranger = createUser();
        em.getTransaction().commit();

        expectError(403, Notifications.FEEDBACK_NOT_CUSTOMER,
            () -> feedbackService.rateOrder(stranger.getId(), order.getId(), ratings(5, 5, 5)));
        assertEquals(0, feedbackDAO.count());
    }

    // ________________________________________________________

    @Test
    void ratingAnOrderThatDoesNotExistGives404() {
        expectError(404, Notifications.ORDER_NOT_FOUND,
            () -> feedbackService.rateOrder(customer.getId(), UUID.randomUUID(), ratings(5, 5, 5)));
    }

    // ________________________________________________________

    @ParameterizedTest
    @ValueSource(ints = {0, 6, -1, 10})
    void everyRatingMustBeFromOneToFive(int invalid) {
        Order order = createOrder(OrderStatus.DELIVERED);

        expectError(400, Notifications.FEEDBACK_RATING_INVALID,
            () -> feedbackService.rateOrder(customer.getId(), order.getId(), ratings(invalid, 3, 3)));
        expectError(400, Notifications.FEEDBACK_RATING_INVALID,
            () -> feedbackService.rateOrder(customer.getId(), order.getId(), ratings(3, invalid, 3)));
        expectError(400, Notifications.FEEDBACK_RATING_INVALID,
            () -> feedbackService.rateOrder(customer.getId(), order.getId(), ratings(3, 3, invalid)));
        assertEquals(0, feedbackDAO.count());
    }

    // ________________________________________________________

    @Test
    void allThreeRatingsAreRequired() {
        Order order = createOrder(OrderStatus.DELIVERED);

        expectError(400, Notifications.FEEDBACK_RATING_INVALID,
            () -> feedbackService.rateOrder(customer.getId(), order.getId(), ratings(null, 3, 3)));
        expectError(400, Notifications.FEEDBACK_RATING_INVALID,
            () -> feedbackService.rateOrder(customer.getId(), order.getId(), ratings(3, null, 3)));
        expectError(400, Notifications.FEEDBACK_RATING_INVALID,
            () -> feedbackService.rateOrder(customer.getId(), order.getId(), ratings(3, 3, null)));
    }

    // ________________________________________________________

    @Test
    void theLowestAndHighestRatingsAreAccepted() {
        Order order = createOrder(OrderStatus.DELIVERED);

        Feedback feedback = feedbackService.rateOrder(customer.getId(), order.getId(), ratings(1, 5, 1));

        assertEquals(1, feedback.getFoodRating());
        assertEquals(5, feedback.getOverallRating());
        assertEquals(1, feedback.getAgentRating());
    }

    // ________________________________________________________

    @Test
    void aBlankCommentIsSavedAsNoComment() {
        Order order = createOrder(OrderStatus.DELIVERED);
        FeedbackDTO dto = ratings(4, 4, 4);
        dto.setComment("   ");

        assertNull(feedbackService.rateOrder(customer.getId(), order.getId(), dto).getComment());
    }

    // ________________________________________________________

    @Test
    void aCommentLongerThan255CharactersIsRejected() {
        Order order = createOrder(OrderStatus.DELIVERED);
        FeedbackDTO dto = ratings(4, 4, 4);
        dto.setComment("a".repeat(256));

        expectError(400, Notifications.FEEDBACK_COMMENT_TOO_LONG,
            () -> feedbackService.rateOrder(customer.getId(), order.getId(), dto));
        assertEquals(0, feedbackDAO.count());
    }

    // ________________________________________________________

    @ParameterizedTest
    @ValueSource(strings = {
        "<script>alert('xss')</script>",
        "<img src=x onerror=\"alert(1)\">",
        "javascript:alert(document.cookie)",
        "'); DROP TABLE feedback; --",
        "' OR '1'='1",
        "Robert'); DELETE FROM orders WHERE ('1'='1"
    })
    void aCommentWithHtmlJavaScriptOrSqlIsSavedAndShownExactlyAsTyped(String comment) {
        Order order = createOrder(OrderStatus.DELIVERED);
        FeedbackDTO dto = ratings(4, 4, 4);
        dto.setComment(comment);

        feedbackService.rateOrder(customer.getId(), order.getId(), dto);

        em.clear();
        assertEquals(1, feedbackDAO.count());
        Order reloaded = orderDAO.getById(order.getId());
        assertNotNull(reloaded);
        assertEquals(comment, reloaded.getFeedback().getComment());
        assertEquals(comment, new OrderMapper().toDTO(reloaded).getFeedback().getComment());
    }

    // ________________________________________________________

    private Order createDeliveredOrderWithBonus() {
        Order order = Order.builder()
            .customer(customer)
            .restaurant(restaurant)
            .status(OrderStatus.DELIVERED)
            .totalExclVat(new BigDecimal("1000"))
            .commissionAmount(new BigDecimal("46.00"))
            .build();
        order.setDelivery(Delivery.builder().agent(agent).status(DeliveryStatus.DELIVERED)
            .deliveredAt(LocalDateTime.of(2026, 11, 29, 12, 0)).bonusAmount(new BigDecimal("10.00")).build());
        return orderDAO.create(order);
    }

    // ________________________________________________________

    private BigDecimal bonusOf(Order order) {
        try (EntityManager reader = emf.createEntityManager()) {
            return reader.find(Order.class, order.getId()).getDelivery().getBonusAmount();
        }
    }

    // ________________________________________________________

    private FeedbackService withBonusFlag() {
        return new FeedbackService(feedbackDAO, orderDAO,
            new DeliveryAssignmentService(em, new FeatureFlagService(name -> "true")));
    }

    // ________________________________________________________

    @Test
    void aFiveStarCourierRatingAddsTheRatingBonusToTheDelivery() {
        Order order = createDeliveredOrderWithBonus();

        withBonusFlag().rateOrder(customer.getId(), order.getId(), ratings(3, 3, 5));

        assertEquals(new BigDecimal("15.00"), bonusOf(order));
    }

    // ________________________________________________________

    @Test
    void aCourierRatingBelowFiveLeavesTheBonusAsItWas() {
        Order order = createDeliveredOrderWithBonus();

        withBonusFlag().rateOrder(customer.getId(), order.getId(), ratings(5, 5, 4));

        assertEquals(new BigDecimal("10.00"), bonusOf(order));
    }

    // ________________________________________________________

    @Test
    void anOrderWithoutADeliveryCanStillBeRated() {
        Order order = orderDAO.create(Order.builder()
            .customer(customer).restaurant(restaurant).status(OrderStatus.DELIVERED).build());

        Feedback feedback = withBonusFlag().rateOrder(customer.getId(), order.getId(), ratings(5, 5, 5));

        assertNotNull(feedback.getId());
    }

    // ________________________________________________________

    private Restaurant createRestaurant(boolean active) {
        em.getTransaction().begin();
        Restaurant other = Restaurant.builder().name("Other " + UUID.randomUUID()).owner(createUser()).active(active).build();
        em.persist(other);
        em.getTransaction().commit();
        return other;
    }

    // ________________________________________________________

    private void addRating(Restaurant ratedRestaurant, int food, int overall, int agentRating, String comment, LocalDateTime createdAt) {
        em.getTransaction().begin();
        Order order = Order.builder().customer(customer).restaurant(ratedRestaurant).status(OrderStatus.DELIVERED).build();
        order.setFeedback(Feedback.builder()
            .foodRating(food).overallRating(overall).agentRating(agentRating)
            .comment(comment).createdAt(createdAt).build());
        em.persist(order);
        em.getTransaction().commit();
    }

    // ________________________________________________________

    @Test
    void theRestaurantRatingIsTheAverageOfEachOfTheThreeRatings() {
        LocalDateTime now = LocalDateTime.now();
        addRating(restaurant, 5, 4, 3, "Great", now);
        addRating(restaurant, 4, 4, 2, null, now);
        addRating(restaurant, 4, 3, 2, null, now);

        RestaurantRatingDTO rating = feedbackService.getRestaurantRating(restaurant.getId());

        assertEquals(restaurant.getId(), rating.getRestaurantId());
        assertEquals(3, rating.getRatingCount());
        assertEquals(4.3, rating.getAverageFoodRating());
        assertEquals(3.7, rating.getAverageOverallRating());
        assertEquals(2.3, rating.getAverageAgentRating());
    }

    // ________________________________________________________

    @Test
    void aRestaurantWithoutRatingsHasACountOfZeroAndNoAverages() {
        RestaurantRatingDTO rating = feedbackService.getRestaurantRating(restaurant.getId());

        assertEquals(restaurant.getId(), rating.getRestaurantId());
        assertEquals(0, rating.getRatingCount());
        assertNull(rating.getAverageFoodRating());
        assertNull(rating.getAverageOverallRating());
        assertNull(rating.getAverageAgentRating());
        assertTrue(rating.getLatestComments().isEmpty());
    }

    // ________________________________________________________

    @Test
    void onlyRatingsWithACommentAreShownAsCommentsNewestFirstAndWithoutTheOrder() {
        LocalDateTime now = LocalDateTime.now();
        addRating(restaurant, 5, 5, 5, "Oldest", now.minusDays(2));
        addRating(restaurant, 3, 3, 3, null, now.minusDays(1));
        addRating(restaurant, 4, 4, 4, "Newest", now);

        List<FeedbackDTO> comments = feedbackService.getRestaurantRating(restaurant.getId()).getLatestComments();

        assertEquals(List.of("Newest", "Oldest"), comments.stream().map(FeedbackDTO::getComment).toList());
        assertEquals(4, comments.getFirst().getFoodRating());
        assertNotNull(comments.getFirst().getCreatedAt());
        assertNull(comments.getFirst().getOrderId());
    }

    // ________________________________________________________

    @Test
    void atMostTheTenLatestCommentsAreShown() {
        LocalDateTime now = LocalDateTime.now();
        for (int i = 0; i < 12; i++) {
            addRating(restaurant, 4, 4, 4, "Comment " + i, now.minusMinutes(i));
        }

        List<FeedbackDTO> comments = feedbackService.getRestaurantRating(restaurant.getId()).getLatestComments();

        assertEquals(10, comments.size());
        assertEquals("Comment 0", comments.getFirst().getComment());
        assertEquals("Comment 9", comments.getLast().getComment());
        assertEquals(12, feedbackService.getRestaurantRating(restaurant.getId()).getRatingCount());
    }

    // ________________________________________________________

    @Test
    void theRatingListHasOneEntryPerRatedVisibleRestaurant() {
        Restaurant other = createRestaurant(true);
        Restaurant hidden = createRestaurant(false);
        createRestaurant(true);
        LocalDateTime now = LocalDateTime.now();
        addRating(restaurant, 5, 5, 5, null, now);
        addRating(restaurant, 3, 4, 5, null, now);
        addRating(other, 2, 2, 2, null, now);
        addRating(hidden, 1, 1, 1, null, now);

        Map<UUID, RestaurantRatingDTO> ratings = feedbackService.getRestaurantRatings().stream()
            .collect(Collectors.toMap(RestaurantRatingDTO::getRestaurantId, rating -> rating));

        assertEquals(Set.of(restaurant.getId(), other.getId()), ratings.keySet());
        assertEquals(2, ratings.get(restaurant.getId()).getRatingCount());
        assertEquals(4.5, ratings.get(restaurant.getId()).getAverageOverallRating());
        assertEquals(2.0, ratings.get(other.getId()).getAverageFoodRating());
    }

    // ________________________________________________________

    @Test
    void aHiddenRestaurantShowsNoRatingsOrComments() {
        Restaurant hidden = createRestaurant(false);
        addRating(hidden, 1, 1, 1, "Not shown", LocalDateTime.now());

        RestaurantRatingDTO rating = feedbackService.getRestaurantRating(hidden.getId());

        assertEquals(0, rating.getRatingCount());
        assertTrue(rating.getLatestComments().isEmpty());
    }
}
