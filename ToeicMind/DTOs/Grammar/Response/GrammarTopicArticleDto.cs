namespace ToeicMind.DTOs.Grammar.Response;

// Article null = đang cập nhật
public class GrammarTopicArticleDto
{
    public GrammarArticleTopicDto Topic { get; set; } = new();
    public GrammarArticleDto? Article { get; set; }
}
