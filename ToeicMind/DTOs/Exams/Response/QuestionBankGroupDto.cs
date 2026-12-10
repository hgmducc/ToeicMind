namespace ToeicMind.DTOs.Exams.Response;

// Một dòng ngân hàng câu hỏi: tóm tắt nhóm, không gồm đáp án đúng
public class QuestionBankGroupDto
{
    public int GroupId { get; set; }
    public int ExamSetId { get; set; }
    public string ExamSetName { get; set; } = string.Empty;
    public int ExamId { get; set; }
    public string ExamCode { get; set; } = string.Empty;
    public string ExamTitle { get; set; } = string.Empty;
    public string ExamStatus { get; set; } = string.Empty;
    public byte PartNo { get; set; }
    public short GroupOrder { get; set; }
    public List<short> QuestionNos { get; set; } = [];
    public int CategoryId { get; set; }
    public byte? GroupLevelNo { get; set; }
    public byte? LevelNo { get; set; }
    public string Preview { get; set; } = string.Empty;
    public bool HasAudio { get; set; }
    public int ImageCount { get; set; }
    public int ClipCount { get; set; }
    public int ClipAudioCount { get; set; }
}
