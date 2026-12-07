namespace ToeicMind.DTOs.Learning.Response;

// Bài học gợi ý; IsToday = thuộc kế hoạch hôm nay
public class RecommendationDto
{
    public string Key { get; set; } = string.Empty;
    public string Kind { get; set; } = string.Empty;
    public int Priority { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
    public int EstimatedMinutes { get; set; }
    public bool IsToday { get; set; }
    public RecommendationActionDto Action { get; set; } = new();
}

// Cách mở bài học theo Type
public class RecommendationActionDto
{
    public string Type { get; set; } = string.Empty;
    public byte? PartNo { get; set; }
    public string? CardKey { get; set; }
    public string? Pick { get; set; }
    public byte? LevelNo { get; set; }
    public string? VocabMode { get; set; }
    public int? Count { get; set; }
    public string? DictationStatus { get; set; }
    public int? AttemptId { get; set; }
}
