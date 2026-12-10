namespace ToeicMind.DTOs.Exams.Response;

// Tình trạng sử dụng của đề, để admin biết trước khi sửa đề đã có lượt làm (CHG-015 bỏ khóa nội dung Q05)
public class ExamEditInfoDto
{
    public bool HasHistory { get; set; }
    public int InProgressAttempts { get; set; }
    public int SubmittedAttempts { get; set; }
    public int LinkedGroupCount { get; set; }
}
