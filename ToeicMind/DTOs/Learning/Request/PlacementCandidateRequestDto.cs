using System.ComponentModel.DataAnnotations;

namespace ToeicMind.DTOs.Learning.Request;

public class PlacementCandidateRequestDto
{
    [Range(1, 1000000)]
    public int Page { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 20;

    [Range(1, 7)]
    public byte? PartNo { get; set; }

    [Range(1, int.MaxValue)]
    public int? ExamId { get; set; }

    [Range(1, 255)]
    public byte? LevelNo { get; set; }

    [Range(1, int.MaxValue)]
    public int? CategoryId { get; set; }

    [MaxLength(100)]
    public string? Search { get; set; }
}
