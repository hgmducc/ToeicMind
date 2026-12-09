using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ToeicMind.Services.Grammar;
using ToeicMind.Services.Learning;

namespace ToeicMind.Controllers;

// Tab Ngữ pháp (Part 5)
[Route("api/grammar")]
[Authorize]
public class GrammarController : ApiControllerBase
{
    private readonly ILearnerService _learner;
    private readonly IGrammarArticleService _articles;

    public GrammarController(ILearnerService learner, IGrammarArticleService articles)
    {
        _learner = learner;
        _articles = articles;
    }

    [AllowAnonymous, HttpGet("topics")]
    public async Task<IActionResult> Topics([FromQuery, Range(1, int.MaxValue)] int? parentCategoryId) =>
        Ok(await _learner.GetGrammarTopicsAsync(UserIdOrNull, parentCategoryId));

    // Article null = đang cập nhật
    [HttpGet("topics/{categoryId:int:min(1)}/article")]
    public async Task<IActionResult> TopicArticle(int categoryId) =>
        Respond(await _articles.GetTopicArticleAsync(categoryId));
}
