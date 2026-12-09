namespace ToeicMind.DTOs.Learning.Response;

// Groups chỉ có khi includeReview = true
public class AttemptResultDto
{
    public int AttemptId { get; set; }
    public int? ExamId { get; set; }
    public string? ExamTitle { get; set; }
    public string Mode { get; set; } = string.Empty;
    public string Scope { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime StartedAt { get; set; }
    public DateTime? SubmittedAt { get; set; }
    public bool IsAutoSubmitted { get; set; }
    public int? DurationSeconds { get; set; }
    public int TotalQuestions { get; set; }
    public int AnsweredCount { get; set; }
    public int? CorrectCount { get; set; }
    public int? ListeningScaled { get; set; }
    public int? ReadingScaled { get; set; }
    public int? TotalScaled { get; set; }

    // Chỉ có ở bài kiểm tra đầu vào
    public LevelInfoDto? ListeningLevel { get; set; }
    public LevelInfoDto? ReadingLevel { get; set; }
    public List<PartResultDto> Parts { get; set; } = [];
    public List<QuestionResultDto>? Questions { get; set; } = [];
    public List<ReviewGroupDto>? Groups { get; set; }
}
