namespace ToeicMind.DTOs.Grammar.Response;

// ArticleId null = chưa có bài
public class GrammarArticleTopicDto
{
    public int CategoryId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? GroupName { get; set; }
    public int? ArticleId { get; set; }
    public string? ArticleTitle { get; set; }
    public DateTime? ArticleUpdatedAt { get; set; }
}
