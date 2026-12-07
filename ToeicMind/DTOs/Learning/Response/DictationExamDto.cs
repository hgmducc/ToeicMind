namespace ToeicMind.DTOs.Learning.Response;

public class DictationExamDto
{
    public int ExamId { get; set; }
    public string ExamCode { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public bool IsLocked { get; set; }
    public List<DictationPartCardDto> Parts { get; set; } = [];
}
