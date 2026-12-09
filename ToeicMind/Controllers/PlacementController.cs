using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ToeicMind.Services.Learning;

namespace ToeicMind.Controllers;

// Làm bài đầu vào dùng chung /api/attempts (Scope = PLACEMENT)
[Route("api/placement")]
[Authorize]
[PersonalizationSchemaFilter]
public class PlacementController : ApiControllerBase
{
    private readonly IPlacementService _placement;

    public PlacementController(IPlacementService placement) => _placement = placement;

    [HttpGet]
    public async Task<IActionResult> Status() => Ok(await _placement.GetStatusAsync(UserId));

    // Nếu đang làm dở thì trả lại lượt đó
    [HttpPost("attempts")]
    public async Task<IActionResult> Start() =>
        Respond(await _placement.StartAsync(UserId), StatusCodes.Status201Created);
}
