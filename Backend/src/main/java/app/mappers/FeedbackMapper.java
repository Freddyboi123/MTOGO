package app.mappers;

import app.dtos.FeedbackDTO;
import app.dtos.RestaurantRatingDTO;
import app.entities.Feedback;
import app.mappers.generic.IMapper;

import java.util.UUID;

public class FeedbackMapper implements IMapper<Feedback, FeedbackDTO> {

    @Override
    public Feedback toEntity(FeedbackDTO dto) {
        return Feedback.builder()
            .foodRating(dto.getFoodRating())
            .overallRating(dto.getOverallRating())
            .agentRating(dto.getAgentRating())
            .comment(dto.getComment() == null || dto.getComment().isBlank() ? null : dto.getComment().trim())
            .build();
    }

    // ________________________________________________________

    @Override
    public FeedbackDTO toDTO(Feedback entity) {
        return FeedbackDTO.builder()
            .orderId(entity.getOrder() == null ? null : entity.getOrder().getId())
            .foodRating(entity.getFoodRating())
            .overallRating(entity.getOverallRating())
            .agentRating(entity.getAgentRating())
            .comment(entity.getComment())
            .createdAt(entity.getCreatedAt())
            .build();
    }

    // ________________________________________________________

    // Shown to other customers, so the order is left out
    public FeedbackDTO toPublicDTO(Feedback entity) {
        return FeedbackDTO.builder()
            .foodRating(entity.getFoodRating())
            .overallRating(entity.getOverallRating())
            .agentRating(entity.getAgentRating())
            .comment(entity.getComment())
            .createdAt(entity.getCreatedAt())
            .build();
    }

    // ________________________________________________________

    // The row comes from FeedbackDAO: restaurant id, count and the three averages
    public RestaurantRatingDTO toRatingDTO(Object[] row) {
        return RestaurantRatingDTO.builder()
            .restaurantId((UUID) row[0])
            .ratingCount(((Number) row[1]).longValue())
            .averageFoodRating(roundAverage(row[2]))
            .averageOverallRating(roundAverage(row[3]))
            .averageAgentRating(roundAverage(row[4]))
            .build();
    }

    // ________________________________________________________

    private static Double roundAverage(Object average) {
        if (average == null) return null;
        return Math.round(((Number) average).doubleValue() * 10) / 10.0;
    }
}
