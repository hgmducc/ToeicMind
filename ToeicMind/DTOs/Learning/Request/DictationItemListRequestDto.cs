using System.ComponentModel.DataAnnotations;

namespace ToeicMind.DTOs.Learning.Request;

// Status: NEW, PRACTICED, NEEDS_PRACTICE, DONE
public class DictationItemListRequestDto
{
    [Range(1, 1000000)]
    public int Page { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 20;

    [Range(1, int.MaxValue)]
    public int? ExamSetId { get; set; }

    [Range(1, int.MaxValue)]
    public int? ExamId { get; set; }

    [Range(1, 4)]
    public byte? PartNo { get; set; }

    [Range(1, int.MaxValue)]
    public int? CategoryId { get; set; }

    [Range(1, 255)]
    public byte? LevelNo { get; set; }

    [Range(1, int.MaxValue)]
    public int? SpecialTagId { get; set; }

    [RegularExpression(
        "^(NEW|PRACTICED|NEEDS_PRACTICE|DONE)$",
        ErrorMessage = "Status chỉ nhận NEW, PRACTICED, NEEDS_PRACTICE hoặc DONE"
    )]
    public string? Status { get; set; }

    // EXAM, STANDALONE hoặc null (cả hai)
    [RegularExpression("^(EXAM|STANDALONE)$", ErrorMessage = "Source chỉ nhận EXAM hoặc STANDALONE")]
    public string? Source { get; set; }
}
