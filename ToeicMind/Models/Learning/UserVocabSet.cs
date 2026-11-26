using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace ToeicMind.Models.Learning;

/// <summary>Bộ từ vựng riêng do người học tạo (CHG-010). Mỗi từ trong <see cref="UserVocabulary"/> thuộc một bộ; tên bộ không trùng trong cùng người học.</summary>
[Table("UserVocabSet", Schema = "dbo")]
[Index(nameof(UserId), nameof(Name), IsUnique = true, Name = "UX_UserVocabSet_User_Name")]
public class UserVocabSet
{
    [Key]
    public int UserVocabSetId { get; set; }
    public int UserId { get; set; }
    [MaxLength(100)]
    public string Name { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
