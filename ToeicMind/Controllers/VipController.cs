using System.Net;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ToeicMind.DTOs.Vip.Request;
using ToeicMind.Services.Vip;

namespace ToeicMind.Controllers;

// VNPay IPN/return xác thực bằng chữ ký HMAC, không dùng token
[Route("api/vip")]
[Authorize]
public class VipController : ApiControllerBase
{
    private readonly IVipService _vip;

    public VipController(IVipService vip) => _vip = vip;

    [AllowAnonymous, HttpGet("plans")]
    public async Task<IActionResult> Plans() => Ok(await _vip.ListPlansAsync(true));

    [HttpGet("me")]
    public async Task<IActionResult> Me() => Ok(await _vip.GetStatusAsync(UserId));

    // Lịch sử VIP của mình, không kèm lý do nội bộ
    [HttpGet("history"), VipHistorySchemaFilter]
    public async Task<IActionResult> History() => Ok(await _vip.ListHistoryAsync(UserId));

    [HttpPost("orders")]
    public async Task<IActionResult> CreateOrder([FromBody] CreateOrderRequestDto dto) =>
        Respond(await _vip.CreateOrderAsync(UserId, dto, ClientIp()), StatusCodes.Status201Created);

    [HttpGet("orders")]
    public async Task<IActionResult> MyOrders([FromQuery] OrderListRequestDto query) =>
        Ok(await _vip.ListOrdersAsync(query, UserId));

    // VNPay trả trình duyệt về đây; chốt đơn rồi chuyển về frontend
    [AllowAnonymous, HttpGet("vnpay-return")]
    public async Task<IActionResult> VnPayReturn()
    {
        var (outcome, order) = await _vip.ConfirmPaymentAsync(VnPayQuery());
        var status = outcome switch
        {
            VnPayOutcome.Paid or VnPayOutcome.Failed or VnPayOutcome.AlreadyConfirmed => order!.Status,
            VnPayOutcome.OrderNotFound => "NOT_FOUND",
            _ => "INVALID",
        };
        var target = _vip.FrontendResultUrl;
        if (string.IsNullOrWhiteSpace(target))
            return Ok(new { status, order });
        var separator = target.Contains('?') ? '&' : '?';
        return Redirect(
            $"{target}{separator}status={status}"
                + (order is null ? "" : $"&txnRef={Uri.EscapeDataString(order.TxnRef)}")
        );
    }

    // VNPay gọi server-to-server, phản hồi { RspCode, Message }
    [AllowAnonymous, HttpGet("vnpay-ipn")]
    public async Task<IActionResult> VnPayIpn()
    {
        var (outcome, _) = await _vip.ConfirmPaymentAsync(VnPayQuery());
        var (code, message) = outcome switch
        {
            VnPayOutcome.Paid or VnPayOutcome.Failed => ("00", "Confirm Success"),
            VnPayOutcome.AlreadyConfirmed => ("02", "Order already confirmed"),
            VnPayOutcome.OrderNotFound => ("01", "Order not found"),
            VnPayOutcome.AmountMismatch => ("04", "Invalid amount"),
            _ => ("97", "Invalid signature"),
        };
        // Từ điển giữ nguyên tên khóa (RspCode/Message) mà VNPay yêu cầu, không bị đổi sang camelCase.
        return Ok(new Dictionary<string, string> { ["RspCode"] = code, ["Message"] = message });
    }

    private Dictionary<string, string> VnPayQuery() => Request.Query.ToDictionary(q => q.Key, q => q.Value.ToString());

    // VNPay cần IPv4; kết nối local (::1) gửi 127.0.0.1.
    private string ClientIp()
    {
        var ip = HttpContext.Connection.RemoteIpAddress;
        if (ip is null || IPAddress.IsLoopback(ip))
            return "127.0.0.1";
        return ip.IsIPv4MappedToIPv6 ? ip.MapToIPv4().ToString() : ip.ToString();
    }
}
