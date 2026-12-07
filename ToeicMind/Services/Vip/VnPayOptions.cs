namespace ToeicMind.Services.Vip;

// Secret để trong .env, không commit
public class VnPayOptions
{
    public string TmnCode { get; set; } = string.Empty;
    public string HashSecret { get; set; } = string.Empty;

    public string PaymentUrl { get; set; } = "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";

    public string ReturnUrl { get; set; } = string.Empty;

    // Trang frontend hiển thị kết quả
    public string FrontendResultUrl { get; set; } = string.Empty;

    // Thời gian giữ đơn chờ thanh toán (phút)
    public int OrderExpireMinutes { get; set; } = 15;

    public bool IsConfigured => !string.IsNullOrWhiteSpace(TmnCode) && !string.IsNullOrWhiteSpace(HashSecret) &&
                                !string.IsNullOrWhiteSpace(ReturnUrl) && !string.IsNullOrWhiteSpace(PaymentUrl);
}
