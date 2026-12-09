using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ToeicMind.DTOs.Vip.Request;
using ToeicMind.Services.Vip;

namespace ToeicMind.Controllers;

// Quản trị VIP: gói, đơn, cấp/thu hồi
[Route("api/admin/vip")]
[Authorize(Roles = "ADMIN")]
public class AdminVipController : ApiControllerBase
{
    private readonly IVipService _vip;

    public AdminVipController(IVipService vip) => _vip = vip;

    [HttpGet("plans")]
    public async Task<IActionResult> Plans() => Ok(await _vip.ListPlansAsync(false));

    [HttpPost("plans")]
    public async Task<IActionResult> CreatePlan(SaveVipPlanRequestDto dto) =>
        Respond(await _vip.SavePlanAsync(null, dto), StatusCodes.Status201Created);

    [HttpPut("plans/{id:int:min(1)}")]
    public async Task<IActionResult> UpdatePlan(int id, SaveVipPlanRequestDto dto) =>
        Respond(await _vip.SavePlanAsync(id, dto));

    [HttpGet("orders")]
    public async Task<IActionResult> Orders([FromQuery] OrderListRequestDto query) =>
        Ok(await _vip.ListOrdersAsync(query, null));

    // Cấp (nối tiếp hạn cũ) hoặc thu hồi VIP, bắt buộc có lý do
    [HttpPut("users/{userId:int:min(1)}"), VipHistorySchemaFilter]
    public async Task<IActionResult> Grant(int userId, GrantVipRequestDto dto) =>
        Respond(await _vip.GrantVipAsync(UserId, userId, dto));

    [HttpGet("users/{userId:int:min(1)}/history"), VipHistorySchemaFilter]
    public async Task<IActionResult> History(int userId) => Ok(await _vip.ListHistoryForAdminAsync(userId));
}
