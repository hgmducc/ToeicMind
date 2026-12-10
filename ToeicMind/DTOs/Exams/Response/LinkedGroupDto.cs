namespace ToeicMind.DTOs.Exams.Response;

// CHG-015: một nhóm cùng họ nội dung ở đề khác (được đồng bộ khi lưu)
public class LinkedGroupDto
{
    public int GroupId { get; set; }
    public int ExamId { get; set; }
    public string ExamCode { get; set; } = string.Empty;
    public string ExamTitle { get; set; } = string.Empty;
    public string ExamStatus { get; set; } = string.Empty;
    public short FirstQuestionNo { get; set; }
    public short LastQuestionNo { get; set; }
    public bool IsOrigin { get; set; }
}
