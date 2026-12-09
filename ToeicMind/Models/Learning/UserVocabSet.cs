using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace ToeicMind.Models.Learning;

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
