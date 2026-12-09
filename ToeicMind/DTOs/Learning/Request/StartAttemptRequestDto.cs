using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ToeicMind.DTOs.Learning.Request;

// PartNos chỉ khi Scope = PART; TimeLimitSeconds chỉ khi EXAM
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class StartAttemptRequestDto
{
    [Range(1, int.MaxValue)]
    public int ExamId { get; set; }

    [Required, RegularExpression("^(EXAM|PRACTICE)$", ErrorMessage = "Mode chỉ nhận EXAM hoặc PRACTICE")]
    public string Mode { get; set; } = string.Empty;

    [
        Required,
        RegularExpression(
            "^(FULL|LISTENING|READING|PART)$",
            ErrorMessage = "Scope chỉ nhận FULL, LISTENING, READING hoặc PART"
        )
    ]
    public string Scope { get; set; } = string.Empty;
    public List<byte>? PartNos { get; set; } = [];

    [Range(60, 14400)]
    public int? TimeLimitSeconds { get; set; }
}
