namespace ToeicMind.DTOs.Learning.Response;

public class QuestionResultDto
{
    public int QuestionId { get; set; }
    public byte PartNo { get; set; }
    public short QuestionNo { get; set; }
    public int? SelectedOptionId { get; set; }
    public bool IsCorrect { get; set; }
    public string? SelectedLabel { get; set; }
    public string? CorrectLabel { get; set; }
}
