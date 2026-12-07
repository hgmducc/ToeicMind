using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ToeicMind.DTOs.Learning.Request;

// OptionId null = bỏ chọn; Reveal = true thì chấm và khóa câu
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class SaveAnswerRequestDto
{
    [Range(1, int.MaxValue)]
    public int? OptionId { get; set; }

    public bool Reveal { get; set; } = true;
}
