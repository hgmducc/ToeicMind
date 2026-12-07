using System.ComponentModel.DataAnnotations;

namespace ToeicMind.DTOs.Dashboard.Request;

public class AdminDashboardRequestDto
{
    [Range(1, 90)]
    public int Days { get; set; } = 30;

    [Range(1, 50)]
    public int Limit { get; set; } = 5;

    [Range(1, 100000)]
    public int MinAnswers { get; set; } = 5;
}
