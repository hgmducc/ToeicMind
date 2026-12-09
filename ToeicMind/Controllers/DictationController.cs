using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ToeicMind.Services.Learning;

namespace ToeicMind.Controllers;

// Nghe chép; xem danh sách công khai, nội dung clip cần đăng nhập
[Route("api/dictation")]
[Authorize]
public class DictationController : ApiControllerBase
{
    private readonly IDictationService _dictation;

    public DictationController(IDictationService dictation) => _dictation = dictation;

    [AllowAnonymous, HttpGet("sets")]
    public async Task<IActionResult> Sets() => Ok(await _dictation.GetOverviewAsync(UserIdOrNull));

    [AllowAnonymous, HttpGet("sets/{examSetId:int:min(1)}/exams")]
    public async Task<IActionResult> Exams(int examSetId) =>
        Ok(await _dictation.GetExamsAsync(UserIdOrNull, examSetId));

    [AllowAnonymous, HttpGet("topics")]
    public async Task<IActionResult> Topics([FromQuery] DictationTopicsRequestDto query) =>
        Ok(await _dictation.GetTopicsAsync(UserIdOrNull, query));

    [AllowAnonymous, HttpGet("items")]
    public async Task<IActionResult> Items([FromQuery] DictationItemListRequestDto query) =>
        Ok(await _dictation.GetItemsAsync(UserIdOrNull, query));

    // Link audio đã ký, chỉ có hạn vài phút
    [HttpGet("items/{itemId:int:min(1)}")]
    public async Task<IActionResult> Item(int itemId) => Respond(await _dictation.GetItemAsync(UserId, itemId));

    [HttpPost("items/{itemId:int:min(1)}/progress")]
    public async Task<IActionResult> SaveProgress(int itemId, [FromBody] SaveDictationProgressRequestDto dto) =>
        Respond(await _dictation.SaveProgressAsync(UserId, itemId, dto));
}
