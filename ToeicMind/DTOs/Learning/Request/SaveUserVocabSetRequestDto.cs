using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ToeicMind.DTOs.Learning.Request;

/// <summary>Tạo hoặc đổi tên một bộ từ riêng.</summary>
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class SaveUserVocabSetRequestDto
{
    [Required(ErrorMessage = "Nhập tên bộ từ")]
    [MaxLength(100, ErrorMessage = "Tên bộ từ tối đa 100 ký tự")]
    public string Name { get; set; } = string.Empty;
}
