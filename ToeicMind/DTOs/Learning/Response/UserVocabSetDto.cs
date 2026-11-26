namespace ToeicMind.DTOs.Learning.Response;

/// <summary>
/// Một bộ từ riêng của người học. LearnableCount: số từ hệ thống (có VocabId) học được bằng lịch ôn; từ tự thêm chỉ xem được.
/// IsUnsorted = true: nhóm "Từ đã lưu trước đây" gồm các từ lưu trước khi có bộ riêng (UserVocabSetId = 0, không đổi tên/xóa được).
/// </summary>
public class UserVocabSetDto
{
    public int UserVocabSetId { get; set; }
    public string Name { get; set; } = string.Empty;
    public int WordCount { get; set; }
    public int LearnableCount { get; set; }
    public bool IsUnsorted { get; set; }
    public DateTime? CreatedAt { get; set; }
}
