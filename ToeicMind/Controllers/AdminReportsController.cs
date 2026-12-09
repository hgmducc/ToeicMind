using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ToeicMind.Services.Learning;

namespace ToeicMind.Controllers;

// Admin xử lý báo lỗi nội dung
[Route("api/admin/reports")]
[Authorize(Roles = "ADMIN")]
public class AdminReportsController : ApiControllerBase
{
    private readonly IReportService _reports;

    public AdminReportsController(IReportService reports) => _reports = reports;

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] ReportListRequestDto query) =>
        Ok(await _reports.ListAllAsync(query));

    [HttpPut("{id:int:min(1)}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateReportRequestDto dto) =>
        Respond(await _reports.UpdateAsync(id, UserId, dto));
}
