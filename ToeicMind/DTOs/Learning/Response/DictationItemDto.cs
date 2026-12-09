namespace ToeicMind.DTOs.Learning.Response;

// SourceKind: EXAM (cắt từ đề) hoặc STANDALONE (sưu tầm)
public class DictationItemDto
{
    public int ItemId { get; set; }
    public string SourceKind { get; set; } = "EXAM";
    public string? SourceNote { get; set; }
    public int? GroupId { get; set; }
    public int? ExamId { get; set; }
    public string? ExamCode { get; set; }
    public string? ExamTitle { get; set; }
    public int? ExamSetId { get; set; }
    public string? ExamSetName { get; set; }
    public byte PartNo { get; set; }
    public short? GroupOrder { get; set; }
    public short? FirstQuestionNo { get; set; }
    public int CategoryId { get; set; }
    public string? CategoryName { get; set; }
    public byte? LevelNo { get; set; }
    public string? LevelName { get; set; }
    public List<int> SpecialTagIds { get; set; } = [];
    public int ClipCount { get; set; }
    public double? DurationSeconds { get; set; }
    public int PracticeCount { get; set; }
    public decimal? LastAccuracy { get; set; }
    public decimal? BestAccuracy { get; set; }
    public string? LastMode { get; set; }
    public DateTime? LastPracticedAt { get; set; }

    // NEW, NEEDS_PRACTICE, DONE
    public string Status { get; set; } = string.Empty;

    // true: mở nội dung sẽ nhận 402 VIP_REQUIRED
    public bool IsLocked { get; set; }
}
