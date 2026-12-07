using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ToeicMind.Models.Learning;

// Một lượt làm bài
[Table("Attempt", Schema = "dbo")]
public class Attempt
{
    [Key]
    public int AttemptId { get; set; }
    public int UserId { get; set; }

    // null khi Scope = BANK hoặc PLACEMENT
    public int? ExamId { get; set; }

    [Column(TypeName = "varchar(10)")]
    public string Mode { get; set; } = AttemptMode.Practice;

    [Column(TypeName = "varchar(10)")]
    public string Scope { get; set; } = AttemptScope.Full;

    public int? PlacementTestId { get; set; }

    [Column(TypeName = "varchar(12)")]
    public string Status { get; set; } = AttemptStatus.InProgress;

    // null với PRACTICE
    public int? TimeLimitSeconds { get; set; }
    public DateTime StartedAt { get; set; }
    public DateTime? SubmittedAt { get; set; }
    public bool IsAutoSubmitted { get; set; }

    public int DirectionSeconds { get; set; }
    public int? DurationSeconds { get; set; }
    public short TotalQuestions { get; set; }
    public short? CorrectCount { get; set; }
    public short? ListeningScaled { get; set; }
    public short? ReadingScaled { get; set; }
    public short? TotalScaled { get; set; }
    public bool IsDeleted { get; set; }
    public DateTime? DeletedAt { get; set; }
}
