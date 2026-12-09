using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ToeicMind.DTOs.Learning.Request;

// Gợi ý nhóm câu theo số câu mỗi Part, không lưu
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class GeneratePlacementRequestDto
{
    [Required, MinLength(1), MaxLength(7)]
    public List<PlacementPartQuotaDto> Parts { get; set; } = [];

    [Range(1, int.MaxValue)]
    public int? ExamId { get; set; }

    [MaxLength(200)]
    public List<int> ExcludeGroupIds { get; set; } = [];
}

public class PlacementPartQuotaDto
{
    [Range(1, 7)]
    public byte PartNo { get; set; }

    [Range(0, 60)]
    public int QuestionCount { get; set; }
}
