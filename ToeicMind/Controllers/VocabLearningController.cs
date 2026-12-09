using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ToeicMind.Services.Learning;

namespace ToeicMind.Controllers;

// Học từ vựng và ôn lặp lại ngắt quãng (SM-2)
[Route("api/vocab")]
[Authorize]
[VocabSchemaFilter]
public class VocabLearningController : ApiControllerBase
{
    private readonly IVocabLearningService _vocab;

    public VocabLearningController(IVocabLearningService vocab) => _vocab = vocab;

    [AllowAnonymous, HttpGet("overview")]
    public async Task<IActionResult> Overview() => Ok(await _vocab.GetOverviewAsync(UserIdOrNull));

    [AllowAnonymous, HttpGet("sets/{examSetId:int:min(1)}/exams")]
    public async Task<IActionResult> Exams(int examSetId) => Ok(await _vocab.GetExamsAsync(UserIdOrNull, examSetId));

    [HttpGet("words")]
    public async Task<IActionResult> Words([FromQuery] VocabWordListRequestDto query) =>
        Ok(await _vocab.GetWordsAsync(UserId, query));

    // MIXED, REVIEW, NEW, PRACTICE hoặc học theo Ids
    [HttpGet("study")]
    public async Task<IActionResult> Study([FromQuery] VocabStudyRequestDto query) =>
        Ok(await _vocab.GetStudySessionAsync(UserId, query));

    // 0 Quên, 1 Khó, 2 Nhớ, 3 Dễ
    [HttpPost("{vocabId:int:min(1)}/review")]
    public async Task<IActionResult> Review(int vocabId, [FromBody] ReviewVocabRequestDto dto) =>
        Respond(await _vocab.ReviewAsync(UserId, vocabId, dto));
}
