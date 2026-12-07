namespace ToeicMind.DTOs.Learning.Response;

public class PartPlayDto
{
    public int ExamId { get; set; }
    public byte PartNo { get; set; }
    public List<PlayGroupDto> Groups { get; set; } = [];
}
