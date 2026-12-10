namespace ToeicMind.DTOs.Exams.Response;

// Một đề có nhóm câu trong ngân hàng, kèm bộ đề chứa nó và số nhóm/câu
public class QuestionBankSourceDto
{
    public int ExamSetId { get; set; }
    public string ExamSetName { get; set; } = string.Empty;
    public int ExamId { get; set; }
    public string ExamCode { get; set; } = string.Empty;
    public string ExamTitle { get; set; } = string.Empty;
    public string ExamStatus { get; set; } = string.Empty;

    // Số nhóm/câu của đề còn lấy được (bỏ nhóm cùng họ với nhóm đã có trong đề đang soạn)
    public int GroupCount { get; set; }
    public int QuestionCount { get; set; }

    // CHG-015: phần trong đó là nhóm đại diện của họ nội dung (cộng các đề lại không bị đếm trùng bản sao)
    public int OriginalGroupCount { get; set; }
    public int OriginalQuestionCount { get; set; }

    // Như trên nhưng tính trong phạm vi bộ đề của đề này (cộng các đề cùng bộ ra số khi lọc theo bộ đề)
    public int SetGroupCount { get; set; }
    public int SetQuestionCount { get; set; }
}
