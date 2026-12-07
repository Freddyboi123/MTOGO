package app.dtos;

import lombok.*;

import java.util.List;
import java.util.UUID;

@Builder
@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
public class RestaurantRatingDTO {

    private UUID restaurantId;
    private long ratingCount;
    private Double averageFoodRating;
    private Double averageOverallRating;
    private Double averageAgentRating;
    private List<FeedbackDTO> latestComments;

}
