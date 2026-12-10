using System.ComponentModel.DataAnnotations;

namespace ToeicMind.DTOs.Exams.Request;

public class CopyGroupMediaRequestDto
{
    // Nhóm trong ngân hàng câu hỏi có media cần chép sang
    [Required, Range(1, int.MaxValue)]
    public int? SourceGroupId { get; set; }
}
