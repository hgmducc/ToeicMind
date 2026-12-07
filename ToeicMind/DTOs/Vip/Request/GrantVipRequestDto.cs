using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ToeicMind.DTOs.Vip.Request;

// GRANT cộng nối tiếp hạn cũ; REVOKE kết thúc ngay
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class GrantVipRequestDto
{
    // GRANT hoặc REVOKE
    [Required(ErrorMessage = "Thiếu thao tác (GRANT hoặc REVOKE)")]
    public string Action { get; set; } = string.Empty;

    [Range(1, 3660, ErrorMessage = "Số ngày phải từ 1 đến 3660")]
    public int? Days { get; set; }

    [Required(ErrorMessage = "Vui lòng nhập lý do")]
    [MaxLength(300, ErrorMessage = "Lý do không được vượt quá 300 ký tự")]
    public string Reason { get; set; } = string.Empty;
}
