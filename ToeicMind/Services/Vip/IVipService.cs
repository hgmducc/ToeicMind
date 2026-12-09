using ToeicMind.DTOs.Vip.Request;
using ToeicMind.DTOs.Vip.Response;

namespace ToeicMind.Services.Vip;

public enum VnPayOutcome
{
    InvalidSignature,
    OrderNotFound,
    AmountMismatch,

    // Đơn đã chốt: không cộng VIP lần nữa
    AlreadyConfirmed,
    Paid,
    Failed,
}

public interface IVipService
{
    Task<List<VipPlanDto>> ListPlansAsync(bool activeOnly);
    Task<VipStatusDto> GetStatusAsync(int userId);
    Task<(CreateOrderResultDto? Result, string? Error)> CreateOrderAsync(
        int userId,
        CreateOrderRequestDto dto,
        string ipAddress
    );
    Task<OrderPageDto> ListOrdersAsync(OrderListRequestDto query, int? onlyUserId);

    // Xử lý tham số vnp_* VNPay gửi về (cùng một logic cho IPN và return URL).
    Task<(VnPayOutcome Outcome, PaymentOrderDto? Order)> ConfirmPaymentAsync(IReadOnlyDictionary<string, string> query);
    string FrontendResultUrl { get; }

    Task<(VipPlanDto? Result, string? Error)> SavePlanAsync(int? planId, SaveVipPlanRequestDto dto);

    // Quản trị viên cộng thêm ngày hoặc thu hồi VIP, có lý do; ghi VipHistory (không tạo đơn thanh toán).
    Task<(AdminVipHistoryItemDto? Result, string? Error)> GrantVipAsync(
        int actorUserId,
        int userId,
        GrantVipRequestDto dto
    );

    // Lịch sử VIP: người học xem của mình (không lý do/người thực hiện); quản trị viên xem đủ.
    Task<List<VipHistoryItemDto>> ListHistoryAsync(int userId);
    Task<List<AdminVipHistoryItemDto>> ListHistoryForAdminAsync(int userId);
}
