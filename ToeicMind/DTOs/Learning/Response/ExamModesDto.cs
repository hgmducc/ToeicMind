namespace ToeicMind.DTOs.Learning.Response;

public class ExamModesDto
{
    public int ExamId { get; set; }
    public string ExamCode { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public int ExamSetId { get; set; }

    // FREE hoặc VIP
    public string Access { get; set; } = "FREE";
    public int TotalQuestions { get; set; }
    public int MinTimeLimitSeconds { get; set; }
    public int MaxTimeLimitSeconds { get; set; }
    public List<ModePartDto> Parts { get; set; } = [];
    public List<ModeOptionDto> ExamOptions { get; set; } = [];
    public List<ModeOptionDto> PracticeOptions { get; set; } = [];
}
