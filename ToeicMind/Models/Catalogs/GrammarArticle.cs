using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ToeicMind.Models.Catalogs;

/// <summary>
/// Bài học ngữ pháp (UC-18, UC-25): mỗi chủ điểm đúng một bài chưa xóa (UX_GrammarArticle_Category) gồm lý thuyết, cấu trúc, ví dụ mẫu,
/// bài tập mẫu và mẹo TOEIC; nội dung HTML đã lọc, xóa mềm. Thứ tự bài theo thứ tự chủ điểm (GrammarSortOrder).
/// </summary>
[Table("GrammarArticle", Schema = "dbo")]
public class GrammarArticle
{
    [Key]
    public int ArticleId { get; set; }
    /// <summary>Chủ điểm ngữ pháp = phân loại Part 5 có GrammarSortOrder (CHG-012).</summary>
    public int CategoryId { get; set; }
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public bool IsDeleted { get; set; }
    public DateTime? DeletedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
