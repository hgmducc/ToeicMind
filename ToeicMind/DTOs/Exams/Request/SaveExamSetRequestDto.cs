using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ToeicMind.DTOs.Exams.Request;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class SaveExamSetRequestDto
{
    [Required, MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? Description { get; set; }

    // Quyền FREE/VIP theo từng tính năng
    [RegularExpression("^(FREE|VIP)$", ErrorMessage = "Chỉ nhận FREE hoặc VIP")]
    public string ExamAccess { get; set; } = "FREE";

    [RegularExpression("^(FREE|VIP)$", ErrorMessage = "Chỉ nhận FREE hoặc VIP")]
    public string VocabAccess { get; set; } = "FREE";

    [RegularExpression("^(FREE|VIP)$", ErrorMessage = "Chỉ nhận FREE hoặc VIP")]
    public string ListeningAccess { get; set; } = "FREE";

    [RegularExpression("^(FREE|VIP)$", ErrorMessage = "Chỉ nhận FREE hoặc VIP")]
    public string ReadingAccess { get; set; } = "FREE";
}
