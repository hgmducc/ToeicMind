namespace ToeicMind.DTOs.Learning.Response;

public class VocabSetDto
{
    public int ExamSetId { get; set; }
    public string Name { get; set; } = string.Empty;
    public int ExamCount { get; set; }
    public int WordCount { get; set; }
    public int LearnedCount { get; set; }
    public int MasteredCount { get; set; }
    public int DueCount { get; set; }
    public string Access { get; set; } = "FREE";
    public bool IsLocked { get; set; }
}
