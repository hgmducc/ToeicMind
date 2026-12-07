namespace ToeicMind.DTOs.Learning.Response;

// Source: PLACEMENT, EXAM, PRACTICE hoặc null
public class ScoreEstimateDto
{
    public int? ListeningScaled { get; set; }
    public string? ListeningSource { get; set; }
    public int? ReadingScaled { get; set; }
    public string? ReadingSource { get; set; }
    public int? TotalScaled { get; set; }
    public DateTime? MeasuredAt { get; set; }
}
