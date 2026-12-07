using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ToeicMind.DTOs.Auth.Request;

// Chỉ cho đổi tên hiển thị, trường lạ bị từ chối
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class UpdateProfileRequestDto
{
    [Required(ErrorMessage = "Tên hiển thị không được để trống")]
    [MaxLength(100, ErrorMessage = "Tên hiển thị không được vượt quá 100 ký tự")]
    public string Username { get; set; } = string.Empty;
}
