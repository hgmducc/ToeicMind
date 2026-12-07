using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ToeicMind.DTOs.Learning.Request;

// Grade 0–3; Kind: REVIEW, EASY (chờ kiểm tra lại), KNOWN (đã thuộc)
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class ReviewVocabRequestDto
{
    [Range(0, 3)]
    public byte Grade { get; set; }

    [RegularExpression("^(REVIEW|EASY|KNOWN)$", ErrorMessage = "Kind chỉ nhận REVIEW, EASY hoặc KNOWN")]
    public string Kind { get; set; } = "REVIEW";
}
