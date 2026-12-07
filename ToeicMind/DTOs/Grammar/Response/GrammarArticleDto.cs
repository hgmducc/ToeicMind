namespace ToeicMind.DTOs.Grammar.Response;

// Content chỉ có khi xem chi tiết
public class GrammarArticleDto
{
    public int ArticleId { get; set; }
    public int CategoryId { get; set; }
    public string TopicName { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Content { get; set; }
    public bool IsDeleted { get; set; }
    public DateTime? DeletedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
