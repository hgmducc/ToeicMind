using ToeicMind.DTOs.Grammar.Request;
using ToeicMind.DTOs.Grammar.Response;
using ToeicMind.Models.Catalogs;

namespace ToeicMind.Repositories.Grammar;

public interface IGrammarArticleRepository
{
    Task<List<GrammarArticleTopicDto>> GetTopicsAsync();
    Task<GrammarArticleTopicDto?> GetTopicAsync(int categoryId);
    Task<HashSet<int>> GetTopicIdsWithArticleAsync();
    Task<(List<GrammarArticleDto> Items, int TotalCount)> ListAsync(GrammarArticleListRequestDto query);
    Task<GrammarArticleDto?> GetAsync(int articleId, bool includeDeleted);
    Task<GrammarArticleDto?> GetByTopicAsync(int categoryId);
    Task<bool> TopicHasOtherArticleAsync(int categoryId, int? exceptArticleId);
    Task<(int? ArticleId, string? Error)> AddAsync(GrammarArticle article);
    Task<string?> UpdateAsync(int articleId, int categoryId, string title, string content);
    Task<string?> SetDeletedAsync(int articleId, bool deleted);
}
