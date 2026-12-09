namespace ToeicMind.DTOs.Vip.Response;

public class VipStatusDto
{
    public bool IsVip { get; set; }
    public bool IsAdmin { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public int DaysLeft { get; set; }
}
