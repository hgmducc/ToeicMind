namespace ToeicMind.DTOs.Exams.Response;

public class PartCatalogDto
{
    public byte PartNo { get; set; }
    public string PartName { get; set; } = string.Empty;
    public string Skill { get; set; } = string.Empty;
    public short StandardQuestionCount { get; set; }
    public byte OptionCount { get; set; }

    // Dùng để đề xuất thời gian thi (Nghe 27s, Đọc 45s)
    public short? DefaultSecondsPerQuestion { get; set; }
}
