using System.ComponentModel.DataAnnotations;

namespace ToeicMind.DTOs.Exams.Request;

// Lọc ngân hàng câu hỏi theo nhóm (cụm Part 3, 4, 6, 7 luôn đi nguyên cụm)
public class QuestionBankRequestDto
{
    [Required, Range(1, 7)]
    public byte? PartNo { get; set; }

    [Range(1, int.MaxValue)]
    public int? CategoryId { get; set; }

    // Độ khó: nhóm Part 3, 4, 6, 7 theo GroupLevelNo; Part 1, 2, 5 theo Level của câu
    [Range(1, 4)]
    public byte? LevelNo { get; set; }

    // Số câu của cụm (Part 7 có cụm 2–5 câu)
    [Range(1, 5)]
    public int? QuestionCount { get; set; }

    // Chỉ lấy từ một bộ đề / một đề
    [Range(1, int.MaxValue)]
    public int? ExamSetId { get; set; }

    [Range(1, int.MaxValue)]
    public int? ExamId { get; set; }

    // Bỏ các nhóm của đề đang soạn
    [Range(1, int.MaxValue)]
    public int? ExcludeExamId { get; set; }

    public bool PublishedOnly { get; set; } = true;

    [MaxLength(200)]
    public string? Search { get; set; }

    [Range(1, 1000000)]
    public int Page { get; set; } = 1;

    // Tự động lấy đủ đề cần đọc cả Part một lần
    [Range(1, 500)]
    public int PageSize { get; set; } = 20;
}
