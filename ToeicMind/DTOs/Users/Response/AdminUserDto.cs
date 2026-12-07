namespace ToeicMind.DTOs.Users.Response;

public class AdminUserDto
{
    public int UserId { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;    // ADMIN hoặc LEARNER
    public string Status { get; set; } = string.Empty;  // ACTIVE hoặc LOCKED
    public bool HasPassword { get; set; }
    public bool HasGoogle { get; set; }
    public bool IsVip { get; set; }
    public DateTime? VipExpiresAt { get; set; }
    public int ActiveSessionCount { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
