using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ToeicMind.Models.Learning;

// Tạo sẵn cho mọi câu; SelectedOptionId null = chưa trả lời
[Table("AttemptAnswer", Schema = "dbo")]
public class AttemptAnswer
{
    [Key]
    public long AttemptAnswerId { get; set; }
    public int AttemptId { get; set; }
    public int QuestionId { get; set; }
    public int? SelectedOptionId { get; set; }

    // PRACTICE chấm ngay, EXAM chấm khi nộp
    public bool? IsCorrect { get; set; }
    public DateTime? AnsweredAt { get; set; }
}
