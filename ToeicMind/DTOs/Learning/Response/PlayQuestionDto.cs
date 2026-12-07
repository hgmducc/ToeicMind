namespace ToeicMind.DTOs.Learning.Response;

// Không chứa đáp án đúng
public class PlayQuestionDto
{
    public int QuestionId { get; set; }
    public short QuestionNo { get; set; }
    public string? QuestionText { get; set; }
    public List<PlayOptionDto> Options { get; set; } = [];
}
