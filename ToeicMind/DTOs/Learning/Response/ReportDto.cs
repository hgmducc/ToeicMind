namespace ToeicMind.DTOs.Learning.Response;

public class ReportDto
{
    public int ReportId { get; set; }
    public string TargetType { get; set; } = string.Empty;
    public int? QuestionId { get; set; }
    public int? VocabId { get; set; }
    public int? ArticleId { get; set; }
    public int? ListeningItemId { get; set; }
    public string? TargetTitle { get; set; }
    public int? ExamId { get; set; }
    public bool TargetDeleted { get; set; }
    public string ErrorType { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? AdminNote { get; set; }
    public string? ReporterEmail { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? HandledAt { get; set; }
}
