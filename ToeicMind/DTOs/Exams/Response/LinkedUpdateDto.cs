namespace ToeicMind.DTOs.Exams.Response;

// CHG-015: nhóm ở đề khác đã được cập nhật theo khi lưu (đồng bộ họ nội dung)
public class LinkedUpdateDto
{
    public int ExamId { get; set; }
    public string ExamCode { get; set; } = string.Empty;
    public string ExamTitle { get; set; } = string.Empty;
    public List<string> QuestionRanges { get; set; } = [];
}
