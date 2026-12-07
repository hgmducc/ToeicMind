using System.ComponentModel.DataAnnotations;

namespace ToeicMind.DTOs.Learning.Request;

public class LearnerDashboardRequestDto
{
    [Range(1, 365)]
    public int Days { get; set; } = 30;

    [Range(1, 50)]
    public int ScoreLimit { get; set; } = 20;
}
