namespace ToeicMind.DTOs.Learning.Response;

public class GrammarTopicsDto
{
    public int TotalQuestions { get; set; }
    public int PracticedCount { get; set; }
    public int CorrectCount { get; set; }
    public int WrongCount { get; set; }
    public List<GrammarGroupDto> Groups { get; set; } = [];
}
