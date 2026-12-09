using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ToeicMind.Models.Catalogs;

// Mỗi chủ điểm một bài, xóa mềm
[Table("GrammarArticle", Schema = "dbo")]
public class GrammarArticle
{
    [Key]
    public int ArticleId { get; set; }
    public int CategoryId { get; set; }

    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public bool IsDeleted { get; set; }
    public DateTime? DeletedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
