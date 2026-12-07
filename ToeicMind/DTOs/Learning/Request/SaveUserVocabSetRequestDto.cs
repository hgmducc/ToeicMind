using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ToeicMind.DTOs.Learning.Request;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class SaveUserVocabSetRequestDto
{
    [Required(ErrorMessage = "Nhập tên bộ từ")]
    [MaxLength(100, ErrorMessage = "Tên bộ từ tối đa 100 ký tự")]
    public string Name { get; set; } = string.Empty;
}
