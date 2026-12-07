namespace ToeicMind.DTOs.Learning.Response;

// IsAvailable = false khi nội dung đã bị xóa
public class PlacementGroupDto
{
    public int GroupId { get; set; }
    public int ExamId { get; set; }
    public string ExamCode { get; set; } = string.Empty;
    public string ExamTitle { get; set; } = string.Empty;
    public byte PartNo { get; set; }
    public short GroupOrder { get; set; }
    public int QuestionCount { get; set; }
    public short? FirstQuestionNo { get; set; }
    public short? LastQuestionNo { get; set; }
    public byte? LevelNo { get; set; }
    public int CategoryId { get; set; }
    public string? CategoryName { get; set; }
    public string? Preview { get; set; }
    public bool HasAudio { get; set; }
    public bool HasImage { get; set; }
    public bool IsAvailable { get; set; } = true;
}
