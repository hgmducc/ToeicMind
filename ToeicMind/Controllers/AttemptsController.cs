using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ToeicMind.Services.Learning;

namespace ToeicMind.Controllers;

// Làm bài: chỉ thao tác trên lượt của chính mình
[Route("api/attempts")]
[Authorize]
public class AttemptsController : ApiControllerBase
{
    private readonly IAttemptService _attempts;

    public AttemptsController(IAttemptService attempts) => _attempts = attempts;

    // Mode EXAM có đồng hồ; PRACTICE chấm ngay
    [HttpPost]
    public async Task<IActionResult> Start([FromBody] StartAttemptRequestDto dto) =>
        Respond(await _attempts.StartAsync(UserId, dto), StatusCodes.Status201Created);

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] AttemptListRequestDto query) =>
        Ok(await _attempts.ListAsync(UserId, query));

    // Dùng để làm tiếp khi tải lại trang; hết giờ tự nộp
    [HttpGet("{id:int:min(1)}")]
    public async Task<IActionResult> Get(int id) => Respond(await _attempts.GetAsync(UserId, id));

    // OptionId null = bỏ chọn; Reveal = true thì chấm và khóa câu
    [HttpPut("{id:int:min(1)}/answers/{questionId:int:min(1)}")]
    public async Task<IActionResult> SaveAnswer(int id, int questionId, [FromBody] SaveAnswerRequestDto dto) =>
        Respond(await _attempts.SaveAnswerAsync(UserId, id, questionId, dto.OptionId, dto.Reveal));

    // Thời gian xem hướng dẫn không tính vào giờ thi
    [HttpPost("{id:int:min(1)}/direction-time")]
    public async Task<IActionResult> DirectionTime(int id, [FromBody] DirectionTimeRequestDto dto) =>
        Respond(await _attempts.AddDirectionTimeAsync(UserId, id, dto.Seconds));

    // Nộp lại thì trả kết quả cũ
    [HttpPost("{id:int:min(1)}/submit")]
    public async Task<IActionResult> Submit(int id) => Respond(await _attempts.SubmitAsync(UserId, id));

    [HttpPost("{id:int:min(1)}/abandon")]
    public async Task<IActionResult> Abandon(int id) => Respond(await _attempts.AbandonAsync(UserId, id));

    // includeReview kèm đáp án và giải thích từng câu
    [HttpGet("{id:int:min(1)}/result")]
    public async Task<IActionResult> Result(int id, [FromQuery] bool includeReview = false) =>
        Respond(await _attempts.GetResultAsync(UserId, id, includeReview));

    // Xóa mềm; lượt đang làm không xóa được
    [HttpDelete("{id:int:min(1)}")]
    public async Task<IActionResult> Delete(int id) => Respond(await _attempts.DeleteAsync(UserId, id));
}
