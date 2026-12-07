namespace ToeicMind.DTOs.Learning.Response;

public class PlacementTestInfoDto
{
    public int PlacementTestId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int TimeLimitSeconds { get; set; }
    public int TotalQuestions { get; set; }
    public List<PlacementPartDto> Parts { get; set; } = [];
}
