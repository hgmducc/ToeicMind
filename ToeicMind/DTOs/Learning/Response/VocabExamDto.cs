namespace ToeicMind.DTOs.Learning.Response;

public class VocabExamDto
{
    public int ExamId { get; set; }
    public string ExamCode { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public int WordCount { get; set; }
    public int LearnedCount { get; set; }
    public int MasteredCount { get; set; }
    public int DueCount { get; set; }
    public bool IsLocked { get; set; }
    public List<VocabPartDto> Parts { get; set; } = [];
}
