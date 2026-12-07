namespace ToeicMind.DTOs.Learning.Response;

public class ScorePointDto
{
    public int AttemptId { get; set; }
    public string? ExamTitle { get; set; }
    public string Scope { get; set; } = string.Empty;
    public DateTime SubmittedAt { get; set; }
    public int? ListeningScaled { get; set; }
    public int? ReadingScaled { get; set; }
    public int? TotalScaled { get; set; }
}
