namespace ToeicMind.DTOs.Learning.Response;

// IsUnsorted: nhóm từ chưa thuộc bộ nào (Id 0)
public class UserVocabSetDto
{
    public int UserVocabSetId { get; set; }
    public string Name { get; set; } = string.Empty;
    public int WordCount { get; set; }
    public int LearnableCount { get; set; }
    public bool IsUnsorted { get; set; }
    public DateTime? CreatedAt { get; set; }
}
