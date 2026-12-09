using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ToeicMind.Services.Learning;

namespace ToeicMind.Controllers;

// Người học gửi và xem báo lỗi của mình
[Route("api/reports")]
[Authorize]
public class ReportsController : ApiControllerBase
{
    private readonly IReportService _reports;

    public ReportsController(IReportService reports) => _reports = reports;

    [HttpGet]
    public async Task<IActionResult> Mine([FromQuery] ReportListRequestDto query) =>
        Ok(await _reports.ListMineAsync(UserId, query));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateReportRequestDto dto) =>
        Respond(await _reports.CreateAsync(UserId, dto), StatusCodes.Status201Created);
}
