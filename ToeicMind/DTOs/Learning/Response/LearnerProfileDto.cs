namespace ToeicMind.DTOs.Learning.Response;

public class LearnerProfileDto
{
    public bool IsSet { get; set; }
    public int? TargetScore { get; set; }
    public DateOnly? ExamDate { get; set; }
    public int? DaysToExam { get; set; }
    public int DailyMinutes { get; set; }
    public DateTime? UpdatedAt { get; set; }
}
