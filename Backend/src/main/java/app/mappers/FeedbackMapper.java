package app.mappers;

import app.dtos.FeedbackDTO;
import app.entities.Feedback;
import app.mappers.generic.IMapper;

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
}
