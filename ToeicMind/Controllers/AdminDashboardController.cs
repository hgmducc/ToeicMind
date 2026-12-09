using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ToeicMind.DTOs.Dashboard.Request;
using ToeicMind.Services.Dashboard;

namespace ToeicMind.Controllers;

// Thống kê trang tổng quan Admin (chỉ đọc, ngày theo UTC)
[Route("api/admin/dashboard")]
[Authorize(Roles = "ADMIN")]
public class AdminDashboardController : ApiControllerBase
{
    private readonly IDashboardService _dashboard;

    public AdminDashboardController(IDashboardService dashboard) => _dashboard = dashboard;

    // Lấy toàn bộ số liệu tổng quan trong một lần gọi
    [HttpGet]
    public async Task<IActionResult> Get([FromQuery] AdminDashboardRequestDto query) =>
        Ok(await _dashboard.GetAsync(query));
}
