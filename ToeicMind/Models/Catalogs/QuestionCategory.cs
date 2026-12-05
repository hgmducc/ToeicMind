using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ToeicMind.Models.Catalogs;

[Table("QuestionCategory", Schema = "dbo")]
public class QuestionCategory
{
    [Key]
    public int CategoryId { get; set; }
    public byte PartNo { get; set; }
    public int? ParentCategoryId { get; set; }
    [MaxLength(50), Column(TypeName = "varchar(50)")]
    public string Code { get; set; } = string.Empty;
    [MaxLength(100)]
    public string NameVi { get; set; } = string.Empty;
    [MaxLength(200)]
    public string? NameEn { get; set; }
    public short SortOrder { get; set; }
    /// <summary>Thứ tự trong tab Ngữ pháp (CHG-012, trước ở bảng GrammarTopic). Khác NULL = phân loại Part 5 là chủ điểm ngữ pháp.</summary>
    public byte? GrammarSortOrder { get; set; }
    public bool IsActive { get; set; } = true;
}
