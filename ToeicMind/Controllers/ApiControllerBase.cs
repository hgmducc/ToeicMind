using Microsoft.AspNetCore.Mvc;

namespace ToeicMind.Controllers;

// Lớp cơ sở: lấy người dùng hiện tại, đổi kết quả service thành HTTP
[ApiController]
public abstract class ApiControllerBase : ControllerBase
{
    // Chỉ dùng trong action có [Authorize]
    protected int UserId => User.GetUserId();

    // null nếu là khách
    protected int? UserIdOrNull => User.TryGetUserId();

    protected IActionResult Respond<T>((T? Result, string? Error) outcome, int status = StatusCodes.Status200OK) =>
        outcome.Error is null ? StatusCode(status, outcome.Result) : Fail(outcome.Error);

    protected IActionResult Respond(string? error) => error is null ? NoContent() : Fail(error);

    // Lỗi trả dạng { code, message, traceId }
    protected ObjectResult Fail(string code) => ApiErrors.Result(HttpContext, code);
}
