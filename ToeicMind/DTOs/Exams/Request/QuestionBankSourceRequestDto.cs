using System.ComponentModel.DataAnnotations;

namespace ToeicMind.DTOs.Exams.Request;

// Danh sách bộ đề/đề đang có nhóm câu trong ngân hàng, dùng cho ô lọc "Bộ đề" và "Đề"
public class QuestionBankSourceRequestDto
{
    // Bỏ trống = mọi Part
    [Range(1, 7)]
    public byte? PartNo { get; set; }

    [Range(1, int.MaxValue)]
    public int? ExcludeExamId { get; set; }

    public bool PublishedOnly { get; set; } = true;
}
