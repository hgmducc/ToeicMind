using System.Text.Json.Serialization;

namespace ToeicMind.DTOs.Exams.Response;

public class ExamDto
{
    public int ExamId { get; set; }
    public int ExamSetId { get; set; }
    public string ExamCode { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string Status { get; set; } = string.Empty;

    // FREE/VIP; null = theo bộ đề
    public string? AccessLevel { get; set; }
    public string EffectiveAccess { get; set; } = "FREE";

    // Đề VIP mà người dùng hiện tại chưa được mở
    public bool IsLocked { get; set; }
    public bool IsDeleted { get; set; }
    public DateTime? DeletedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public List<VocabularyImportNoticeDto>? ImportWarnings { get; set; }

    // CHG-015: nhóm cùng họ ở đề khác đã được cập nhật theo khi lưu nội dung
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public List<LinkedUpdateDto>? LinkedUpdates { get; set; }
}
