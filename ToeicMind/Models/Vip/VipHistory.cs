using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ToeicMind.Models.Vip;

public static class VipHistoryKind
{
    public const string Purchase = "PURCHASE";
    public const string AdminGrant = "ADMIN_GRANT";
    public const string AdminRevoke = "ADMIN_REVOKE";
}

// Nhật ký thay đổi hạn VIP, tách khỏi đơn thanh toán
[Table("VipHistory", Schema = "dbo")]
public class VipHistory
{
    [Key]
    public long HistoryId { get; set; }
    public int UserId { get; set; }

    [MaxLength(20), Column(TypeName = "varchar(20)")]
    public string Kind { get; set; } = VipHistoryKind.AdminGrant;

    public int? Days { get; set; }
    public DateTime? PreviousExpiresAt { get; set; }
    public DateTime? NewExpiresAt { get; set; }

    public int? OrderId { get; set; }

    public int? ActorUserId { get; set; }

    // Không trả cho người học
    [MaxLength(300)]
    public string? Reason { get; set; }

    public DateTime CreatedAt { get; set; }
}
