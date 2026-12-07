using ToeicMind.Models.Exams;

namespace ToeicMind.Repositories.Exams;

public class ExamSetSummary
{
    public ExamSet ExamSet { get; set; } = null!;
    public int ExamCount { get; set; }
    public int PublishedExamCount { get; set; }
}
