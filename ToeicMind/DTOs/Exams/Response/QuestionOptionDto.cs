namespace ToeicMind.DTOs.Exams.Response;

public class QuestionOptionDto
{
    public int OptionId { get; set; }
    public string OptionLabel { get; set; } = string.Empty;
    public string OptionText { get; set; } = string.Empty;
    public bool IsCorrect { get; set; }
}
