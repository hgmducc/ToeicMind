using System.ComponentModel.DataAnnotations;

namespace ToeicMind.DTOs.Users.Request;

public class AdminUserListRequestDto
{
    [Range(1, 1000000)]
    public int Page { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 20;

    [MaxLength(200)]
    public string? Search { get; set; }

    [RegularExpression("^(ADMIN|LEARNER)$", ErrorMessage = "Role chỉ nhận ADMIN hoặc LEARNER")]
    public string? Role { get; set; }

    [RegularExpression("^(ACTIVE|LOCKED)$", ErrorMessage = "Status chỉ nhận ACTIVE hoặc LOCKED")]
    public string? Status { get; set; }
}
