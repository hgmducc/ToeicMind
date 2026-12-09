using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace ToeicMind.Models.Learning;

// Không có dòng = từ mới; MASTERED khi khoảng ôn ≥ 21 ngày
[Table("UserVocabProgress", Schema = "dbo")]
[PrimaryKey(nameof(UserId), nameof(VocabId))]
[Index(nameof(UserId), nameof(NextReviewAt), Name = "IX_UserVocabProgress_User_Next")]
public class UserVocabProgress
{
    public int UserId { get; set; }
    public int VocabId { get; set; }

    [MaxLength(10), Column(TypeName = "varchar(10)")]
    public string Status { get; set; } = "LEARNING";
    public short Repetitions { get; set; }
    public int IntervalDays { get; set; }

    [Column(TypeName = "decimal(4,2)")]
    public decimal EaseFactor { get; set; } = 2.5m;
    public short Lapses { get; set; }
    public int TotalReviews { get; set; }
    public int CorrectReviews { get; set; }
    public byte LastGrade { get; set; }
    public byte PendingChecks { get; set; }
    public DateTime FirstSeenAt { get; set; }
    public DateTime LastReviewedAt { get; set; }
    public DateTime NextReviewAt { get; set; }
}
