namespace ToeicMind.DTOs.Vip.Response;

public class VipHistoryItemDto
{
    public long HistoryId { get; set; }

    // PURCHASE, ADMIN_GRANT, ADMIN_REVOKE
    public string Kind { get; set; } = string.Empty;
    public int? Days { get; set; }
    public DateTime? PreviousExpiresAt { get; set; }
    public DateTime? NewExpiresAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public string? PlanName { get; set; }
    public int? Amount { get; set; }
    public string? TxnRef { get; set; }
}

public class AdminVipHistoryItemDto : VipHistoryItemDto
{
    public string? Reason { get; set; }
    public int? ActorUserId { get; set; }
    public string? ActorName { get; set; }
}
