using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ToeicMind.DTOs.Exams.Request;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class ChangeExamStatusRequestDto
{
    [Required, RegularExpression("^(PUBLISHED|DRAFT)$", ErrorMessage = "Status chỉ nhận PUBLISHED hoặc DRAFT")]
    public string Status { get; set; } = string.Empty;
}
