namespace ToeicMind.DTOs.Learning.Response;

public class DictationSetDto
{
    public int ExamSetId { get; set; }
    public string Name { get; set; } = string.Empty;
    public int ExamCount { get; set; }
    public int ItemCount { get; set; }
    public int ClipCount { get; set; }
    public int PracticedItems { get; set; }
    public int NeedsPracticeItems { get; set; }
    public string Access { get; set; } = "FREE";
    public bool IsLocked { get; set; }
}
