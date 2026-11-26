using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ToeicMind.DTOs.Learning.Request;

/// <summary>
/// Kết quả một lượt ôn từ do hệ thống chấm: 0 = Quên (Again), 1 = Khó (Hard), 2 = Nhớ (Good), 3 = Dễ (Easy).
/// Kind: REVIEW (mặc định) hoặc EASY = từ mới được xếp Dễ ở bước phân loại (bỏ qua Grade, chờ 2 lượt kiểm tra lại).
/// Từ đang chờ kiểm tra (PendingChecks &gt; 0) được tự động chấm như một lượt kiểm tra.
/// </summary>
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class ReviewVocabRequestDto
{
    [Range(0, 3)]
    public byte Grade { get; set; }

    [RegularExpression("^(REVIEW|EASY)$", ErrorMessage = "Kind chỉ nhận REVIEW hoặc EASY")]
    public string Kind { get; set; } = "REVIEW";
}
