using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ToeicMind.DTOs.Exams.Request;
using ToeicMind.Services.Exams;
using ToeicMind.Services.Learning;

namespace ToeicMind.Controllers;

[Route("api")]
[Authorize]
public class ExamsController : ApiControllerBase
{
    private readonly IExamService _exams;
    private readonly IExamContentService _content;
    private readonly IExamPlayService _play;

    public ExamsController(IExamService exams, IExamContentService content, IExamPlayService play)
    {
        _exams = exams;
        _content = content;
        _play = play;
    }

    // Đề thi cho người học; vào đề: modes → directions → Part → media
    [AllowAnonymous, HttpGet("exam-sets")]
    public async Task<IActionResult> Sets([FromQuery] ExamPageRequestDto query) =>
        Ok(await _exams.ListSetsAsync(query, true));

    [AllowAnonymous, HttpGet("exam-catalogs")]
    public async Task<IActionResult> Catalog() => Ok(await _content.GetCatalogAsync());

    [AllowAnonymous, HttpGet("exams")]
    public async Task<IActionResult> List([FromQuery] ExamBrowseRequestDto query) =>
        Ok(await _exams.ListExamsAsync(query, true, viewerId: UserIdOrNull));

    // Dữ liệu cho hộp chọn chế độ, có ETag
    [AllowAnonymous, HttpGet("exams/{id:int:min(1)}/modes")]
    public async Task<IActionResult> Modes(int id) => Play(await _play.GetModesAsync(id, IfNoneMatch()));

    [HttpGet("exams/{id:int:min(1)}/directions")]
    public async Task<IActionResult> Directions(int id) =>
        Play(await _play.GetDirectionsAsync(UserId, id, IfNoneMatch()));

    // Không trả đáp án; media=false chỉ lấy chữ
    [HttpGet("exams/{id:int:min(1)}/parts/{partNo:int:range(1,7)}")]
    public async Task<IActionResult> Part(int id, byte partNo, [FromQuery] bool media = true) =>
        Play(await _play.GetPartAsync(UserId, id, partNo, media, IfNoneMatch()));

    // Tải riêng hoặc làm mới link media
    [HttpGet("exams/{id:int:min(1)}/parts/{partNo:int:range(1,7)}/media")]
    public async Task<IActionResult> PartMedia(int id, byte partNo) =>
        Play(await _play.GetPartMediaAsync(UserId, id, partNo));

    private string? IfNoneMatch() => Request.Headers.IfNoneMatch.ToString() is { Length: > 0 } value ? value : null;

    private IActionResult Play<T>(PlayResult<T> result)
    {
        if (result.Error is not null)
            return Fail(result.Error);
        // no-cache = luôn hỏi lại máy chủ (rẻ nhờ cache RAM + 304), tránh dùng bản cũ sau khi đề đổi.
        Response.Headers.CacheControl = "private, no-cache";
        if (result.ETag is not null)
            Response.Headers.ETag = result.ETag;
        return result.NotModified ? StatusCode(StatusCodes.Status304NotModified) : Ok(result.Value);
    }
}
