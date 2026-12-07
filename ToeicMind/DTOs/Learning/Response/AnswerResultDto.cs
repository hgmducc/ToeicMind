namespace ToeicMind.DTOs.Learning.Response;

public class AnswerResultDto
{
    public int QuestionId { get; set; }
    public int? SelectedOptionId { get; set; }
    public AnswerFeedbackDto? Feedback { get; set; }
}
