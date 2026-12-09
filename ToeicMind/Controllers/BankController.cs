using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ToeicMind.Services.Learning;

namespace ToeicMind.Controllers;

// Ngân hàng câu hỏi Part 1–7 theo Level/chủ điểm
[Route("api/bank")]
[Authorize]
public class BankController : ApiControllerBase
{
    private readonly ILearnerService _learner;

    public BankController(ILearnerService learner) => _learner = learner;

    [AllowAnonymous, HttpGet("parts/{partNo:int:range(1,7)}/cards")]
    public async Task<IActionResult> Cards(byte partNo, [FromQuery] BankCardsRequestDto query) =>
        Ok(await _learner.GetBankCardsAsync(UserIdOrNull, partNo, query));

    // CardKey: level-N, cat-N, all, grammar; Pick: NEW, WRONG, ALL
    [HttpPost("attempts")]
    public async Task<IActionResult> Start([FromBody] StartBankAttemptRequestDto dto) =>
        Respond(await _learner.StartBankAttemptAsync(UserId, dto), StatusCodes.Status201Created);

    // Chỉ xóa tiến độ, giữ lịch sử làm bài
    [HttpDelete("parts/{partNo:int:range(1,7)}/cards/{cardKey}/progress")]
    public async Task<IActionResult> Reset(byte partNo, string cardKey)
    {
        var (cleared, error) = await _learner.ResetBankCardAsync(UserId, partNo, cardKey);
        return error is not null ? Fail(error) : Ok(new { cleared });
    }
}
