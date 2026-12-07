namespace ToeicMind.DTOs.Learning.Response;

public class PlacementResultDto
{
    public int AttemptId { get; set; }
    public int? PlacementTestId { get; set; }
    public string? Title { get; set; }
    public DateTime? SubmittedAt { get; set; }
    public int TotalQuestions { get; set; }
    public int? CorrectCount { get; set; }
    public int? ListeningScaled { get; set; }
    public int? ReadingScaled { get; set; }
    public int? TotalScaled { get; set; }
    public LevelInfoDto? ListeningLevel { get; set; }
    public LevelInfoDto? ReadingLevel { get; set; }
}
