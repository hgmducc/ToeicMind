using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace ToeicMind.Models.Learning;

// Không có dòng = chưa luyện
[Table("UserQuestionProgress", Schema = "dbo")]
[PrimaryKey(nameof(UserId), nameof(QuestionId))]
public class UserQuestionProgress
{
    public int UserId { get; set; }
    public int QuestionId { get; set; }
    public bool LastIsCorrect { get; set; }
    public DateTime LastAnsweredAt { get; set; }
}
