using System.ComponentModel.DataAnnotations;

namespace ToeicMind.DTOs.Learning.Request;

// SetId: 0 = từ chưa thuộc bộ nào, null = mọi bộ
public class UserVocabularyListRequestDto
{
    [Range(1, 1000000)]
    public int Page { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 20;

    [MaxLength(100)]
    public string? Search { get; set; }

    [Range(0, int.MaxValue)]
    public int? SetId { get; set; }
}
