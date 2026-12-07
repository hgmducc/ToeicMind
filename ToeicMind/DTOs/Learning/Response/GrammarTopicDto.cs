namespace ToeicMind.DTOs.Learning.Response;

public class GrammarTopicDto
{
    public int CategoryId { get; set; }
    public bool HasArticle { get; set; }
    public string CardKey { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public int TotalQuestions { get; set; }
    public int PracticedCount { get; set; }
    public int CorrectCount { get; set; }
    public int WrongCount { get; set; }
    public string Status { get; set; } = string.Empty;
    public int LockedCount { get; set; }
}
