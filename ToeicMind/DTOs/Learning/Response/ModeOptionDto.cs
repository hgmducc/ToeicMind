namespace ToeicMind.DTOs.Learning.Response;

public class ModeOptionDto
{
    // FULL, LISTENING hoặc READING
    public string Scope { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public List<byte> PartNos { get; set; } = [];
    public int QuestionCount { get; set; }

    // null với Luyện tập
    public int? TimeLimitSeconds { get; set; }
}
