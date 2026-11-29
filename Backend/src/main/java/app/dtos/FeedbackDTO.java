package app.dtos;

import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Builder
@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
public class FeedbackDTO {

    private UUID orderId;
    private Integer foodRating;
    private Integer overallRating;
    private Integer agentRating;
    private String comment;
    private LocalDateTime createdAt;

}
