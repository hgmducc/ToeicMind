using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ToeicMind.DTOs.Grammar.Request;

// Content là HTML, được lọc trước khi lưu
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class SaveGrammarArticleRequestDto
{
    // Là CategoryId của phân loại Part 5
    [Required, Range(1, int.MaxValue)]
    public int? CategoryId { get; set; }

    [Required(ErrorMessage = "Cần nhập tiêu đề"), MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [Required(ErrorMessage = "Cần nhập nội dung"), MaxLength(500_000)]
    public string Content { get; set; } = string.Empty;
}
