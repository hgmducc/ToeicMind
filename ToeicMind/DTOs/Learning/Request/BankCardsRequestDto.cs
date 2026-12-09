using System.ComponentModel.DataAnnotations;

namespace ToeicMind.DTOs.Learning.Request;

// Lọc theo chủ điểm gồm cả loại con
public class BankCardsRequestDto
{
    [Range(1, int.MaxValue)]
    public int? CategoryId { get; set; }

    [Range(1, 255)]
    public byte? LevelNo { get; set; }
}
