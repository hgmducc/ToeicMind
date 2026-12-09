using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace ToeicMind.Models.Exams;

// GroupId null = clip sưu tầm, ngược lại là cắt từ đề
[Table("ListeningItem", Schema = "dbo")]
public class ListeningItem
{
    [Key]
    public int ItemId { get; set; }
    public byte PartNo { get; set; }
    public int? GroupId { get; set; }
    public int? CategoryId { get; set; }
    public byte? LevelNo { get; set; }

    [MaxLength(200)]
    public string? SourceNote { get; set; }
    public bool IsPublished { get; set; }
    public bool IsDeleted { get; set; }
    public DateTime? DeletedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    [ForeignKey(nameof(GroupId)), DeleteBehavior(DeleteBehavior.NoAction)]
    public QuestionGroup? Group { get; set; }
    public List<ListeningClip> Clips { get; set; } = [];
}
