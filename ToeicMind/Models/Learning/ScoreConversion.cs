using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace ToeicMind.Models.Learning;

[Table("ScoreConversion", Schema = "dbo")]
[PrimaryKey(nameof(Skill), nameof(CorrectCount))]
public class ScoreConversion
{
    [Column(TypeName = "varchar(10)")]
    public string Skill { get; set; } = string.Empty;
    public short CorrectCount { get; set; }
    public short ScaledScore { get; set; }
}
