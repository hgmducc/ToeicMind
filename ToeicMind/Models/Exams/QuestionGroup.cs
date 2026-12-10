using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace ToeicMind.Models.Exams;

[Table("QuestionGroup", Schema = "dbo")]
public class QuestionGroup
{
    [Key]
    public int GroupId { get; set; }
    public int ExamId { get; set; }
    public byte PartNo { get; set; }
    public short GroupOrder { get; set; }
    public int CategoryId { get; set; }
    public byte? GroupLevelNo { get; set; }
    public string? PassageHtml { get; set; }
    public string? TranscriptEn { get; set; }
    public string? TranslationVi { get; set; }

    // CHG-015: nhóm gốc khi nhóm được chép từ ngân hàng sang đề khác (NULL = bản gốc). Luôn trỏ về gốc ban đầu.
    public int? OriginGroupId { get; set; }
    public bool IsDeleted { get; set; }
    public DateTime? DeletedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    [ForeignKey(nameof(ExamId)), DeleteBehavior(DeleteBehavior.NoAction)]
    public Exam Exam { get; set; } = null!;
    public List<Question> Questions { get; set; } = [];
    public List<QuestionGroupTag> Tags { get; set; } = [];
    public List<MediaFile> Media { get; set; } = [];
    public List<ListeningItem> ListeningItems { get; set; } = [];

    [NotMapped]
    public bool ReplaceAudioSegments { get; set; }

    // Yêu cầu liên kết khi lưu (CHG-015): nhóm ngân hàng được chép từ, hoặc tách khỏi họ nội dung.
    [NotMapped]
    public int? RequestedOriginGroupId { get; set; }

    [NotMapped]
    public bool DetachOrigin { get; set; }
}
